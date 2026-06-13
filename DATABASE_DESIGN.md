# Database Design — AI Healthcare Claims Processing Platform

## Database: PostgreSQL 16

## Schema Overview

```
users ──────────────┬── roles ── permissions
  │                 │
  ├── hospitals      ├── patients
  ├── insurance_cos  └── claims ──────────────┬── claim_documents
  └── audit_logs             │                ├── claim_status
                             │                ├── claim_workflow
                             │                ├── claim_comments
                             │                └── claim_reviews
notifications                                       │
analytics                                           │
knowledge_documents                          claim_reviews
vector_index_metadata
```

## Table Definitions

### users
```sql
- id: UUID PK
- email: VARCHAR(255) UNIQUE NOT NULL
- hashed_password: VARCHAR NOT NULL
- first_name: VARCHAR(100)
- last_name: VARCHAR(100)
- phone: VARCHAR(20)
- role_id: UUID FK → roles.id
- hospital_id: UUID FK → hospitals.id (nullable)
- insurance_company_id: UUID FK → insurance_companies.id (nullable)
- is_active: BOOLEAN DEFAULT TRUE
- is_verified: BOOLEAN DEFAULT FALSE
- avatar_url: VARCHAR
- last_login: TIMESTAMP
- created_at: TIMESTAMP DEFAULT NOW()
- updated_at: TIMESTAMP
- deleted_at: TIMESTAMP (soft delete)
```

### roles
```sql
- id: UUID PK
- name: VARCHAR(50) UNIQUE NOT NULL
- description: TEXT
- created_at: TIMESTAMP
```

### permissions
```sql
- id: UUID PK
- role_id: UUID FK → roles.id
- resource: VARCHAR(100) NOT NULL
- action: VARCHAR(50) NOT NULL  (create/read/update/delete/approve/reject)
- created_at: TIMESTAMP
```

### hospitals
```sql
- id: UUID PK
- name: VARCHAR(255) NOT NULL
- address: TEXT
- city: VARCHAR(100)
- state: VARCHAR(100)
- zip_code: VARCHAR(20)
- phone: VARCHAR(20)
- email: VARCHAR(255)
- npi_number: VARCHAR(20) UNIQUE
- tax_id: VARCHAR(20)
- license_number: VARCHAR(50)
- contact_person: VARCHAR(200)
- google_drive_folder_id: VARCHAR
- is_active: BOOLEAN DEFAULT TRUE
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
- deleted_at: TIMESTAMP
```

### insurance_companies
```sql
- id: UUID PK
- name: VARCHAR(255) NOT NULL
- payer_id: VARCHAR(50) UNIQUE
- address: TEXT
- city: VARCHAR(100)
- state: VARCHAR(100)
- zip_code: VARCHAR(20)
- phone: VARCHAR(20)
- email: VARCHAR(255)
- contact_person: VARCHAR(200)
- claims_submission_url: VARCHAR
- google_chat_webhook: VARCHAR
- is_active: BOOLEAN DEFAULT TRUE
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
- deleted_at: TIMESTAMP
```

### patients
```sql
- id: UUID PK
- hospital_id: UUID FK → hospitals.id
- first_name: VARCHAR(100) NOT NULL
- last_name: VARCHAR(100) NOT NULL
- date_of_birth: DATE
- gender: VARCHAR(20)
- ssn_last4: VARCHAR(4)
- address: TEXT
- city: VARCHAR(100)
- state: VARCHAR(100)
- zip_code: VARCHAR(20)
- phone: VARCHAR(20)
- email: VARCHAR(255)
- insurance_company_id: UUID FK → insurance_companies.id
- insurance_member_id: VARCHAR(100)
- insurance_group_number: VARCHAR(100)
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
- deleted_at: TIMESTAMP
```

### claims
```sql
- id: UUID PK
- claim_number: VARCHAR(50) UNIQUE NOT NULL
- hospital_id: UUID FK → hospitals.id
- insurance_company_id: UUID FK → insurance_companies.id
- patient_id: UUID FK → patients.id
- submitted_by: UUID FK → users.id
- assigned_reviewer: UUID FK → users.id (nullable)
- service_date: DATE NOT NULL
- discharge_date: DATE
- admission_type: VARCHAR(50)
- place_of_service: VARCHAR(50)
- diagnosis_codes: JSONB  -- array of ICD codes
- procedure_codes: JSONB  -- array of CPT/HCPCS codes
- modifiers: JSONB
- total_amount: DECIMAL(12,2)
- approved_amount: DECIMAL(12,2)
- denied_amount: DECIMAL(12,2)
- status: VARCHAR(50) DEFAULT 'submitted'
  -- submitted | validating | validated | payer_review | coding_review
  -- human_review | approved | denied | submitted_to_payer
  -- tracking | escalated | completed
- priority: VARCHAR(20) DEFAULT 'normal'  -- low|normal|high|urgent
- workflow_state: JSONB  -- LangGraph state snapshot
- langgraph_thread_id: VARCHAR(100)
- ai_validation_result: JSONB
- ai_payer_result: JSONB
- ai_coding_result: JSONB
- submission_payload: JSONB
- notes: TEXT
- is_duplicate: BOOLEAN DEFAULT FALSE
- duplicate_of: UUID FK → claims.id (nullable)
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
- deleted_at: TIMESTAMP
```

### claim_documents
```sql
- id: UUID PK
- claim_id: UUID FK → claims.id
- uploaded_by: UUID FK → users.id
- document_type: VARCHAR(100)
  -- eob|superbill|referral|prior_auth|medical_record|lab_report|other
- file_name: VARCHAR(255)
- file_size: INTEGER
- mime_type: VARCHAR(100)
- google_drive_file_id: VARCHAR
- google_drive_url: VARCHAR
- ocr_extracted_text: TEXT
- ocr_status: VARCHAR(20) DEFAULT 'pending'
- ocr_confidence: FLOAT
- is_processed: BOOLEAN DEFAULT FALSE
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

### claim_status
```sql
- id: UUID PK
- claim_id: UUID FK → claims.id
- status: VARCHAR(50) NOT NULL
- changed_by: UUID FK → users.id (nullable)
- changed_by_agent: VARCHAR(100) (nullable)
- reason: TEXT
- metadata: JSONB
- created_at: TIMESTAMP
```

### claim_workflow
```sql
- id: UUID PK
- claim_id: UUID FK → claims.id
- step_name: VARCHAR(100) NOT NULL
- step_order: INTEGER
- status: VARCHAR(50)  -- pending|running|completed|failed|skipped
- agent_name: VARCHAR(100)
- input_data: JSONB
- output_data: JSONB
- error_message: TEXT
- started_at: TIMESTAMP
- completed_at: TIMESTAMP
- created_at: TIMESTAMP
```

### claim_comments
```sql
- id: UUID PK
- claim_id: UUID FK → claims.id
- user_id: UUID FK → users.id
- comment: TEXT NOT NULL
- is_internal: BOOLEAN DEFAULT FALSE
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
- deleted_at: TIMESTAMP
```

### claim_reviews
```sql
- id: UUID PK
- claim_id: UUID FK → claims.id
- reviewer_id: UUID FK → users.id
- review_type: VARCHAR(50)  -- initial|escalated|final
- decision: VARCHAR(50)  -- approved|rejected|clarification_requested
- decision_reason: TEXT
- reviewed_fields: JSONB
- requested_documents: JSONB
- reviewed_at: TIMESTAMP
- created_at: TIMESTAMP
```

### notifications
```sql
- id: UUID PK
- user_id: UUID FK → users.id (nullable)
- claim_id: UUID FK → claims.id (nullable)
- title: VARCHAR(255)
- message: TEXT
- type: VARCHAR(50)  -- info|warning|error|success|escalation
- channel: VARCHAR(50)  -- in_app|email|google_chat|sms
- is_read: BOOLEAN DEFAULT FALSE
- sent_at: TIMESTAMP
- read_at: TIMESTAMP
- metadata: JSONB
- created_at: TIMESTAMP
```

### audit_logs
```sql
- id: UUID PK
- user_id: UUID FK → users.id (nullable)
- action: VARCHAR(100) NOT NULL
- resource_type: VARCHAR(100)
- resource_id: UUID
- old_values: JSONB
- new_values: JSONB
- ip_address: VARCHAR(45)
- user_agent: TEXT
- created_at: TIMESTAMP
```

### analytics
```sql
- id: UUID PK
- hospital_id: UUID FK (nullable)
- insurance_company_id: UUID FK (nullable)
- metric_type: VARCHAR(100)
- metric_value: DECIMAL(15,4)
- metric_date: DATE
- metadata: JSONB
- created_at: TIMESTAMP
```

### knowledge_documents
```sql
- id: UUID PK
- title: VARCHAR(255) NOT NULL
- document_type: VARCHAR(100)  -- payer_rules|sop|policy|coding_manual
- insurance_company_id: UUID FK (nullable)
- file_name: VARCHAR(255)
- google_drive_file_id: VARCHAR
- content_text: TEXT
- chunk_count: INTEGER DEFAULT 0
- is_indexed: BOOLEAN DEFAULT FALSE
- indexed_at: TIMESTAMP
- uploaded_by: UUID FK → users.id
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

### vector_index_metadata
```sql
- id: UUID PK
- document_id: UUID FK → knowledge_documents.id
- chunk_index: INTEGER
- chunk_text: TEXT
- qdrant_point_id: VARCHAR(100)
- embedding_model: VARCHAR(100)
- token_count: INTEGER
- created_at: TIMESTAMP
```

## Indexes
```sql
CREATE INDEX idx_claims_status ON claims(status);
CREATE INDEX idx_claims_hospital_id ON claims(hospital_id);
CREATE INDEX idx_claims_insurance_id ON claims(insurance_company_id);
CREATE INDEX idx_claims_patient_id ON claims(patient_id);
CREATE INDEX idx_claims_created_at ON claims(created_at DESC);
CREATE INDEX idx_claim_status_claim_id ON claim_status(claim_id);
CREATE INDEX idx_claim_workflow_claim_id ON claim_workflow(claim_id);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_claims_diagnosis ON claims USING gin(diagnosis_codes);
CREATE INDEX idx_claims_procedure ON claims USING gin(procedure_codes);
```
