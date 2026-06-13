"""
Claims API Endpoints — Complete CRUD + Workflow Trigger
"""
from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks, Request
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional, List
from datetime import date
import asyncio

from app.db.session import get_db
from app.core.security import get_current_user, require_roles
from app.services.claims_service import ClaimService
from app.services.audit_service import AuditService
from app.schemas.schemas import (
    ClaimCreate, ClaimUpdate, ClaimResponse, ClaimListResponse,
    PaginatedResponse, PaginationMeta, MessageResponse,
    WorkflowStatusResponse, ReviewDecisionRequest
)

router = APIRouter()


@router.get("", response_model=PaginatedResponse)
async def list_claims(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    hospital_id: Optional[str] = None,
    insurance_company_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    search: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """List claims with filters and pagination"""
    claim_service = ClaimService(db)

    # Scope by role
    user_hospital_id = None
    user_insurance_id = None
    role_name = current_user.role.name if current_user.role else ""

    if role_name in ("hospital_admin", "doctor", "billing_staff"):
        user_hospital_id = hospital_id or current_user.hospital_id
    elif role_name == "insurance_reviewer":
        user_insurance_id = insurance_company_id or current_user.insurance_company_id

    skip = (page - 1) * per_page
    claims, total = await claim_service.get_all(
        skip=skip,
        limit=per_page,
        hospital_id=user_hospital_id or hospital_id,
        insurance_company_id=user_insurance_id or insurance_company_id,
        status=status,
        priority=priority,
        search=search,
        date_from=date_from,
        date_to=date_to,
    )

    return PaginatedResponse(
        items=[ClaimListResponse.model_validate(c) for c in claims],
        meta=PaginationMeta(
            total=total,
            page=page,
            per_page=per_page,
            total_pages=(total + per_page - 1) // per_page,
        ),
    )


@router.post("", response_model=ClaimResponse, status_code=201)
async def create_claim(
    data: ClaimCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Create a new claim"""
    claim_service = ClaimService(db)
    audit_service = AuditService(db)

    claim = await claim_service.create(data, submitted_by=current_user.id)

    await audit_service.log(
        action="claim_created",
        resource_type="claim",
        resource_id=claim.id,
        user_id=current_user.id,
        new_values={"claim_number": claim.claim_number, "status": claim.status},
    )

    return ClaimResponse.model_validate(claim)


@router.get("/human-review-queue", response_model=PaginatedResponse)
async def get_review_queue(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles("claims_reviewer", "insurance_reviewer", "super_admin")),
):
    """Get human review queue"""
    claim_service = ClaimService(db)
    skip = (page - 1) * per_page

    claims, total = await claim_service.get_human_review_queue(
        reviewer_id=current_user.id if current_user.role.name not in ("super_admin",) else None,
        skip=skip,
        limit=per_page,
    )

    return PaginatedResponse(
        items=[ClaimListResponse.model_validate(c) for c in claims],
        meta=PaginationMeta(
            total=total, page=page, per_page=per_page,
            total_pages=(total + per_page - 1) // per_page,
        ),
    )


@router.get("/{claim_id}", response_model=ClaimResponse)
async def get_claim(
    claim_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Get claim by ID"""
    claim_service = ClaimService(db)
    claim = await claim_service.get_by_id(claim_id)

    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    # Scope check
    role_name = current_user.role.name if current_user.role else ""
    if role_name in ("hospital_admin", "doctor", "billing_staff"):
        if claim.hospital_id != current_user.hospital_id:
            raise HTTPException(status_code=403, detail="Access denied")

    return ClaimResponse.model_validate(claim)


@router.put("/{claim_id}", response_model=ClaimResponse)
async def update_claim(
    claim_id: str,
    data: ClaimUpdate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Update claim details"""
    claim_service = ClaimService(db)
    audit_service = AuditService(db)

    claim = await claim_service.get_by_id(claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    if claim.status not in ("submitted", "human_review"):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot update claim in status: {claim.status}"
        )

    old_values = {
        "diagnosis_codes": claim.diagnosis_codes,
        "procedure_codes": claim.procedure_codes,
        "total_amount": str(claim.total_amount),
    }

    updated_claim = await claim_service.update(claim_id, data)

    await audit_service.log(
        action="claim_updated",
        resource_type="claim",
        resource_id=claim_id,
        user_id=current_user.id,
        old_values=old_values,
        new_values=data.model_dump(exclude_unset=True),
    )

    return ClaimResponse.model_validate(updated_claim)


@router.post("/{claim_id}/submit-workflow", response_model=dict)
async def submit_to_workflow(
    claim_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Trigger LangGraph AI workflow for claim processing"""
    from app.services.workflow_service import WorkflowService

    claim_service = ClaimService(db)
    claim = await claim_service.get_by_id(claim_id)

    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    if claim.langgraph_thread_id:
        raise HTTPException(status_code=400, detail="Workflow already running for this claim")

    # Run workflow in background
    workflow_service = WorkflowService(db)
    background_tasks.add_task(workflow_service.run_workflow, claim_id)

    return {
        "message": "Workflow started",
        "claim_id": claim_id,
        "status": "processing",
    }


@router.get("/{claim_id}/workflow", response_model=WorkflowStatusResponse)
async def get_workflow_status(
    claim_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Get workflow execution status"""
    claim_service = ClaimService(db)
    claim = await claim_service.get_by_id(claim_id)

    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    return WorkflowStatusResponse(
        claim_id=claim_id,
        thread_id=claim.langgraph_thread_id,
        current_step=claim.workflow_state.get("current_step", "unknown") if claim.workflow_state else "not_started",
        status=claim.status,
        workflow_steps=[],
        needs_human_review=claim.workflow_state.get("needs_human_review", False) if claim.workflow_state else False,
        is_escalated=claim.status == "escalated",
    )


@router.post("/{claim_id}/comments", response_model=dict)
async def add_comment(
    claim_id: str,
    comment: str,
    is_internal: bool = False,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Add comment to claim"""
    claim_service = ClaimService(db)
    c = await claim_service.add_comment(claim_id, current_user.id, comment, is_internal)
    return {"id": c.id, "comment": c.comment, "created_at": c.created_at.isoformat()}


@router.post("/{claim_id}/review-decision", response_model=MessageResponse)
async def submit_review_decision(
    claim_id: str,
    data: ReviewDecisionRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles("claims_reviewer", "insurance_reviewer", "super_admin")),
):
    """Submit human review decision and resume workflow"""
    from app.services.workflow_service import WorkflowService
    from app.models.models import ClaimReview
    import uuid
    from datetime import datetime

    claim_service = ClaimService(db)
    claim = await claim_service.get_by_id(claim_id)

    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    if claim.status != "human_review":
        raise HTTPException(status_code=400, detail="Claim is not in human review state")

    # Save review record
    review = ClaimReview(
        id=str(uuid.uuid4()),
        claim_id=claim_id,
        reviewer_id=current_user.id,
        decision=data.decision.value,
        decision_reason=data.reason,
        reviewed_fields=data.reviewed_fields,
        requested_documents=data.requested_documents,
        reviewed_at=datetime.utcnow(),
    )
    db.add(review)
    await db.flush()

    # Resume LangGraph workflow
    if claim.langgraph_thread_id:
        background_tasks.add_task(
            _resume_workflow_bg,
            claim.langgraph_thread_id,
            {
                "decision": data.decision.value,
                "reason": data.reason,
                "reviewer_id": current_user.id,
            }
        )

    return MessageResponse(message=f"Review decision '{data.decision.value}' submitted successfully")


async def _resume_workflow_bg(thread_id: str, decision: dict):
    from app.langgraph.workflow import resume_claim_workflow
    await resume_claim_workflow(thread_id, decision)
