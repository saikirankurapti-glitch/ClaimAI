"""
Insurance Companies API Endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional
import uuid
from datetime import datetime

from app.db.session import get_db
from app.core.security import get_current_user, require_roles
from app.models.models import InsuranceCompany
from app.schemas.schemas import (
    InsuranceCompanyCreate, InsuranceCompanyUpdate, InsuranceCompanyResponse,
    PaginatedResponse, PaginationMeta, MessageResponse
)

router = APIRouter()


@router.get("", response_model=PaginatedResponse)
async def list_insurance_companies(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    query = select(InsuranceCompany).where(InsuranceCompany.deleted_at.is_(None))
    if search:
        query = query.where(InsuranceCompany.name.ilike(f"%{search}%"))

    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar()
    result = await db.execute(query.offset((page - 1) * per_page).limit(per_page))
    companies = result.scalars().all()

    return PaginatedResponse(
        items=[InsuranceCompanyResponse.model_validate(c) for c in companies],
        meta=PaginationMeta(
            total=total, page=page, per_page=per_page,
            total_pages=(total + per_page - 1) // per_page,
        ),
    )


@router.post("", response_model=InsuranceCompanyResponse, status_code=201)
async def create_insurance_company(
    data: InsuranceCompanyCreate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles("super_admin")),
):
    company = InsuranceCompany(id=str(uuid.uuid4()), **data.model_dump())
    db.add(company)
    await db.flush()
    return InsuranceCompanyResponse.model_validate(company)


@router.get("/{company_id}", response_model=InsuranceCompanyResponse)
async def get_insurance_company(
    company_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    result = await db.execute(
        select(InsuranceCompany).where(
            InsuranceCompany.id == company_id,
            InsuranceCompany.deleted_at.is_(None)
        )
    )
    company = result.scalar_one_or_none()
    if not company:
        raise HTTPException(status_code=404, detail="Insurance company not found")
    return InsuranceCompanyResponse.model_validate(company)


@router.put("/{company_id}", response_model=InsuranceCompanyResponse)
async def update_insurance_company(
    company_id: str,
    data: InsuranceCompanyUpdate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles("super_admin")),
):
    result = await db.execute(select(InsuranceCompany).where(InsuranceCompany.id == company_id))
    company = result.scalar_one_or_none()
    if not company:
        raise HTTPException(status_code=404, detail="Insurance company not found")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(company, field, value)
    company.updated_at = datetime.utcnow()
    await db.flush()
    return InsuranceCompanyResponse.model_validate(company)


@router.post("/{company_id}/test-webhook", response_model=MessageResponse)
async def test_webhook(
    company_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles("super_admin")),
):
    """Test Google Chat webhook"""
    import httpx
    result = await db.execute(select(InsuranceCompany).where(InsuranceCompany.id == company_id))
    company = result.scalar_one_or_none()
    if not company or not company.google_chat_webhook:
        raise HTTPException(status_code=404, detail="Company or webhook not found")

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                company.google_chat_webhook,
                json={"text": "✅ Test notification from Healthcare Claims Platform"},
            )
        if resp.status_code == 200:
            return MessageResponse(message="Webhook test successful")
        else:
            raise HTTPException(status_code=400, detail=f"Webhook returned: {resp.status_code}")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Webhook test failed: {str(e)}")
