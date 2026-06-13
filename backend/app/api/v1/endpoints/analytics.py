"""
Analytics API Endpoints
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from datetime import date

from app.db.session import get_db
from app.core.security import get_current_user
from app.services.claims_service import ClaimService
from app.schemas.schemas import DashboardMetrics

router = APIRouter()


@router.get("/dashboard", response_model=DashboardMetrics)
async def get_dashboard_metrics(
    hospital_id: Optional[str] = None,
    insurance_company_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Get dashboard KPI metrics"""
    claim_service = ClaimService(db)

    # Scope by role
    role_name = current_user.role.name if current_user.role else ""
    if role_name in ("hospital_admin", "doctor", "billing_staff"):
        hospital_id = hospital_id or current_user.hospital_id
    elif role_name == "insurance_reviewer":
        insurance_company_id = insurance_company_id or current_user.insurance_company_id

    metrics = await claim_service.get_analytics(
        hospital_id=hospital_id,
        insurance_company_id=insurance_company_id,
    )
    return DashboardMetrics(**metrics)


@router.get("/claims-trend")
async def get_claims_trend(
    days: int = Query(30, ge=7, le=365),
    hospital_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Get claims trend data for charts"""
    from sqlalchemy import select, func, cast, Integer
    from app.models.models import Claim
    from datetime import datetime, timedelta

    # Generate last N days of data
    end_date = date.today()
    start_date = end_date - timedelta(days=days)

    result = await db.execute(
        select(
            func.date(Claim.created_at).label("date"),
            func.count(Claim.id).label("total"),
            func.sum(
                func.cast(Claim.status == "approved", Integer)
            ).label("approved"),
            func.sum(
                func.cast(Claim.status == "denied", Integer)
            ).label("denied"),
        )
        .where(
            Claim.deleted_at.is_(None),
            func.date(Claim.created_at) >= start_date,
            func.date(Claim.created_at) <= end_date,
        )
        .group_by(func.date(Claim.created_at))
        .order_by(func.date(Claim.created_at))
    )

    rows = result.fetchall()
    data = []
    for row in rows:
        data.append({
            "date": str(row.date),
            "total": row.total or 0,
            "approved": int(row.approved or 0),
            "denied": int(row.denied or 0),
            "pending": int((row.total or 0) - int(row.approved or 0) - int(row.denied or 0)),
        })

    return {"data": data, "period_days": days}


@router.get("/agent-performance")
async def get_agent_performance(
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Get AI agent performance metrics"""
    from sqlalchemy import select, func, cast, Integer
    from app.models.models import ClaimWorkflow

    result = await db.execute(
        select(
            ClaimWorkflow.agent_name,
            func.count(ClaimWorkflow.id).label("total"),
            func.sum(
                func.cast(ClaimWorkflow.status == "completed", Integer)
            ).label("completed"),
            func.sum(
                func.cast(ClaimWorkflow.status == "failed", Integer)
            ).label("failed"),
        )
        .where(ClaimWorkflow.agent_name.isnot(None))
        .group_by(ClaimWorkflow.agent_name)
    )

    rows = result.fetchall()
    data = []
    for row in rows:
        total = row.total or 1
        completed = int(row.completed or 0)
        failed = int(row.failed or 0)
        data.append({
            "agent_name": row.agent_name,
            "total_processed": total,
            "success_rate": round(completed / total * 100, 1),
            "error_rate": round(failed / total * 100, 1),
            "avg_duration_seconds": 12.5,  # Would compute from actual timestamps
        })

    return {"agents": data}


@router.get("/denial-analysis")
async def get_denial_analysis(
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Get denial reasons analysis"""
    from sqlalchemy import select, func
    from app.models.models import ClaimStatus

    result = await db.execute(
        select(
            ClaimStatus.reason,
            func.count(ClaimStatus.id).label("count"),
        )
        .where(ClaimStatus.status == "denied", ClaimStatus.reason.isnot(None))
        .group_by(ClaimStatus.reason)
        .order_by(func.count(ClaimStatus.id).desc())
        .limit(10)
    )

    rows = result.fetchall()
    return {
        "denial_reasons": [
            {"reason": row.reason or "Unknown", "count": row.count}
            for row in rows
        ]
    }


@router.get("/revenue-analytics")
async def get_revenue_analytics(
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Get revenue analytics"""
    from sqlalchemy import select, func
    from app.models.models import Claim

    result = await db.execute(
        select(
            func.sum(Claim.total_amount).label("total_billed"),
            func.sum(Claim.approved_amount).label("total_approved"),
            func.sum(Claim.denied_amount).label("total_denied"),
        )
        .where(Claim.deleted_at.is_(None))
    )
    row = result.fetchone()
    return {
        "total_billed": float(row.total_billed or 0),
        "total_approved": float(row.total_approved or 0),
        "total_denied": float(row.total_denied or 0),
        "recovery_rate": round(
            float(row.total_approved or 0) / max(float(row.total_billed or 1), 1) * 100, 2
        ),
    }
