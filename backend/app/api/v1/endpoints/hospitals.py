"""
Hospitals API Endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional

from app.db.session import get_db
from app.core.security import get_current_user, require_roles
from app.models.models import Hospital
from app.schemas.schemas import (
    HospitalCreate, HospitalUpdate, HospitalResponse,
    PaginatedResponse, PaginationMeta, MessageResponse
)
import uuid
from datetime import datetime

router = APIRouter()


@router.get("", response_model=PaginatedResponse)
async def list_hospitals(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    query = select(Hospital).where(Hospital.deleted_at.is_(None))
    if search:
        query = query.where(Hospital.name.ilike(f"%{search}%"))

    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar()
    result = await db.execute(query.offset((page - 1) * per_page).limit(per_page))
    hospitals = result.scalars().all()

    return PaginatedResponse(
        items=[HospitalResponse.model_validate(h) for h in hospitals],
        meta=PaginationMeta(
            total=total, page=page, per_page=per_page,
            total_pages=(total + per_page - 1) // per_page,
        ),
    )


@router.post("", response_model=HospitalResponse, status_code=201)
async def create_hospital(
    data: HospitalCreate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles("super_admin")),
):
    hospital = Hospital(id=str(uuid.uuid4()), **data.model_dump())
    db.add(hospital)
    await db.flush()
    return HospitalResponse.model_validate(hospital)


@router.get("/{hospital_id}", response_model=HospitalResponse)
async def get_hospital(
    hospital_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    result = await db.execute(select(Hospital).where(Hospital.id == hospital_id, Hospital.deleted_at.is_(None)))
    hospital = result.scalar_one_or_none()
    if not hospital:
        raise HTTPException(status_code=404, detail="Hospital not found")
    return HospitalResponse.model_validate(hospital)


@router.put("/{hospital_id}", response_model=HospitalResponse)
async def update_hospital(
    hospital_id: str,
    data: HospitalUpdate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles("super_admin", "hospital_admin")),
):
    result = await db.execute(select(Hospital).where(Hospital.id == hospital_id))
    hospital = result.scalar_one_or_none()
    if not hospital:
        raise HTTPException(status_code=404, detail="Hospital not found")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(hospital, field, value)
    hospital.updated_at = datetime.utcnow()
    await db.flush()
    return HospitalResponse.model_validate(hospital)


@router.delete("/{hospital_id}", response_model=MessageResponse)
async def delete_hospital(
    hospital_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles("super_admin")),
):
    result = await db.execute(select(Hospital).where(Hospital.id == hospital_id))
    hospital = result.scalar_one_or_none()
    if not hospital:
        raise HTTPException(status_code=404, detail="Hospital not found")
    hospital.deleted_at = datetime.utcnow()
    hospital.is_active = False
    await db.flush()
    return MessageResponse(message="Hospital deleted successfully")


@router.post("/{hospital_id}/setup-drive", response_model=HospitalResponse)
async def setup_hospital_drive(
    hospital_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles("super_admin", "hospital_admin")),
):
    result = await db.execute(
        select(Hospital).where(Hospital.id == hospital_id, Hospital.deleted_at.is_(None))
    )
    hospital = result.scalar_one_or_none()
    if not hospital:
        raise HTTPException(status_code=404, detail="Hospital not found")

    from app.services.google_service import GoogleDriveService
    from app.core.config import settings

    drive_service = GoogleDriveService()
    folder_name = f"Hospital_{hospital.name.replace(' ', '_')}_{hospital.id[:8]}"

    folder_id = await drive_service.create_folder(
        name=folder_name,
        parent_id=settings.GOOGLE_DRIVE_ROOT_FOLDER_ID or None
    )

    if not folder_id:
        raise HTTPException(status_code=500, detail="Failed to create Google Drive folder")

    hospital.google_drive_folder_id = folder_id
    await db.flush()
    return HospitalResponse.model_validate(hospital)
