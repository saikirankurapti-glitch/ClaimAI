"""
Database Initialization — Seed roles and super admin
"""
import logging
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import AsyncSessionLocal
from app.models.models import Role, Permission, User
from app.core.security import get_password_hash
import uuid

logger = logging.getLogger(__name__)

ROLES_CONFIG = {
    "super_admin": {
        "description": "Full system access",
        "permissions": [{"resource": "*", "action": "all"}],
    },
    "hospital_admin": {
        "description": "Hospital administration",
        "permissions": [
            {"resource": "claims", "action": "create"},
            {"resource": "claims", "action": "read"},
            {"resource": "claims", "action": "update"},
            {"resource": "users", "action": "read"},
            {"resource": "users", "action": "create"},
            {"resource": "hospitals", "action": "read"},
            {"resource": "patients", "action": "create"},
            {"resource": "patients", "action": "read"},
            {"resource": "documents", "action": "create"},
        ],
    },
    "doctor": {
        "description": "Clinical staff",
        "permissions": [
            {"resource": "claims", "action": "read"},
            {"resource": "patients", "action": "read"},
            {"resource": "documents", "action": "read"},
        ],
    },
    "billing_staff": {
        "description": "Billing and coding staff",
        "permissions": [
            {"resource": "claims", "action": "create"},
            {"resource": "claims", "action": "read"},
            {"resource": "claims", "action": "update"},
            {"resource": "patients", "action": "create"},
            {"resource": "patients", "action": "read"},
            {"resource": "documents", "action": "create"},
        ],
    },
    "claims_reviewer": {
        "description": "Internal claims reviewer",
        "permissions": [
            {"resource": "claims", "action": "read"},
            {"resource": "claims", "action": "approve"},
            {"resource": "claims", "action": "reject"},
            {"resource": "reviews", "action": "create"},
        ],
    },
    "insurance_reviewer": {
        "description": "Insurance company reviewer",
        "permissions": [
            {"resource": "claims", "action": "read"},
            {"resource": "claims", "action": "approve"},
            {"resource": "claims", "action": "reject"},
            {"resource": "reviews", "action": "create"},
        ],
    },
    "auditor": {
        "description": "System auditor",
        "permissions": [
            {"resource": "audit_logs", "action": "read"},
            {"resource": "claims", "action": "read"},
            {"resource": "analytics", "action": "read"},
        ],
    },
}


async def init_db():
    """Initialize database with roles, permissions, and default super admin"""
    async with AsyncSessionLocal() as db:
        try:
            # Create roles
            for role_name, config in ROLES_CONFIG.items():
                existing = await db.execute(select(Role).where(Role.name == role_name))
                if existing.scalar_one_or_none():
                    continue

                role = Role(
                    id=str(uuid.uuid4()),
                    name=role_name,
                    description=config["description"],
                )
                db.add(role)
                await db.flush()

                for perm_config in config["permissions"]:
                    perm = Permission(
                        id=str(uuid.uuid4()),
                        role_id=role.id,
                        resource=perm_config["resource"],
                        action=perm_config["action"],
                    )
                    db.add(perm)

                logger.info(f"Created role: {role_name}")

            # Create default super admin if not exists
            existing_admin = await db.execute(
                select(User).where(User.email == "admin@claims.ai")
            )
            if not existing_admin.scalar_one_or_none():
                super_admin_role = await db.execute(
                    select(Role).where(Role.name == "super_admin")
                )
                role = super_admin_role.scalar_one_or_none()

                admin = User(
                    id=str(uuid.uuid4()),
                    email="admin@claims.ai",
                    hashed_password=get_password_hash("Admin@123456"),
                    first_name="Super",
                    last_name="Admin",
                    role_id=role.id if role else None,
                    is_active=True,
                    is_verified=True,
                )
                db.add(admin)
                logger.info("Created default super admin: admin@claims.ai / Admin@123456")

            await db.commit()
            logger.info("Database initialized successfully")

        except Exception as e:
            await db.rollback()
            logger.error(f"Database initialization failed: {e}")
            raise
