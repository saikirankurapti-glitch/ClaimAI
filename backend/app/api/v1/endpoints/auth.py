"""
Authentication Endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime

from app.db.session import get_db
from app.core.security import (
    verify_password, create_access_token, create_refresh_token,
    decode_token, get_current_user
)
from app.services.user_service import UserService
from app.services.audit_service import AuditService
from app.schemas.schemas import (
    LoginRequest, LoginResponse, RegisterRequest,
    RefreshTokenRequest, ForgotPasswordRequest, ResetPasswordRequest,
    UserCreate, MessageResponse
)

router = APIRouter()


@router.post("/login", response_model=LoginResponse)
async def login(
    request: Request,
    data: LoginRequest,
    db: AsyncSession = Depends(get_db),
):
    """Login and receive JWT tokens"""
    user_service = UserService(db)
    audit_service = AuditService(db)

    user = await user_service.get_by_email(data.email)
    if not user or not verify_password(data.password, user.hashed_password):
        await audit_service.log(
            action="login_failed",
            resource_type="user",
            ip_address=request.client.host if request.client else None,
            new_values={"email": data.email},
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    if not user.is_active:
        raise HTTPException(status_code=400, detail="Account is deactivated")

    access_token = create_access_token({"sub": user.id})
    refresh_token = create_refresh_token({"sub": user.id})

    await user_service.update_last_login(user.id)
    await audit_service.log(
        action="login_success",
        resource_type="user",
        resource_id=user.id,
        user_id=user.id,
        ip_address=request.client.host if request.client else None,
    )

    from app.schemas.schemas import UserResponse
    return LoginResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user=UserResponse.model_validate(user),
    )


@router.post("/register", response_model=LoginResponse, status_code=201)
async def register(
    data: RegisterRequest,
    db: AsyncSession = Depends(get_db),
):
    """Register a new user"""
    user_service = UserService(db)

    # Check if email already exists
    existing = await user_service.get_by_email(data.email)
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    # Get or create default role
    role = await user_service.get_role_by_name(data.role_name)
    if not role:
        role = await user_service.get_role_by_name("billing_staff")

    user_create = UserCreate(
        email=data.email,
        password=data.password,
        first_name=data.first_name,
        last_name=data.last_name,
        phone=data.phone,
        role_id=role.id if role else None,
        hospital_id=data.hospital_id,
    )

    user = await user_service.create(user_create)

    access_token = create_access_token({"sub": user.id})
    refresh_token = create_refresh_token({"sub": user.id})

    from app.schemas.schemas import UserResponse
    return LoginResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user=UserResponse.model_validate(user),
    )


@router.post("/refresh", response_model=dict)
async def refresh_token(
    data: RefreshTokenRequest,
    db: AsyncSession = Depends(get_db),
):
    """Refresh access token using refresh token"""
    payload = decode_token(data.refresh_token)
    if payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    user_service = UserService(db)
    user = await user_service.get_by_id(payload["sub"])
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found or inactive")

    new_access_token = create_access_token({"sub": user.id})
    new_refresh_token = create_refresh_token({"sub": user.id})

    return {
        "access_token": new_access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer",
    }


@router.post("/forgot-password", response_model=MessageResponse)
async def forgot_password(data: ForgotPasswordRequest, db: AsyncSession = Depends(get_db)):
    """Send password reset email"""
    user_service = UserService(db)
    user = await user_service.get_by_email(data.email)

    # Always return success to prevent email enumeration
    if user:
        # In production: generate reset token and send email
        reset_token = create_access_token({"sub": user.id, "purpose": "reset"})
        # await notification_service.send_password_reset_email(user.email, reset_token)

    return MessageResponse(message="If your email is registered, you will receive a reset link.")


@router.post("/reset-password", response_model=MessageResponse)
async def reset_password(data: ResetPasswordRequest, db: AsyncSession = Depends(get_db)):
    """Reset password using token"""
    payload = decode_token(data.token)
    if payload.get("purpose") != "reset":
        raise HTTPException(status_code=400, detail="Invalid reset token")

    user_service = UserService(db)
    user = await user_service.get_by_id(payload["sub"])
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    from app.core.security import get_password_hash
    user.hashed_password = get_password_hash(data.new_password)
    user.updated_at = datetime.utcnow()

    return MessageResponse(message="Password reset successfully")


@router.get("/me")
async def get_me(current_user=Depends(get_current_user)):
    """Get current authenticated user"""
    from app.schemas.schemas import UserResponse
    return UserResponse.model_validate(current_user)
