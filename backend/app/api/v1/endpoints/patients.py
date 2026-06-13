"""
Patients, Agents, Reviews, Notifications, Audit endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from typing import Optional
import uuid
from datetime import datetime

from app.db.session import get_db
from app.core.security import get_current_user, require_roles
from app.models.models import Patient, Notification, AuditLog
from app.schemas.schemas import (
    PatientCreate, PatientResponse, NotificationResponse,
    AuditLogResponse, PaginatedResponse, PaginationMeta, MessageResponse
)

router = APIRouter()

# =============================================
# Patients
# =============================================
@router.get("", response_model=PaginatedResponse)
async def list_patients(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    hospital_id: Optional[str] = None,
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    query = select(Patient).where(Patient.deleted_at.is_(None))

    role_name = current_user.role.name if current_user.role else ""
    if role_name in ("hospital_admin", "doctor", "billing_staff"):
        query = query.where(Patient.hospital_id == current_user.hospital_id)
    elif hospital_id:
        query = query.where(Patient.hospital_id == hospital_id)

    if search:
        from sqlalchemy import or_
        query = query.where(
            or_(
                Patient.first_name.ilike(f"%{search}%"),
                Patient.last_name.ilike(f"%{search}%"),
                Patient.insurance_member_id.ilike(f"%{search}%"),
            )
        )

    total = (await db.execute(select(func.count()).select_from(query.subquery()))).scalar()
    result = await db.execute(query.offset((page - 1) * per_page).limit(per_page))
    patients = result.scalars().all()

    return PaginatedResponse(
        items=[PatientResponse.model_validate(p) for p in patients],
        meta=PaginationMeta(
            total=total, page=page, per_page=per_page,
            total_pages=(total + per_page - 1) // per_page,
        ),
    )


@router.post("", response_model=PatientResponse, status_code=201)
async def create_patient(
    data: PatientCreate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    patient = Patient(id=str(uuid.uuid4()), **data.model_dump())
    db.add(patient)
    await db.flush()
    return PatientResponse.model_validate(patient)


@router.get("/{patient_id}", response_model=PatientResponse)
async def get_patient(
    patient_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    result = await db.execute(
        select(Patient).where(Patient.id == patient_id, Patient.deleted_at.is_(None))
    )
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return PatientResponse.model_validate(patient)
