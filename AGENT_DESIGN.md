# Agent Design — AI Healthcare Claims Processing Platform

## LangGraph Workflow Overview

```
[CLAIM SUBMITTED]
       ↓
[1. VALIDATION AGENT]     → invalid → [REJECTED]
       ↓ valid
[2. PAYER RULES AGENT]    → violation → [HUMAN REVIEW]
       ↓ passed
[3. CODING COMPLIANCE]    → issues → [HUMAN REVIEW]
       ↓ passed
[4. HUMAN REVIEW NODE]    → rejected → [REJECTED]
       ↓ approved
[5. SUBMISSION AGENT]
       ↓
[6. STATUS TRACKING AGENT]
       ↓ (background loop)
[7. ESCALATION AGENT]     → escalated → [NOTIFICATIONS]
       ↓
[8. ANALYTICS AGENT]
       ↓
[COMPLETED]
```

## State Schema (ClaimWorkflowState)

```python
class ClaimWorkflowState(TypedDict):
    claim_id: str
    claim_data: dict
    patient_data: dict
    hospital_data: dict
    insurance_data: dict
    documents: list[dict]
    
    # Agent outputs
    validation_result: dict       # {valid, errors, warnings}
    payer_rules_result: dict      # {passed, violations, retrieved_rules}
    coding_result: dict           # {valid, issues, suggestions}
    human_review_result: dict     # {decision, reason, reviewer_id}
    submission_result: dict       # {payload, submitted_at, reference_id}
    tracking_result: dict         # {status, history}
    escalation_result: dict       # {escalated, reason, actions_taken}
    analytics_result: dict        # {metrics_updated}
    
    # Workflow control
    current_step: str
    needs_human_review: bool
    is_escalated: bool
    error: str | None
    messages: list                # LangChain message history
```

## Agent 1: Validation Agent

### Purpose
Validates claim completeness and correctness before processing.

### Tools
- `check_required_fields(claim_data)` → missing fields list
- `verify_insurance_coverage(patient_id, insurance_id)` → coverage status
- `detect_duplicate(claim_number, service_date, patient_id)` → duplicate claims
- `validate_date_ranges(service_date, discharge_date)` → date validity
- `validate_amount_format(total_amount)` → amount validity

### LLM Usage
- Groq llama-3.1-8b-instant for field analysis
- Structured output via Pydantic

### Output Schema
```python
class ValidationResult(BaseModel):
    is_valid: bool
    confidence_score: float
    missing_fields: list[str]
    invalid_fields: list[dict]
    is_duplicate: bool
    duplicate_claim_id: str | None
    insurance_verified: bool
    warnings: list[str]
    recommendation: Literal["valid", "invalid", "needs_review"]
```

## Agent 2: Payer Rules Agent (RAG)

### Purpose
Validates claim against insurance payer-specific rules retrieved from Qdrant.

### RAG Pipeline
1. Extract claim context (payer_id, procedure_codes, diagnosis_codes)
2. Query Qdrant with semantic search
3. Retrieve top-5 relevant payer rule chunks
4. LLM analyzes claim against rules
5. Returns compliance result

### Tools
- `search_payer_rules(payer_id, procedure_codes)` → relevant rules
- `check_prior_authorization(procedure_codes, insurance_id)` → auth status
- `validate_modifiers(procedure_codes, modifiers)` → modifier validity
- `check_bundling_rules(procedure_codes)` → bundling issues

### Qdrant Collection
- Collection: `payer_rules`
- Embedding model: `sentence-transformers/all-MiniLM-L6-v2`
- Distance: Cosine
- Payload: {payer_id, rule_type, effective_date, rule_text}

### Output Schema
```python
class PayerRulesResult(BaseModel):
    passed: bool
    violations: list[dict]
    prior_auth_required: bool
    prior_auth_status: str
    coverage_verified: bool
    modifier_issues: list[str]
    bundling_issues: list[str]
    retrieved_rules: list[str]
    recommendation: Literal["pass", "fail", "review"]
```

## Agent 3: Coding Compliance Agent

### Purpose
Validates ICD-10, CPT, and HCPCS codes and their mapping validity.

### LLM
- Groq llama-3.1-70b-versatile for code analysis
- System prompt with medical coding expertise

### Tools
- `validate_icd_codes(codes)` → ICD validity from knowledge base
- `validate_cpt_codes(codes)` → CPT validity
- `validate_hcpcs_codes(codes)` → HCPCS validity
- `check_diagnosis_procedure_mapping(icd_codes, cpt_codes)` → clinical logic

### Output Schema
```python
class CodingResult(BaseModel):
    is_compliant: bool
    icd_issues: list[dict]
    cpt_issues: list[dict]
    hcpcs_issues: list[dict]
    mapping_issues: list[str]
    suggestions: list[str]
    recommendation: Literal["compliant", "non_compliant", "review"]
```

## Agent 4: Human Review Node

### Purpose
LangGraph interrupt node — pauses workflow for human decision.

### Mechanism
- Uses `interrupt()` from LangGraph
- Saves state to PostgreSQL via checkpoint
- Frontend polls for `status = "human_review"`
- Reviewer submits decision via API
- Workflow resumes with `Command(resume=decision)`

### Input to Reviewer
- Full claim data
- All agent outputs
- Flagged issues
- Suggested actions

### Review Actions
- `approve` → continue to submission
- `reject` → terminal state
- `request_clarification` → pause, notify hospital

## Agent 5: Submission Agent

### Purpose
Packages and submits approved claim to insurance payer.

### Actions
1. Build structured EDI-like submission payload (JSON)
2. Attach all documents (Google Drive links)
3. Record submission timestamp
4. Update claim status to `submitted_to_payer`
5. Store submission reference ID

### Output Schema
```python
class SubmissionResult(BaseModel):
    success: bool
    reference_id: str
    submitted_at: datetime
    payload_summary: dict
    documents_included: list[str]
```

## Agent 6: Status Tracking Agent

### Purpose
Periodically polls and updates claim status after submission.

### Mechanism
- Celery periodic task (every 4 hours)
- Checks submission reference with mock/real payer endpoint
- Updates claim_status table
- Sends notifications on status change

### Status Transitions
- submitted_to_payer → under_review → approved/denied/additional_info_needed

## Agent 7: Escalation Agent

### Purpose
Detects claims needing escalation and triggers notifications.

### Escalation Triggers
- Claim older than 7 days with no update
- Denied claim
- Missing required documents after 48 hours
- High-value claim (>$10,000) stuck in review

### Actions
- Send Google Chat webhook notification
- Send Gmail notification to assigned reviewer
- Create Google Calendar reminder
- Set claim priority to `urgent`

## Agent 8: Analytics Agent

### Purpose
Aggregates and stores analytics metrics after workflow completion.

### Metrics Generated
- Acceptance rate by hospital/insurance
- Denial rate by denial reason
- Average processing time
- Escalation rate
- Agent performance metrics
- Revenue recovered/lost

### Storage
- PostgreSQL analytics table
- Daily aggregation via Celery
