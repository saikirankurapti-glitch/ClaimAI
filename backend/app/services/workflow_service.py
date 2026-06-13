"""
Workflow Service — Orchestrates LangGraph execution
"""
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
import logging
import uuid

from app.models.models import Claim, Patient, Hospital, InsuranceCompany, ClaimDocument
from app.langgraph.workflow import run_claim_workflow
from app.core.config import settings

logger = logging.getLogger(__name__)


class WorkflowService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def run_workflow(self, claim_id: str):
        """Load claim data and execute LangGraph workflow"""
        from app.services.claims_service import ClaimService

        claim_service = ClaimService(self.db)
        claim = await claim_service.get_by_id(claim_id)

        if not claim:
            logger.error(f"Claim {claim_id} not found")
            return

        # Update status
        await claim_service.update_status(
            claim_id, "validating", agent="workflow_service", reason="Workflow started"
        )

        # Build data dicts
        claim_data = {
            "id": claim.id,
            "claim_number": claim.claim_number,
            "service_date": str(claim.service_date),
            "discharge_date": str(claim.discharge_date) if claim.discharge_date else None,
            "diagnosis_codes": claim.diagnosis_codes or [],
            "procedure_codes": claim.procedure_codes or [],
            "modifiers": claim.modifiers or [],
            "total_amount": float(claim.total_amount or 0),
            "place_of_service": claim.place_of_service,
            "admission_type": claim.admission_type,
        }

        patient_data = {}
        if claim.patient:
            patient_data = {
                "id": claim.patient.id,
                "first_name": claim.patient.first_name,
                "last_name": claim.patient.last_name,
                "date_of_birth": str(claim.patient.date_of_birth) if claim.patient.date_of_birth else None,
                "gender": claim.patient.gender,
                "insurance_member_id": claim.patient.insurance_member_id,
                "insurance_group_number": claim.patient.insurance_group_number,
            }

        hospital_data = {}
        if claim.hospital:
            hospital_data = {
                "id": claim.hospital.id,
                "name": claim.hospital.name,
                "npi_number": claim.hospital.npi_number,
                "tax_id": claim.hospital.tax_id,
                "address": claim.hospital.address,
                "city": claim.hospital.city,
                "state": claim.hospital.state,
                "zip_code": claim.hospital.zip_code,
            }

        insurance_data = {}
        if claim.insurance_company:
            insurance_data = {
                "id": claim.insurance_company.id,
                "name": claim.insurance_company.name,
                "payer_id": claim.insurance_company.payer_id,
                "google_chat_webhook": claim.insurance_company.google_chat_webhook,
            }

        documents = [
            {
                "id": doc.id,
                "document_type": doc.document_type,
                "file_name": doc.file_name,
                "google_drive_url": doc.google_drive_url,
                "ocr_text": doc.ocr_extracted_text,
            }
            for doc in (claim.documents or [])
        ]

        try:
            result = await run_claim_workflow(
                claim_id=claim_id,
                claim_data=claim_data,
                patient_data=patient_data,
                hospital_data=hospital_data,
                insurance_data=insurance_data,
                documents=documents,
            )

            thread_id = result.get("thread_id")
            state = result.get("state", {})
            workflow_status = result.get("status", "error")

            # Persist results
            claim.langgraph_thread_id = thread_id
            claim.workflow_state = {
                "current_step": state.get("current_step"),
                "needs_human_review": state.get("needs_human_review", False),
                "is_escalated": state.get("is_escalated", False),
            }

            if state.get("validation_result"):
                claim.ai_validation_result = state["validation_result"]
            if state.get("payer_rules_result"):
                claim.ai_payer_result = state["payer_rules_result"]
            if state.get("coding_result"):
                claim.ai_coding_result = state["coding_result"]

            # Update claim status based on workflow
            if workflow_status == "awaiting_review" or state.get("needs_human_review"):
                await claim_service.update_status(
                    claim_id, "human_review", agent="workflow",
                    reason="Flagged for human review by AI agents"
                )
            elif state.get("final_status") == "denied":
                await claim_service.update_status(
                    claim_id, "denied", agent="workflow",
                    reason="Rejected by validation or payer rules"
                )
            elif state.get("submission_result"):
                await claim_service.update_status(
                    claim_id, "submitted_to_payer", agent="workflow",
                    reason="Successfully submitted to payer"
                )
            elif state.get("is_escalated"):
                await claim_service.update_status(
                    claim_id, "escalated", agent="workflow",
                    reason="Escalated due to detected triggers"
                )

            await self.db.flush()
            logger.info(f"Workflow completed for claim {claim_id}: {workflow_status}")

        except Exception as e:
            logger.error(f"Workflow error for claim {claim_id}: {e}", exc_info=True)
            await claim_service.update_status(
                claim_id, "submitted", agent="workflow_error",
                reason=f"Workflow error: {str(e)}"
            )
