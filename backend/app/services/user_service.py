"""
User Service — CRUD operations for users and roles
"""
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from typing import Optional, List, Tuple
from datetime import datetime
import uuid

from app.models.models import User, Role, Permission
from app.core.security import get_password_hash
from app.schemas.schemas import UserCreate, UserUpdate


class UserService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_email(self, email: str) -> Optional[User]:
        result = await self.db.execute(
            select(User).where(User.email == email, User.deleted_at.is_(None))
            .options(selectinload(User.role).selectinload(Role.permissions))
        )
        return result.scalar_one_or_none()

    async def get_by_id(self, user_id: str) -> Optional[User]:
        result = await self.db.execute(
            select(User).where(User.id == user_id, User.deleted_at.is_(None))
            .options(selectinload(User.role).selectinload(Role.permissions))
        )
        return result.scalar_one_or_none()

    async def get_all(
        self,
        skip: int = 0,
        limit: int = 50,
        hospital_id: Optional[str] = None,
        role_name: Optional[str] = None,
        search: Optional[str] = None,
    ) -> Tuple[List[User], int]:
        query = select(User).where(User.deleted_at.is_(None)).options(selectinload(User.role).selectinload(Role.permissions))

        if hospital_id:
            query = query.where(User.hospital_id == hospital_id)
        if search:
            from sqlalchemy import or_
            query = query.where(
                or_(
                    User.first_name.ilike(f"%{search}%"),
                    User.last_name.ilike(f"%{search}%"),
                    User.email.ilike(f"%{search}%"),
                )
            )
        if role_name:
            query = query.join(Role).where(Role.name == role_name)

        total = (await self.db.execute(select(func.count()).select_from(query.subquery()))).scalar()
        result = await self.db.execute(query.offset(skip).limit(limit))
        return result.scalars().all(), total

    async def create(self, data: UserCreate) -> User:
        user = User(
            id=str(uuid.uuid4()),
            email=data.email,
            hashed_password=get_password_hash(data.password),
            first_name=data.first_name,
            last_name=data.last_name,
            phone=data.phone,
            role_id=data.role_id,
            hospital_id=data.hospital_id,
            insurance_company_id=data.insurance_company_id,
            is_active=True,
            is_verified=False,
        )
        self.db.add(user)
        await self.db.flush()
        await self.db.refresh(user)
        return user

    async def update(self, user_id: str, data: UserUpdate) -> Optional[User]:
        result = await self.db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            return None

        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(user, field, value)
        user.updated_at = datetime.utcnow()
        await self.db.flush()
        return user

    async def update_last_login(self, user_id: str) -> None:
        result = await self.db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if user:
            user.last_login = datetime.utcnow()
            await self.db.flush()

    async def soft_delete(self, user_id: str) -> bool:
        result = await self.db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            return False
        user.deleted_at = datetime.utcnow()
        user.is_active = False
        await self.db.flush()
        return True

    async def get_all_roles(self) -> List[Role]:
        result = await self.db.execute(
            select(Role).options(selectinload(Role.permissions))
        )
        return result.scalars().all()

    async def authenticate(self, email: str, password: str) -> Optional[User]:
        from app.core.security import verify_password
        user = await self.get_by_email(email)
        if not user or not verify_password(password, user.hashed_password):
            return None
        if not user.is_active:
            return None
        return user
