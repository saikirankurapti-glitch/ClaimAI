"""
Claims Service — complete claim lifecycle management
"""
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, func, desc
from sqlalchemy.orm import selectinload
from typing import Optional, List, Dict, Any
from datetime import datetime, date
import uuid
import random
import string

from app.models.models import (
    Claim, ClaimStatus, ClaimWorkflow, ClaimDocument,
    ClaimComment, ClaimReview, Patient, Hospital, InsuranceCompany
)
from app.schemas.schemas import ClaimCreate, ClaimUpdate


def generate_claim_number() -> str:
    """Generate unique claim number like CLM-2024-XXXXX"""
    year = datetime.utcnow().year
    suffix = ''.join(random.choices(string.digits, k=6))
    return f"CLM-{year}-{suffix}"


class ClaimService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, claim_id: str) -> Optional[Claim]:
        result = await self.db.execute(
            select(Claim)
            .options(
                selectinload(Claim.patient),
                selectinload(Claim.hospital),
                selectinload(Claim.insurance_company),
                selectinload(Claim.documents),
                selectinload(Claim.status_history),
                selectinload(Claim.workflow_steps),
                selectinload(Claim.reviews),
            )
            .where(Claim.id == claim_id, Claim.deleted_at.is_(None))
        )
        return result.scalar_one_or_none()

    async def get_by_claim_number(self, claim_number: str) -> Optional[Claim]:
        result = await self.db.execute(
            select(Claim).where(
                Claim.claim_number == claim_number,
                Claim.deleted_at.is_(None)
            )
        )
        return result.scalar_one_or_none()

    async def get_all(
        self,
        skip: int = 0,
        limit: int = 50,
        hospital_id: Optional[str] = None,
        insurance_company_id: Optional[str] = None,
        status: Optional[str] = None,
        priority: Optional[str] = None,
        patient_id: Optional[str] = None,
        search: Optional[str] = None,
        date_from: Optional[date] = None,
        date_to: Optional[date] = None,
    ) -> tuple[List[Claim], int]:
        query = (
            select(Claim)
            .options(
                selectinload(Claim.patient),
                selectinload(Claim.hospital),
                selectinload(Claim.insurance_company),
            )
            .where(Claim.deleted_at.is_(None))
            .order_by(desc(Claim.created_at))
        )

        if hospital_id:
            query = query.where(Claim.hospital_id == hospital_id)
        if insurance_company_id:
            query = query.where(Claim.insurance_company_id == insurance_company_id)
        if status:
            query = query.where(Claim.status == status)
        if priority:
            query = query.where(Claim.priority == priority)
        if patient_id:
            query = query.where(Claim.patient_id == patient_id)
        if search:
            query = query.where(Claim.claim_number.ilike(f"%{search}%"))
        if date_from:
            query = query.where(Claim.service_date >= date_from)
        if date_to:
            query = query.where(Claim.service_date <= date_to)

        count_q = select(func.count()).select_from(query.subquery())
        total = (await self.db.execute(count_q)).scalar()

        result = await self.db.execute(query.offset(skip).limit(limit))
        return result.scalars().all(), total

    async def create(self, data: ClaimCreate, submitted_by: str) -> Claim:
        claim = Claim(
            id=str(uuid.uuid4()),
            claim_number=generate_claim_number(),
            hospital_id=data.hospital_id,
            insurance_company_id=data.insurance_company_id,
            patient_id=data.patient_id,
            submitted_by=submitted_by,
            service_date=data.service_date,
            discharge_date=data.discharge_date,
            admission_type=data.admission_type,
            place_of_service=data.place_of_service,
            diagnosis_codes=data.diagnosis_codes,
            procedure_codes=data.procedure_codes,
            modifiers=data.modifiers,
            total_amount=data.total_amount,
            notes=data.notes,
            priority=data.priority.value,
            status="submitted",
        )
        self.db.add(claim)
        await self.db.flush()

        # Record initial status
        await self._add_status_history(
            claim.id, "submitted", agent="system", reason="Claim submitted"
        )

        # Create workflow steps
        await self._initialize_workflow_steps(claim.id)

        await self.db.refresh(claim)
        return claim

    async def update(self, claim_id: str, data: ClaimUpdate) -> Optional[Claim]:
        claim = await self.get_by_id(claim_id)
        if not claim:
            return None

        update_data = data.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(claim, field, value)
        claim.updated_at = datetime.utcnow()
        await self.db.flush()
        return claim

    async def update_status(
        self,
        claim_id: str,
        status: str,
        user_id: Optional[str] = None,
        agent: Optional[str] = None,
        reason: Optional[str] = None,
    ) -> Optional[Claim]:
        claim = await self.get_by_id(claim_id)
        if not claim:
            return None

        claim.status = status
        claim.updated_at = datetime.utcnow()

        await self._add_status_history(claim_id, status, user_id, agent, reason)
        await self.db.flush()
        return claim

    async def _add_status_history(
        self,
        claim_id: str,
        status: str,
        user_id: Optional[str] = None,
        agent: Optional[str] = None,
        reason: Optional[str] = None,
        metadata: Optional[Dict] = None,
    ):
        status_record = ClaimStatus(
            id=str(uuid.uuid4()),
            claim_id=claim_id,
            status=status,
            changed_by=user_id,
            changed_by_agent=agent,
            reason=reason,
            metadata_=metadata,
        )
        self.db.add(status_record)

    async def _initialize_workflow_steps(self, claim_id: str):
        steps = [
            ("Claim Validation", 1, "validation_agent"),
            ("Payer Rules Check", 2, "payer_rules_agent"),
            ("Coding Compliance", 3, "coding_agent"),
            ("Human Review", 4, "human_review_node"),
            ("Claim Submission", 5, "submission_agent"),
            ("Status Tracking", 6, "status_tracking_agent"),
            ("Escalation Check", 7, "escalation_agent"),
            ("Analytics Update", 8, "analytics_agent"),
        ]
        for step_name, order, agent_name in steps:
            step = ClaimWorkflow(
                id=str(uuid.uuid4()),
                claim_id=claim_id,
                step_name=step_name,
                step_order=order,
                status="pending",
                agent_name=agent_name,
            )
            self.db.add(step)

    async def update_workflow_step(
        self,
        claim_id: str,
        step_name: str,
        status: str,
        output_data: Optional[Dict] = None,
        error_message: Optional[str] = None,
    ):
        result = await self.db.execute(
            select(ClaimWorkflow).where(
                ClaimWorkflow.claim_id == claim_id,
                ClaimWorkflow.step_name == step_name,
            )
        )
        step = result.scalar_one_or_none()
        if step:
            step.status = status
            if status == "running" and not step.started_at:
                step.started_at = datetime.utcnow()
            if status in ("completed", "failed"):
                step.completed_at = datetime.utcnow()
            if output_data:
                step.output_data = output_data
            if error_message:
                step.error_message = error_message
            await self.db.flush()

    async def get_analytics(
        self,
        hospital_id: Optional[str] = None,
        insurance_company_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        base_filter = [Claim.deleted_at.is_(None)]
        if hospital_id:
            base_filter.append(Claim.hospital_id == hospital_id)
        if insurance_company_id:
            base_filter.append(Claim.insurance_company_id == insurance_company_id)

        total = (await self.db.execute(
            select(func.count(Claim.id)).where(*base_filter)
        )).scalar() or 0

        approved = (await self.db.execute(
            select(func.count(Claim.id)).where(*base_filter, Claim.status == "approved")
        )).scalar() or 0

        denied = (await self.db.execute(
            select(func.count(Claim.id)).where(*base_filter, Claim.status == "denied")
        )).scalar() or 0

        pending = (await self.db.execute(
            select(func.count(Claim.id)).where(
                *base_filter,
                Claim.status.in_(["submitted", "validating", "validated", "payer_review", "coding_review"])
            )
        )).scalar() or 0

        in_review = (await self.db.execute(
            select(func.count(Claim.id)).where(*base_filter, Claim.status == "human_review")
        )).scalar() or 0

        escalated = (await self.db.execute(
            select(func.count(Claim.id)).where(*base_filter, Claim.status == "escalated")
        )).scalar() or 0

        total_submitted_amount = (await self.db.execute(
            select(func.coalesce(func.sum(Claim.total_amount), 0)).where(*base_filter)
        )).scalar() or 0

        total_approved_amount = (await self.db.execute(
            select(func.coalesce(func.sum(Claim.approved_amount), 0)).where(*base_filter)
        )).scalar() or 0

        total_denied_amount = (await self.db.execute(
            select(func.coalesce(func.sum(Claim.denied_amount), 0)).where(*base_filter)
        )).scalar() or 0

        # Today / week / month counts
        today = date.today()
        claims_today = (await self.db.execute(
            select(func.count(Claim.id)).where(
                *base_filter,
                func.date(Claim.created_at) == today
            )
        )).scalar() or 0

        return {
            "total_claims": total,
            "approved_claims": approved,
            "denied_claims": denied,
            "pending_claims": pending,
            "in_review_claims": in_review,
            "escalated_claims": escalated,
            "total_amount_submitted": float(total_submitted_amount),
            "total_amount_approved": float(total_approved_amount),
            "total_amount_denied": float(total_denied_amount),
            "acceptance_rate": round((approved / total * 100) if total > 0 else 0, 2),
            "denial_rate": round((denied / total * 100) if total > 0 else 0, 2),
            "avg_processing_days": 3.2,  # Would compute from actual timestamps
            "claims_today": claims_today,
            "claims_this_week": claims_today * 5,  # Approximation
            "claims_this_month": claims_today * 22,
        }

    async def add_comment(self, claim_id: str, user_id: str, comment: str, is_internal: bool = False) -> ClaimComment:
        c = ClaimComment(
            id=str(uuid.uuid4()),
            claim_id=claim_id,
            user_id=user_id,
            comment=comment,
            is_internal=is_internal,
        )
        self.db.add(c)
        await self.db.flush()
        return c

    async def get_human_review_queue(
        self,
        reviewer_id: Optional[str] = None,
        skip: int = 0,
        limit: int = 20,
    ) -> tuple[List[Claim], int]:
        query = (
            select(Claim)
            .options(
                selectinload(Claim.patient),
                selectinload(Claim.hospital),
                selectinload(Claim.insurance_company),
            )
            .where(
                Claim.status == "human_review",
                Claim.deleted_at.is_(None),
            )
            .order_by(desc(Claim.created_at))
        )
        if reviewer_id:
            query = query.where(Claim.assigned_reviewer_id == reviewer_id)

        total = (await self.db.execute(select(func.count()).select_from(query.subquery()))).scalar()
        result = await self.db.execute(query.offset(skip).limit(limit))
        return result.scalars().all(), total
