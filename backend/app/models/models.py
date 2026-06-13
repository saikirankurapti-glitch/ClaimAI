"""
All SQLAlchemy Models
"""
import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Boolean, DateTime, Text, Integer, Float,
    Numeric, Date, ForeignKey, JSON, func, UniqueConstraint, Index
)
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship, Mapped, mapped_column
from app.db.session import Base


def gen_uuid():
    return str(uuid.uuid4())


# =============================================
# Role & Permission Models
# =============================================
class Role(Base):
    __tablename__ = "roles"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    name = Column(String(50), unique=True, nullable=False)
    description = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    users = relationship("User", back_populates="role")
    permissions = relationship("Permission", back_populates="role", cascade="all, delete-orphan")


class Permission(Base):
    __tablename__ = "permissions"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    role_id = Column(UUID(as_uuid=False), ForeignKey("roles.id"), nullable=False)
    resource = Column(String(100), nullable=False)
    action = Column(String(50), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    role = relationship("Role", back_populates="permissions")

    __table_args__ = (
        UniqueConstraint("role_id", "resource", "action", name="uq_role_resource_action"),
    )


# =============================================
# Hospital Model
# =============================================
class Hospital(Base):
    __tablename__ = "hospitals"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    name = Column(String(255), nullable=False)
    address = Column(Text)
    city = Column(String(100))
    state = Column(String(100))
    zip_code = Column(String(20))
    phone = Column(String(20))
    email = Column(String(255))
    npi_number = Column(String(20), unique=True)
    tax_id = Column(String(20))
    license_number = Column(String(50))
    contact_person = Column(String(200))
    google_drive_folder_id = Column(String)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    deleted_at = Column(DateTime(timezone=True))

    users = relationship("User", back_populates="hospital")
    patients = relationship("Patient", back_populates="hospital")
    claims = relationship("Claim", back_populates="hospital")


# =============================================
# Insurance Company Model
# =============================================
class InsuranceCompany(Base):
    __tablename__ = "insurance_companies"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    name = Column(String(255), nullable=False)
    payer_id = Column(String(50), unique=True)
    address = Column(Text)
    city = Column(String(100))
    state = Column(String(100))
    zip_code = Column(String(20))
    phone = Column(String(20))
    email = Column(String(255))
    contact_person = Column(String(200))
    claims_submission_url = Column(String)
    google_chat_webhook = Column(String)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    deleted_at = Column(DateTime(timezone=True))

    patients = relationship("Patient", back_populates="insurance_company")
    claims = relationship("Claim", back_populates="insurance_company")
    knowledge_documents = relationship("KnowledgeDocument", back_populates="insurance_company")


# =============================================
# User Model
# =============================================
class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String, nullable=False)
    first_name = Column(String(100))
    last_name = Column(String(100))
    phone = Column(String(20))
    role_id = Column(UUID(as_uuid=False), ForeignKey("roles.id"))
    hospital_id = Column(UUID(as_uuid=False), ForeignKey("hospitals.id"), nullable=True)
    insurance_company_id = Column(UUID(as_uuid=False), ForeignKey("insurance_companies.id"), nullable=True)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    avatar_url = Column(String)
    last_login = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    deleted_at = Column(DateTime(timezone=True))

    role = relationship("Role", back_populates="users")
    hospital = relationship("Hospital", back_populates="users")
    insurance_company = relationship("InsuranceCompany")
    submitted_claims = relationship("Claim", back_populates="submitter", foreign_keys="Claim.submitted_by")
    assigned_claims = relationship("Claim", back_populates="assigned_reviewer", foreign_keys="Claim.assigned_reviewer_id")
    audit_logs = relationship("AuditLog", back_populates="user")
    notifications = relationship("Notification", back_populates="user")
    reviews = relationship("ClaimReview", back_populates="reviewer")

    @property
    def full_name(self):
        return f"{self.first_name or ''} {self.last_name or ''}".strip()


# =============================================
# Patient Model
# =============================================
class Patient(Base):
    __tablename__ = "patients"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    hospital_id = Column(UUID(as_uuid=False), ForeignKey("hospitals.id"), nullable=False)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    date_of_birth = Column(Date)
    gender = Column(String(20))
    ssn_last4 = Column(String(4))
    address = Column(Text)
    city = Column(String(100))
    state = Column(String(100))
    zip_code = Column(String(20))
    phone = Column(String(20))
    email = Column(String(255))
    insurance_company_id = Column(UUID(as_uuid=False), ForeignKey("insurance_companies.id"))
    insurance_member_id = Column(String(100))
    insurance_group_number = Column(String(100))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    deleted_at = Column(DateTime(timezone=True))

    hospital = relationship("Hospital", back_populates="patients")
    insurance_company = relationship("InsuranceCompany", back_populates="patients")
    claims = relationship("Claim", back_populates="patient")

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"


# =============================================
# Claim Model
# =============================================
class Claim(Base):
    __tablename__ = "claims"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    claim_number = Column(String(50), unique=True, nullable=False, index=True)
    hospital_id = Column(UUID(as_uuid=False), ForeignKey("hospitals.id"), nullable=False)
    insurance_company_id = Column(UUID(as_uuid=False), ForeignKey("insurance_companies.id"), nullable=False)
    patient_id = Column(UUID(as_uuid=False), ForeignKey("patients.id"), nullable=False)
    submitted_by = Column(UUID(as_uuid=False), ForeignKey("users.id"))
    assigned_reviewer_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=True)
    service_date = Column(Date, nullable=False)
    discharge_date = Column(Date)
    admission_type = Column(String(50))
    place_of_service = Column(String(50))
    diagnosis_codes = Column(JSONB, default=list)
    procedure_codes = Column(JSONB, default=list)
    modifiers = Column(JSONB, default=list)
    total_amount = Column(Numeric(12, 2))
    approved_amount = Column(Numeric(12, 2))
    denied_amount = Column(Numeric(12, 2))
    status = Column(String(50), default="submitted", index=True)
    priority = Column(String(20), default="normal")
    workflow_state = Column(JSONB, default=dict)
    langgraph_thread_id = Column(String(100))
    ai_validation_result = Column(JSONB)
    ai_payer_result = Column(JSONB)
    ai_coding_result = Column(JSONB)
    submission_payload = Column(JSONB)
    notes = Column(Text)
    is_duplicate = Column(Boolean, default=False)
    duplicate_of = Column(UUID(as_uuid=False), ForeignKey("claims.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    deleted_at = Column(DateTime(timezone=True))

    hospital = relationship("Hospital", back_populates="claims")
    insurance_company = relationship("InsuranceCompany", back_populates="claims")
    patient = relationship("Patient", back_populates="claims")
    submitter = relationship("User", back_populates="submitted_claims", foreign_keys=[submitted_by])
    assigned_reviewer = relationship("User", back_populates="assigned_claims", foreign_keys=[assigned_reviewer_id])
    documents = relationship("ClaimDocument", back_populates="claim", cascade="all, delete-orphan")
    status_history = relationship("ClaimStatus", back_populates="claim", order_by="ClaimStatus.created_at")
    workflow_steps = relationship("ClaimWorkflow", back_populates="claim", order_by="ClaimWorkflow.step_order")
    comments = relationship("ClaimComment", back_populates="claim")
    reviews = relationship("ClaimReview", back_populates="claim")

    __table_args__ = (
        Index("idx_claims_hospital_id", "hospital_id"),
        Index("idx_claims_insurance_id", "insurance_company_id"),
        Index("idx_claims_patient_id", "patient_id"),
        Index("idx_claims_created_at", "created_at"),
        Index("idx_claims_status", "status"),
    )


# =============================================
# Claim Document Model
# =============================================
class ClaimDocument(Base):
    __tablename__ = "claim_documents"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    claim_id = Column(UUID(as_uuid=False), ForeignKey("claims.id"), nullable=False)
    uploaded_by = Column(UUID(as_uuid=False), ForeignKey("users.id"))
    document_type = Column(String(100))
    file_name = Column(String(255))
    file_size = Column(Integer)
    mime_type = Column(String(100))
    google_drive_file_id = Column(String)
    google_drive_url = Column(String)
    ocr_extracted_text = Column(Text)
    ocr_status = Column(String(20), default="pending")
    ocr_confidence = Column(Float)
    is_processed = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    claim = relationship("Claim", back_populates="documents")
    uploader = relationship("User")


# =============================================
# Claim Status History
# =============================================
class ClaimStatus(Base):
    __tablename__ = "claim_status"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    claim_id = Column(UUID(as_uuid=False), ForeignKey("claims.id"), nullable=False)
    status = Column(String(50), nullable=False)
    changed_by = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=True)
    changed_by_agent = Column(String(100), nullable=True)
    reason = Column(Text)
    metadata_ = Column("metadata", JSONB)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    claim = relationship("Claim", back_populates="status_history")
    changed_by_user = relationship("User")


# =============================================
# Claim Workflow Steps
# =============================================
class ClaimWorkflow(Base):
    __tablename__ = "claim_workflow"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    claim_id = Column(UUID(as_uuid=False), ForeignKey("claims.id"), nullable=False)
    step_name = Column(String(100), nullable=False)
    step_order = Column(Integer)
    status = Column(String(50), default="pending")
    agent_name = Column(String(100))
    input_data = Column(JSONB)
    output_data = Column(JSONB)
    error_message = Column(Text)
    started_at = Column(DateTime(timezone=True))
    completed_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    claim = relationship("Claim", back_populates="workflow_steps")


# =============================================
# Claim Comments
# =============================================
class ClaimComment(Base):
    __tablename__ = "claim_comments"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    claim_id = Column(UUID(as_uuid=False), ForeignKey("claims.id"), nullable=False)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False)
    comment = Column(Text, nullable=False)
    is_internal = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    deleted_at = Column(DateTime(timezone=True))

    claim = relationship("Claim", back_populates="comments")
    user = relationship("User")


# =============================================
# Claim Reviews
# =============================================
class ClaimReview(Base):
    __tablename__ = "claim_reviews"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    claim_id = Column(UUID(as_uuid=False), ForeignKey("claims.id"), nullable=False)
    reviewer_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False)
    review_type = Column(String(50), default="initial")
    decision = Column(String(50))
    decision_reason = Column(Text)
    reviewed_fields = Column(JSONB)
    requested_documents = Column(JSONB)
    reviewed_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    claim = relationship("Claim", back_populates="reviews")
    reviewer = relationship("User", back_populates="reviews")


# =============================================
# Notifications
# =============================================
class Notification(Base):
    __tablename__ = "notifications"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=True)
    claim_id = Column(UUID(as_uuid=False), ForeignKey("claims.id"), nullable=True)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(50), default="info")
    channel = Column(String(50), default="in_app")
    is_read = Column(Boolean, default=False)
    sent_at = Column(DateTime(timezone=True))
    read_at = Column(DateTime(timezone=True))
    metadata_ = Column("metadata", JSONB)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="notifications")
    claim = relationship("Claim")


# =============================================
# Audit Logs
# =============================================
class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=True)
    action = Column(String(100), nullable=False)
    resource_type = Column(String(100))
    resource_id = Column(String)
    old_values = Column(JSONB)
    new_values = Column(JSONB)
    ip_address = Column(String(45))
    user_agent = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="audit_logs")

    __table_args__ = (
        Index("idx_audit_user_id", "user_id"),
        Index("idx_audit_created_at", "created_at"),
    )


# =============================================
# Analytics
# =============================================
class Analytics(Base):
    __tablename__ = "analytics"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    hospital_id = Column(UUID(as_uuid=False), ForeignKey("hospitals.id"), nullable=True)
    insurance_company_id = Column(UUID(as_uuid=False), ForeignKey("insurance_companies.id"), nullable=True)
    metric_type = Column(String(100), nullable=False)
    metric_value = Column(Numeric(15, 4))
    metric_date = Column(Date)
    metadata_ = Column("metadata", JSONB)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# =============================================
# Knowledge Documents (RAG)
# =============================================
class KnowledgeDocument(Base):
    __tablename__ = "knowledge_documents"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    title = Column(String(255), nullable=False)
    document_type = Column(String(100))
    insurance_company_id = Column(UUID(as_uuid=False), ForeignKey("insurance_companies.id"), nullable=True)
    file_name = Column(String(255))
    google_drive_file_id = Column(String)
    content_text = Column(Text)
    chunk_count = Column(Integer, default=0)
    is_indexed = Column(Boolean, default=False)
    indexed_at = Column(DateTime(timezone=True))
    uploaded_by = Column(UUID(as_uuid=False), ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    insurance_company = relationship("InsuranceCompany", back_populates="knowledge_documents")
    uploader = relationship("User")
    vector_chunks = relationship("VectorIndexMetadata", back_populates="document", cascade="all, delete-orphan")


# =============================================
# Vector Index Metadata
# =============================================
class VectorIndexMetadata(Base):
    __tablename__ = "vector_index_metadata"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    document_id = Column(UUID(as_uuid=False), ForeignKey("knowledge_documents.id"), nullable=False)
    chunk_index = Column(Integer)
    chunk_text = Column(Text)
    qdrant_point_id = Column(String(100))
    embedding_model = Column(String(100))
    token_count = Column(Integer)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    document = relationship("KnowledgeDocument", back_populates="vector_chunks")
