# Deployment Guide

This guide explains how to deploy the AI-Powered Healthcare Claims Processing Platform to production.

## Architecture Overview
- **Frontend**: React/Vite (Nginx)
- **Backend**: FastAPI (Uvicorn + Gunicorn)
- **Database**: PostgreSQL
- **Vector DB**: Qdrant
- **Cache/Broker**: Redis
- **Workers**: Celery

## Prerequisites
- Docker & Docker Compose
- Groq API Key
- Google Workspace Service Account JSON
- (Optional) Domain name with SSL certificates

## Step 1: Environment Configuration
Create a `.env` file in the root directory:

```env
PROJECT_NAME="Healthcare Claims AI Platform"
ENVIRONMENT=production
SECRET_KEY="<generate-a-secure-random-string>"

# Database
DATABASE_URL=postgresql+asyncpg://postgres:secure_password@db:5432/claims_db
POSTGRES_USER=postgres
POSTGRES_PASSWORD=secure_password
POSTGRES_DB=claims_db

# Redis
REDIS_URL=redis://redis:6379/0
CELERY_BROKER_URL=redis://redis:6379/1
CELERY_RESULT_BACKEND=redis://redis:6379/2

# Qdrant
QDRANT_URL=http://qdrant:6333

# AI & Third Party
GROQ_API_KEY=gsk_your_key_here
GOOGLE_SERVICE_ACCOUNT_KEY_PATH=/app/credentials/service-account.json
GOOGLE_DRIVE_ROOT_FOLDER_ID=your_folder_id
```

## Step 2: Build and Deploy

```bash
# Build the images
docker-compose build

# Start the services in detached mode
docker-compose up -d
```

## Step 3: Run Migrations and Initial Setup
The application requires the database schema to be created and initial roles/users to be seeded.

```bash
docker-compose exec api alembic upgrade head
```

## Step 4: Verification
- Frontend accessible at `http://your-ip:80`
- API docs available at `http://your-ip:8000/api/docs`

## Scaling Strategies
- **Celery Workers**: If OCR processing becomes a bottleneck, you can scale the celery workers independently by deploying the `worker` service on multiple nodes.
- **Database Connection Pooling**: Ensure `DB_POOL_SIZE` and `DB_MAX_OVERFLOW` in your settings are configured appropriately for high load.
- **Vector DB**: Qdrant can be scaled horizontally for massive knowledge bases (payer rules across thousands of insurance providers).
