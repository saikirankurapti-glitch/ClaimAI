"""
Remaining API Endpoints — Users, Hospitals, Insurance, Documents, Agents, Reviews, Notifications, Audit
"""
# users.py
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional

from app.db.session import get_db
from app.core.security import get_current_user, require_roles
from app.services.user_service import UserService
from app.schemas.schemas import (
    UserCreate, UserUpdate, UserResponse, RoleCreate, RoleResponse,
    PaginatedResponse, PaginationMeta, MessageResponse
)

router = APIRouter()


@router.get("", response_model=PaginatedResponse)
async def list_users(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    hospital_id: Optional[str] = None,
    role_name: Optional[str] = None,
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles("super_admin", "hospital_admin")),
):
    user_service = UserService(db)

    # Hospital admin can only see their hospital's users
    if current_user.role.name == "hospital_admin":
        hospital_id = current_user.hospital_id

    skip = (page - 1) * per_page
    users, total = await user_service.get_all(
        skip=skip, limit=per_page,
        hospital_id=hospital_id, role_name=role_name, search=search,
    )

    return PaginatedResponse(
        items=[UserResponse.model_validate(u) for u in users],
        meta=PaginationMeta(
            total=total, page=page, per_page=per_page,
            total_pages=(total + per_page - 1) // per_page,
        ),
    )


@router.post("", response_model=UserResponse, status_code=201)
async def create_user(
    data: UserCreate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles("super_admin", "hospital_admin")),
):
    user_service = UserService(db)
    existing = await user_service.get_by_email(data.email)
    if existing:
        raise HTTPException(status_code=409, detail="Email already exists")
    user = await user_service.create(data)
    return UserResponse.model_validate(user)


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    user_service = UserService(db)
    user = await user_service.get_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse.model_validate(user)


@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: str,
    data: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    user_service = UserService(db)
    # Users can update themselves; admins can update anyone
    role_name = current_user.role.name if current_user.role else ""
    if current_user.id != user_id and role_name not in ("super_admin", "hospital_admin"):
        raise HTTPException(status_code=403, detail="Access denied")

    user = await user_service.update(user_id, data)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse.model_validate(user)


@router.delete("/{user_id}", response_model=MessageResponse)
async def delete_user(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles("super_admin")),
):
    user_service = UserService(db)
    success = await user_service.soft_delete(user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return MessageResponse(message="User deleted successfully")


@router.get("/roles/all", response_model=list)
async def get_roles(
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    user_service = UserService(db)
    roles = await user_service.get_all_roles()
    return [RoleResponse.model_validate(r) for r in roles]
