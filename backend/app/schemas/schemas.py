"""
Pydantic Schemas — All request/response models
"""
from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import date, datetime
from decimal import Decimal


# =============================================
# Shared Primitives
# =============================================
class MessageResponse(BaseModel):
    message: str


class PaginationMeta(BaseModel):
    total: int
    page: int
    per_page: int
    total_pages: int


class PaginatedResponse(BaseModel):
    items: List[Any]
    meta: PaginationMeta


# =============================================
# Auth
# =============================================
class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: Any  # UserResponse


class LoginResponse(TokenResponse):
    pass


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    role_name: Optional[str] = "billing_staff"
    hospital_id: Optional[str] = None


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


# =============================================
# Roles & Permissions
# =============================================
class PermissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    resource: str
    action: str


class RoleCreate(BaseModel):
    name: str
    description: Optional[str] = None


class RoleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    permissions: List[PermissionResponse] = []


# =============================================
# Users
# =============================================
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    role_id: Optional[str] = None
    hospital_id: Optional[str] = None
    insurance_company_id: Optional[str] = None


class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: Optional[bool] = None
    role_id: Optional[str] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: bool
    is_verified: bool
    last_login: Optional[datetime] = None
    created_at: datetime
    role: Optional[RoleResponse] = None
    hospital_id: Optional[str] = None
    insurance_company_id: Optional[str] = None


# =============================================
# Hospitals
# =============================================
class HospitalCreate(BaseModel):
    name: str
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    npi_number: Optional[str] = None
    tax_id: Optional[str] = None
    contact_person: Optional[str] = None
    google_drive_folder_id: Optional[str] = None


class HospitalUpdate(BaseModel):
    name: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    is_active: Optional[bool] = None


class HospitalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    npi_number: Optional[str] = None
    tax_id: Optional[str] = None
    contact_person: Optional[str] = None
    google_drive_folder_id: Optional[str] = None
    is_active: bool
    created_at: datetime


# =============================================
# Insurance Companies
# =============================================
class InsuranceCompanyCreate(BaseModel):
    name: str
    payer_id: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    contact_person: Optional[str] = None
    claims_submission_url: Optional[str] = None
    google_chat_webhook: Optional[str] = None


class InsuranceCompanyUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    claims_submission_url: Optional[str] = None
    google_chat_webhook: Optional[str] = None
    is_active: Optional[bool] = None


class InsuranceCompanyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    payer_id: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    contact_person: Optional[str] = None
    claims_submission_url: Optional[str] = None
    is_active: bool
    created_at: datetime


# =============================================
# Patients
# =============================================
class PatientCreate(BaseModel):
    hospital_id: str
    first_name: str
    last_name: str
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    insurance_company_id: Optional[str] = None
    insurance_member_id: Optional[str] = None
    insurance_group_number: Optional[str] = None


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    hospital_id: str
    first_name: str
    last_name: str
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    insurance_company_id: Optional[str] = None
    insurance_member_id: Optional[str] = None
    insurance_group_number: Optional[str] = None
    created_at: datetime


# =============================================
# Claims
# =============================================
class ClaimCreate(BaseModel):
    hospital_id: str
    insurance_company_id: str
    patient_id: str
    service_date: date
    discharge_date: Optional[date] = None
    diagnosis_codes: List[str]
    procedure_codes: List[str]
    modifiers: Optional[List[str]] = []
    total_amount: Optional[Decimal] = None
    priority: str = "normal"
    notes: Optional[str] = None
    place_of_service: Optional[str] = None
    admission_type: Optional[str] = None


class ClaimUpdate(BaseModel):
    assigned_reviewer_id: Optional[str] = None
    priority: Optional[str] = None
    notes: Optional[str] = None
    diagnosis_codes: Optional[List[str]] = None
    procedure_codes: Optional[List[str]] = None


class ClaimStatusHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: str
    changed_by_agent: Optional[str] = None
    reason: Optional[str] = None
    created_at: datetime


class ClaimDocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    document_type: Optional[str] = None
    file_name: Optional[str] = None
    file_size: Optional[int] = None
    google_drive_url: Optional[str] = None
    google_drive_file_id: Optional[str] = None
    ocr_status: str
    is_processed: bool
    created_at: datetime


class ClaimReviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    reviewer_id: str
    decision: str
    reason: Optional[str] = None
    review_notes: Optional[str] = None
    created_at: datetime


class ClaimListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    status: str
    priority: str
    total_amount: Optional[Decimal] = None
    service_date: date
    created_at: datetime
    patient: Optional[PatientResponse] = None
    hospital: Optional[HospitalResponse] = None
    insurance_company: Optional[InsuranceCompanyResponse] = None


class ClaimDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    hospital_id: str
    insurance_company_id: str
    patient_id: str
    submitted_by: Optional[str] = None
    assigned_reviewer_id: Optional[str] = None
    service_date: date
    discharge_date: Optional[date] = None
    diagnosis_codes: List[str] = []
    procedure_codes: List[str] = []
    modifiers: List[str] = []
    total_amount: Optional[Decimal] = None
    approved_amount: Optional[Decimal] = None
    denied_amount: Optional[Decimal] = None
    status: str
    priority: str
    langgraph_thread_id: Optional[str] = None
    ai_validation_result: Optional[Dict] = None
    ai_payer_result: Optional[Dict] = None
    ai_coding_result: Optional[Dict] = None
    notes: Optional[str] = None
    is_duplicate: bool = False
    created_at: datetime
    updated_at: Optional[datetime] = None
    patient: Optional[PatientResponse] = None
    hospital: Optional[HospitalResponse] = None
    insurance_company: Optional[InsuranceCompanyResponse] = None
    documents: List[ClaimDocumentResponse] = []
    status_history: List[ClaimStatusHistoryResponse] = []


class ClaimResponse(ClaimDetailResponse):
    pass


class WorkflowStatusResponse(BaseModel):
    claim_id: str
    thread_id: Optional[str] = None
    current_step: str
    status: str
    workflow_steps: List[Dict[str, Any]] = []
    needs_human_review: bool = False
    is_escalated: bool = False


class ReviewDecisionRequest(BaseModel):
    decision: str  # approved, rejected, clarification_requested
    reason: str
    review_notes: Optional[str] = None


# =============================================
# Analytics
# =============================================
class DashboardMetrics(BaseModel):
    total_claims: int = 0
    approved_claims: int = 0
    denied_claims: int = 0
    pending_claims: int = 0
    in_review_claims: int = 0
    escalated_claims: int = 0
    total_amount_submitted: float = 0.0
    total_amount_approved: float = 0.0
    total_amount_denied: float = 0.0
    acceptance_rate: float = 0.0
    denial_rate: float = 0.0
    avg_processing_days: float = 0.0
    claims_today: int = 0
    claims_this_week: int = 0
    claims_this_month: int = 0


# =============================================
# Notifications
# =============================================
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: Optional[str] = None
    claim_id: Optional[str] = None
    title: str
    message: str
    type: str
    channel: str
    is_read: bool
    read_at: Optional[datetime] = None
    created_at: datetime


# =============================================
# Audit Logs
# =============================================
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: Optional[str] = None
    action: str
    resource_type: Optional[str] = None
    resource_id: Optional[str] = None
    old_values: Optional[Dict] = None
    new_values: Optional[Dict] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime


# =============================================
# Knowledge Documents
# =============================================
class KnowledgeDocCreate(BaseModel):
    title: str
    document_type: str
    insurance_company_id: Optional[str] = None


class KnowledgeDocResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    document_type: str
    insurance_company_id: Optional[str] = None
    file_name: Optional[str] = None
    chunk_count: int = 0
    is_indexed: bool = False
    indexed_at: Optional[datetime] = None
    created_at: datetime


class KnowledgeSearchResult(BaseModel):
    document_id: str
    title: str
    document_type: str
    chunk_text: str
    score: float
    chunk_index: int
