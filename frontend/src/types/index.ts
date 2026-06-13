// Type definitions for the entire frontend
export interface PaginationMeta {
  total: number
  page: number
  per_page: number
  total_pages: number
}

export interface PaginatedResponse<T> {
  items: T[]
  meta: PaginationMeta
}

export type ClaimStatus =
  | 'submitted' | 'validating' | 'validated' | 'payer_review'
  | 'coding_review' | 'human_review' | 'approved' | 'denied'
  | 'submitted_to_payer' | 'tracking' | 'escalated' | 'completed' | 'cancelled'

export type ClaimPriority = 'low' | 'normal' | 'high' | 'urgent'

export interface Patient {
  id: string
  hospital_id: string
  first_name: string
  last_name: string
  date_of_birth?: string
  gender?: string
  phone?: string
  email?: string
  insurance_company_id?: string
  insurance_member_id?: string
  insurance_group_number?: string
  created_at: string
}

export interface Hospital {
  id: string
  name: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  phone?: string
  email?: string
  npi_number?: string
  tax_id?: string
  contact_person?: string
  google_drive_folder_id?: string
  is_active: boolean
  created_at: string
}

export interface InsuranceCompany {
  id: string
  name: string
  payer_id?: string
  address?: string
  city?: string
  state?: string
  phone?: string
  email?: string
  contact_person?: string
  claims_submission_url?: string
  is_active: boolean
  created_at: string
}

export interface ClaimDocument {
  id: string
  document_type?: string
  file_name?: string
  file_size?: number
  google_drive_url?: string
  ocr_status: string
  is_processed: boolean
  created_at: string
}

export interface ClaimStatusHistory {
  id: string
  status: string
  changed_by_agent?: string
  reason?: string
  created_at: string
}

export interface ClaimWorkflowStep {
  id: string
  step_name: string
  step_order: number
  status: string
  agent_name?: string
  output_data?: Record<string, unknown>
  error_message?: string
  started_at?: string
  completed_at?: string
}

export interface Claim {
  id: string
  claim_number: string
  hospital_id: string
  insurance_company_id: string
  patient_id: string
  submitted_by?: string
  assigned_reviewer_id?: string
  service_date: string
  discharge_date?: string
  diagnosis_codes: string[]
  procedure_codes: string[]
  modifiers: string[]
  total_amount?: number
  approved_amount?: number
  denied_amount?: number
  status: ClaimStatus
  priority: ClaimPriority
  langgraph_thread_id?: string
  ai_validation_result?: Record<string, unknown>
  ai_payer_result?: Record<string, unknown>
  ai_coding_result?: Record<string, unknown>
  notes?: string
  is_duplicate: boolean
  created_at: string
  updated_at?: string
  patient?: Patient
  hospital?: Hospital
  insurance_company?: InsuranceCompany
  documents: ClaimDocument[]
  status_history: ClaimStatusHistory[]
}

export interface ClaimListItem {
  id: string
  claim_number: string
  status: ClaimStatus
  priority: ClaimPriority
  total_amount?: number
  service_date: string
  created_at: string
  patient?: Patient
  hospital?: Hospital
  insurance_company?: InsuranceCompany
}

export interface DashboardMetrics {
  total_claims: number
  approved_claims: number
  denied_claims: number
  pending_claims: number
  in_review_claims: number
  escalated_claims: number
  total_amount_submitted: number
  total_amount_approved: number
  total_amount_denied: number
  acceptance_rate: number
  denial_rate: number
  avg_processing_days: number
  claims_today: number
  claims_this_week: number
  claims_this_month: number
}

export interface Notification {
  id: string
  title: string
  message: string
  type: 'info' | 'warning' | 'error' | 'success' | 'escalation'
  channel: string
  is_read: boolean
  sent_at?: string
  claim_id?: string
  created_at: string
}

export interface AuditLog {
  id: string
  user_id?: string
  action: string
  resource_type?: string
  resource_id?: string
  old_values?: Record<string, unknown>
  new_values?: Record<string, unknown>
  ip_address?: string
  created_at: string
}

export interface KnowledgeDocument {
  id: string
  title: string
  document_type: string
  insurance_company_id?: string
  file_name?: string
  chunk_count: number
  is_indexed: boolean
  indexed_at?: string
  created_at: string
}

export interface TrendDataPoint {
  date: string
  total: number
  approved: number
  denied: number
  pending: number
}

export interface AgentPerformance {
  agent_name: string
  total_processed: number
  success_rate: number
  error_rate: number
  avg_duration_seconds: number
}
