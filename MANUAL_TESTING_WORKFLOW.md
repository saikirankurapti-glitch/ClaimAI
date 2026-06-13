# Manual Testing & Live Integration Guide
## AI-Powered Healthcare Claims Processing Platform

This guide outlines how to manually test the multi-agent claims processing workflow (LangGraph) and verify both mock runs and live API integrations (Groq LLM, Qdrant, Google Workspace).

---

## 🛠️ Step 1: Start the Platform

Before running tests, make sure all services are running and the database has been seeded.

### Run with Docker Compose (Recommended)
```bash
# Start all containers
docker-compose up --build -d

# Verify services are healthy
docker-compose ps
```

### Access Ports:
*   **Frontend Web Console:** [http://localhost](http://localhost) (Nginx port 80)
*   **FastAPI backend docs:** [http://localhost:8000/api/docs](http://localhost:8000/api/docs)
*   **Credentials to Login:** `admin@claims.ai` / `Admin@123456`

---

## 🧑‍💻 Step 2: Testing the 8 Agents (Manual Testing Scenarios)

The claims platform runs a LangGraph state machine consisting of 8 specialized agents. Below are three test scenarios to verify them.

### Scenario A: Fully Automated Pass (No Human Intervention)
*   **Goal:** Verify Agents 1, 2, 3, 5, 6, 7, and 8 run in sequence without halting.
*   **Steps:**
    1. Log in to the web console at [http://localhost](http://localhost).
    2. Go to **Upload Claim** (or click "Create Claim" in the UI).
    3. Fill in the following valid details:
        *   **Patient:** John Doe (Member ID: `MC-JD-8374`)
        *   **Insurance Payer:** Medicare Part B
        *   **Diagnosis Code:** `I10` (Essential Hypertension - valid format)
        *   **Procedure Code:** `99213` (Outpatient visit - valid CPT)
        *   **Total Amount:** `$450.00` (Below escalation threshold)
    4. Click **Submit Claim**.
    5. **What to observe:**
        *   **Validation Agent (Agent 1):** Scans details and returns `is_valid: true`.
        *   **Payer Rules RAG (Agent 2):** Queries Qdrant, finds no conflicting rules, returns `recommendation: pass`.
        *   **Coding Agent (Agent 3):** Validates CPT/ICD-10 format, returns `is_compliant: true`.
        *   **Submission Agent (Agent 5):** Packages the claim into EDI-837 format and sends it to the payer.
        *   **Status Tracking (Agent 6):** Marks claim as `submitted_to_payer`.
        *   **Escalation Agent (Agent 7):** Scans values, no triggers met, passes.
        *   **Analytics Agent (Agent 8):** Records metrics, final claim status: **Submitted**.

---

### Scenario B: Human Review Interrupt & Resume Flow
*   **Goal:** Verify the **Human Review Interrupt (Agent 4)** halts execution, holds graph state, and resumes correctly after human action.
*   **Steps:**
    1. Go to **Upload Claim**.
    2. Input details with a deliberately invalid or incomplete format:
        *   **Patient:** Jane Smith
        *   **Insurance Payer:** Aetna Health
        *   **Diagnosis Code:** `INVALID-CODE-123` (Triggers format violation)
        *   **Total Amount:** `$2,500.00`
    3. Submit the claim.
    4. **What to observe:**
        *   The workflow will start, run **Agent 1** (or **Agent 3**), detect the formatting issue, flag `needs_human_review: true`, and pause execution at the **Human Review** node.
    5. Navigate to the **Human Review Queue** page in the frontend dashboard.
    6. Locate the claim (`CLM-xxxx`) showing status `Awaiting Review`.
    7. Click **Review**, inspect the errors (the system will highlight the invalid diagnosis code).
    8. Select **Approve (Force Pass)** or **Reject**.
    9. **What to observe:**
        *   Upon submitting your decision, the backend calls `/api/v1/agents/resume/{thread_id}`.
        *   The LangGraph workflow resumes from the paused checkpointer state and moves the claim to either **Submission** (if approved) or **Denied** (if rejected).

---

### Scenario C: High-Value Escalation (Agent 7)
*   **Goal:** Verify the **Escalation Agent (Agent 7)** fires alerts on claims meeting high-value thresholds.
*   **Steps:**
    1. Go to **Upload Claim**.
    2. Input a valid claim structure but with a high total charge:
        *   **Total Amount:** `$15,500.00` (Default threshold is `$10,000.00`)
        *   **Procedure Code:** `27447` (Total knee arthroplasty)
    3. Submit the claim.
    4. **What to observe:**
        *   The claim will run through standard validation.
        *   Upon reaching **Escalation Agent (Agent 7)**, the amount triggers the high-value threshold (`>= $10,000.00`).
        *   The agent marks the claim `is_escalated: true` and triggers email/chat alerts.

---

## ⚡ Step 3: Testing with Live Data

To transition from mock workflows to testing with real, live inputs, configure the following integrations:

### 1. Vector Database RAG (Payer Rules Agent)
*   **Action:** Upload real payer policy documents to vector search.
*   **Steps:**
    1. Go to the **Knowledge Base** section in the web app.
    2. Upload an official PDF detailing insurance policies (e.g., "Medicare Prior Authorization Guidelines 2026").
    3. The backend chunks, embeds (using `sentence-transformers`), and indexes this document into Qdrant.
    4. Upload a claim that requires prior authorization based on the PDF.
    5. **Result:** The **Payer Rules Agent** will retrieve the specific policy clause from Qdrant and flag the claim for missing prior authorization.

### 2. Live Document OCR Processing
*   **Action:** Process scanned image/invoice files.
*   **Steps:**
    1. Ensure your scanned claim documents (PDFs, JPEGs, or PNGs) are placed inside a folder.
    2. Go to **Upload Claim** wizard, upload a scanned medical invoice.
    3. If `PaddleOCR` is installed on the host, it extracts text from the image. If not, the system uses the `pypdf` fallback.
    4. **Result:** You can view the extracted text inside the **Document Viewer** tab on the claim details screen.

### 3. Google Workspace Integrations
Make sure your GCP Service Account is configured (you placed `service_account.json` in the `backend` folder).
*   **Google Drive:** Upload a document via the claim wizard. Verify it uploads successfully to your drive folder and retrieves a shared `google_drive_url`.
*   **Google Calendar:** Trigger Scenario C (High Value claim). The Escalation Agent will automatically insert a review event into your calendar with target attendee emails.
*   **Google Chat Webhook:** Trigger Scenario C. The agent will send an alert block directly into your designated Google Chat space.
