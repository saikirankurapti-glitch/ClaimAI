# Module Development Checklist — AI Healthcare Claims Processing Platform

## Module 1: Authentication Module

### Purpose
Secure JWT-based authentication with refresh token rotation and role enforcement.

### Features
- Login / Logout
- Register (hospital admin self-registration)
- Forgot / Reset Password
- Email verification
- Refresh token rotation
- Session management

### Backend Tasks
- [x] POST /api/v1/auth/login
- [x] POST /api/v1/auth/register
- [x] POST /api/v1/auth/refresh
- [x] POST /api/v1/auth/logout
- [x] POST /api/v1/auth/forgot-password
- [x] POST /api/v1/auth/reset-password
- [x] POST /api/v1/auth/verify-email

### Frontend Tasks
- [x] LoginPage component
- [x] RegisterPage component
- [x] ForgotPasswordPage
- [x] AuthGuard / ProtectedRoute HOC
- [x] useAuth Zustand store

### Database Tasks
- [x] users table
- [x] roles table
- [x] permissions table

### Completion Criteria
- JWT issued on login, refreshed transparently
- RBAC enforced on all protected routes
- Audit log entry on every auth event

---

## Module 2: User Management Module

### Purpose
Manage platform users, roles, and permissions.

### Backend Tasks
- [x] GET /api/v1/users
- [x] POST /api/v1/users
- [x] GET /api/v1/users/{id}
- [x] PUT /api/v1/users/{id}
- [x] DELETE /api/v1/users/{id}
- [x] GET /api/v1/roles
- [x] POST /api/v1/roles

### Frontend Tasks
- [x] UserManagementPage
- [x] UserTable with DataTable component
- [x] CreateUserModal
- [x] RoleAssignment

### Completion Criteria
- Super admin can CRUD all users
- Hospital admin can manage their own users only
- Role changes are audit logged

---

## Module 3: Hospital Management Module

### Purpose
Manage hospital entities, their staff, and Google Drive folder setup.

### Backend Tasks
- [x] CRUD /api/v1/hospitals
- [x] GET /api/v1/hospitals/{id}/staff
- [x] POST /api/v1/hospitals/{id}/setup-drive

### Frontend Tasks
- [x] HospitalManagementPage
- [x] HospitalForm
- [x] HospitalDashboard widgets

### Completion Criteria
- Hospitals can be created and assigned Drive folders
- Stats visible per hospital

---

## Module 4: Insurance Company Module

### Purpose
Manage insurance payer entities, their rules, and webhooks.

### Backend Tasks
- [x] CRUD /api/v1/insurance-companies
- [x] POST /api/v1/insurance-companies/{id}/test-webhook

### Frontend Tasks
- [x] InsurancePage
- [x] InsuranceForm
- [x] InsuranceDashboard widgets

### Completion Criteria
- Insurance companies have payer IDs and webhook URLs
- Webhook test functional

---

## Module 5: Claims Module

### Purpose
Core claim lifecycle management.

### Backend Tasks
- [x] POST /api/v1/claims (create claim)
- [x] GET /api/v1/claims (list with filters)
- [x] GET /api/v1/claims/{id} (detail)
- [x] PUT /api/v1/claims/{id} (update)
- [x] POST /api/v1/claims/{id}/submit (trigger workflow)
- [x] POST /api/v1/claims/{id}/documents (upload document)
- [x] GET /api/v1/claims/{id}/workflow (workflow status)
- [x] GET /api/v1/claims/{id}/timeline (status history)

### Frontend Tasks
- [x] ClaimsListPage (DataTable + filters)
- [x] ClaimDetailPage
- [x] ClaimUploadPage (wizard)
- [x] WorkflowTimeline component
- [x] ClaimStatusBadge component

### Database Tasks
- [x] claims table
- [x] claim_documents table
- [x] claim_status table
- [x] claim_workflow table

### Completion Criteria
- Claims can be created, submitted, and tracked end-to-end
- Workflow state persisted and resumable

---

## Module 6: Document Management Module

### Purpose
Upload, OCR process, and store medical documents.

### Backend Tasks
- [x] POST /api/v1/documents/upload
- [x] GET /api/v1/documents/{id}
- [x] POST /api/v1/documents/{id}/ocr
- [x] POST /api/v1/documents/{id}/drive-upload

### Frontend Tasks
- [x] FileUploader component
- [x] DocumentViewer component

### Completion Criteria
- Documents uploaded to Google Drive
- OCR text extracted and stored

---

## Module 7: AI Agent Module

### Purpose
LangGraph workflow execution and agent management.

### Backend Tasks
- [x] POST /api/v1/agents/run-workflow/{claim_id}
- [x] GET /api/v1/agents/workflow-status/{thread_id}
- [x] POST /api/v1/agents/resume/{thread_id}
- [x] GET /api/v1/agents/health

### Completion Criteria
- Full 8-agent workflow executes end-to-end
- State persists across interruptions
- Human review pause/resume works

---

## Module 8: Human Review Module

### Purpose
Review queue for claims requiring human decision.

### Backend Tasks
- [x] GET /api/v1/reviews/queue
- [x] POST /api/v1/reviews/{claim_id}/decide
- [x] GET /api/v1/reviews/my-reviews

### Frontend Tasks
- [x] HumanReviewQueuePage
- [x] ClaimReviewPanel component

### Completion Criteria
- Reviewers see only their assigned claims
- Decision resumes LangGraph workflow

---

## Module 9: Notification Module

### Purpose
Multi-channel notifications (in-app, email, Google Chat).

### Backend Tasks
- [x] GET /api/v1/notifications
- [x] PUT /api/v1/notifications/{id}/read
- [x] POST /api/v1/notifications/send

### Frontend Tasks
- [x] NotificationsPage
- [x] NotificationBell in Navbar
- [x] Toast system

### Completion Criteria
- In-app, email, and Google Chat notifications functional

---

## Module 10: Analytics Module

### Purpose
Claims analytics, dashboards, and reporting.

### Backend Tasks
- [x] GET /api/v1/analytics/dashboard
- [x] GET /api/v1/analytics/claims-trend
- [x] GET /api/v1/analytics/agent-performance
- [x] GET /api/v1/analytics/denial-analysis

### Frontend Tasks
- [x] AnalyticsPage
- [x] Charts (Recharts): bar, line, pie, area

### Completion Criteria
- All dashboard KPIs populated from real data
- Charts render with historical data

---

## Module 11: Audit Logging Module

### Purpose
Immutable audit trail for compliance.

### Backend Tasks
- [x] GET /api/v1/audit-logs
- [x] Automatic logging on all mutations

### Frontend Tasks
- [x] AuditLogsPage with DataTable

### Completion Criteria
- Every state change and user action logged
- Exportable audit trail

---

## Module 12: Workflow Tracking Module

### Purpose
Visual workflow status and history.

### Backend Tasks
- [x] GET /api/v1/claims/{id}/workflow
- [x] WebSocket /ws/workflow/{claim_id}

### Frontend Tasks
- [x] WorkflowTimeline component
- [x] Real-time status updates via WebSocket

### Completion Criteria
- Workflow steps visible with timestamps
- Real-time updates without page refresh

---

## Module 13: Knowledge Base Module

### Purpose
RAG document management — upload, process, index to Qdrant.

### Backend Tasks
- [x] POST /api/v1/knowledge/upload
- [x] POST /api/v1/knowledge/{id}/index
- [x] GET /api/v1/knowledge/search?q=
- [x] GET /api/v1/knowledge

### Frontend Tasks
- [x] KnowledgeBasePage
- [x] DocumentUploadWizard
- [x] SearchInterface

### Completion Criteria
- PDFs uploaded, chunked, embedded, stored in Qdrant
- Semantic search returns relevant results
- Payer Rules Agent uses this in workflow
