# AI-Powered Healthcare Claims Processing Platform

An automated claims processing platform utilizing a multi-agent AI system built on **LangGraph** (8 specialized agents), with a **React/Vite** frontend, **FastAPI** backend, and supporting databases (**PostgreSQL**, **Redis**, **Qdrant**).

---

## 🚀 How to Run the Application

The platform can be run either using **Docker Compose** (recommended for a full production-like setup) or **locally/manually** (for individual service development).

### Option 1: Using Docker Compose (Recommended)

This option spins up all containers, including PostgreSQL, Redis, Qdrant, FastAPI backend, Celery worker, React frontend, and Nginx.

#### 1. Setup Environment Variables
Copy the example environment file to `.env` in the root directory:
```bash
cp .env.example .env
```
Open `.env` and fill in the required keys:
*   `SECRET_KEY`: Generate a secure random string (e.g., `openssl rand -hex 32`).
*   `GROQ_API_KEY`: Required for the AI Agents to function.
*   *Optional Google Keys:* `GOOGLE_SERVICE_ACCOUNT_KEY_PATH`, `GOOGLE_DRIVE_ROOT_FOLDER_ID`, `GOOGLE_SPREADSHEET_ID` (if integrating with Google Drive/Sheets).

#### 2. Build and Start Services
Run the following command from the root folder:
```bash
docker-compose up --build -d
```

#### 3. Run Database Migrations & Initial Seed
Apply Alembic database migrations and seed default roles and users:
```bash
docker-compose exec backend alembic upgrade head
```

#### 4. Access the Application
*   **Frontend Web App:** [http://localhost](http://localhost) (Served via Nginx on port 80)
*   **FastAPI Interactive Documentation:** [http://localhost:8000/api/docs](http://localhost:8000/api/docs)
*   **Qdrant Dashboard:** [http://localhost:6333/dashboard](http://localhost:6333/dashboard)

---

### Option 2: Running Locally (For Development)

If you prefer to run services manually, ensure you have **PostgreSQL**, **Redis**, and **Qdrant** installed and running on your system.

#### 1. Run the Backend (FastAPI & Celery)
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # Windows:
   venv\Scripts\activate
   # macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Create `.env` inside `backend/` and configure database URLs pointing to your local instances.
5. Run migrations:
   ```bash
   alembic upgrade head
   ```
6. Run the FastAPI development server:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
7. In a separate terminal (with virtual environment active), start the Celery worker:
   ```bash
   celery -A app.tasks.celery_app worker --loglevel=info --concurrency=2
   ```

#### 2. Run the Frontend (React / Vite)
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install Node dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🔑 Default Seeded Credentials

After running database migrations and initialization, a default Super Admin account is created for testing:

*   **Email:** `admin@claims.ai`
*   **Password:** `Admin@123456`

---

## 🛠️ Outstanding Tasks & Pending Implementations

The following table details what parts of the application are currently using developmental mock behaviors, fallbacks, or in-memory state, and must be completed/configured for production readiness:

| Component | Current State | Required for Production | Priority |
| :--- | :--- | :--- | :--- |
| **Workflow State Persistence** | Uses `MemorySaver` checkpointer in `workflow.py`. Graph state is lost on backend restart. | Replace `MemorySaver` with a persistent PostgreSQL-backed checkpointer (`PostgresSaver`). | **High** |
| **Third-party LLM Access** | Requires `GROQ_API_KEY` to be passed in `.env`. | Add user/payer specific AI model configuration and configure proper API billing keys. | **High** |
| **Document OCR Engine** | Falls back to basic PDF text extraction using `pypdf` if `PaddleOCR` Python package is not present. | Install C++ dependencies for `PaddleOCR` and setup CUDA/GPU acceleration on the hosting server for rapid scanned file processing. | **Medium** |
| **Google Drive Integration** | Uses placeholder path `/path/to/service-account.json`. | Deploy a real GCP Service Account key file to the designated path and set a valid root folder ID in `.env`. | **Medium** |
| **Google Sheets & Calendar** | Logging and reminder creation are skipped if `GOOGLE_SPREADSHEET_ID` is empty. | Create a master logging sheet and link the service account to the organization's Google Calendar. | **Medium** |
| **Payer Live API Integration** | Status tracking agent queries a placeholder mock URL (`https://api.clearinghouse.com`). | Integrate with real clearinghouses (e.g. Change Healthcare, Availity) using authentic EDI 277CA transactions. | **High** |
| **Email Server (SMTP)** | Email logging prints to console/logger if credentials aren't present. | Configure production SMTP credentials (`aiosmtplib`) in `.env` to send out email alerts. | **Low** |
| **Payer Rules Vector DB** | Qdrant collections are initialized empty. | Process and ingest official insurance policy PDFs, coding rules, and payer limitations into the `payer_rules` vector collection. | **High** |
| **SSL/TLS & Domain Hosting** | Docker Compose routes HTTP traffic on port 80. | Secure endpoints with HTTPS using Let's Encrypt/Certbot and customize Nginx reverse proxy mappings. | **High** |
