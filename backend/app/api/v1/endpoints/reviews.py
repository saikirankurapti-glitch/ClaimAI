"""
Reviews, Notifications, Audit Endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from typing import Optional

from app.db.session import get_db
from app.core.security import get_current_user
from app.models.models import Notification, AuditLog, ClaimReview
from app.schemas.schemas import (
    NotificationResponse, AuditLogResponse, ClaimReviewResponse,
    PaginatedResponse, PaginationMeta, MessageResponse
)

# ============================================
# Reviews Router
# ============================================
router = APIRouter()


@router.get("/queue", response_model=PaginatedResponse)
async def get_review_queue(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Get all claims pending human review"""
    from app.services.claims_service import ClaimService
    from app.schemas.schemas import ClaimListResponse

    claim_service = ClaimService(db)
    skip = (page - 1) * per_page
    claims, total = await claim_service.get_human_review_queue(skip=skip, limit=per_page)

    return PaginatedResponse(
        items=[ClaimListResponse.model_validate(c) for c in claims],
        meta=PaginationMeta(
            total=total, page=page, per_page=per_page,
            total_pages=(total + per_page - 1) // per_page,
        ),
    )


@router.get("/my-reviews", response_model=list)
async def get_my_reviews(
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Get all reviews done by current user"""
    result = await db.execute(
        select(ClaimReview)
        .where(ClaimReview.reviewer_id == current_user.id)
        .order_by(desc(ClaimReview.created_at))
        .limit(50)
    )
    reviews = result.scalars().all()
    return [ClaimReviewResponse.model_validate(r) for r in reviews]
