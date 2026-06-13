# System Architecture — AI Healthcare Claims Processing Platform

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND LAYER                            │
│   React + TypeScript + Vite + TailwindCSS + Shadcn UI           │
│   React Router | TanStack Query | Zustand | Recharts            │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTPS / REST + WebSocket
┌────────────────────────────▼────────────────────────────────────┐
│                         API GATEWAY                              │
│                  FastAPI (Python 3.11+)                          │
│         JWT Auth | RBAC | Rate Limiting | CORS                  │
└──────┬────────────┬───────────┬──────────┬───────────┬──────────┘
       │            │           │           │           │
  ┌────▼───┐  ┌────▼───┐  ┌───▼────┐  ┌──▼─────┐ ┌──▼──────┐
  │  Auth  │  │Claims  │  │Hospital│  │Insurance│ │Analytics│
  │Service │  │Service │  │Service │  │Service  │ │Service  │
  └────┬───┘  └────┬───┘  └───┬────┘  └──┬─────┘ └──┬──────┘
       │            │           │           │           │
┌──────▼────────────▼───────────▼───────────▼───────────▼────────┐
│                      SERVICE LAYER                               │
│                   Business Logic / ORM                           │
└──────┬─────────────────────┬──────────────────────┬─────────────┘
       │                     │                        │
  ┌────▼────┐          ┌─────▼──────┐          ┌─────▼──────┐
  │PostgreSQL│          │   Redis    │          │   Qdrant   │
  │  (RDBMS) │          │  (Cache)   │          │ (Vector DB)│
  └─────────┘          └────────────┘          └────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                        AI / AGENT LAYER                          │
│                    LangGraph Workflow Engine                      │
├──────────┬──────────┬──────────┬──────────┬──────────┬──────────┤
│Validation│  Payer   │ Coding   │  Human   │Submission│ Status  │
│  Agent   │  Rules   │Compliance│  Review  │  Agent   │Tracking │
│          │  Agent   │  Agent   │  Node    │          │  Agent  │
├──────────┴──────────┴──────────┴──────────┴──────────┴──────────┤
│  Escalation Agent           |     Analytics Agent                │
└──────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                      EXTERNAL INTEGRATIONS                       │
├──────────┬──────────┬──────────┬──────────┬──────────┬──────────┤
│  Groq    │ Ollama   │  Google  │  Gmail   │  Google  │ PaddleOCR│
│   API    │  (Local) │  Drive   │   API    │ Calendar │          │
└──────────┴──────────┴──────────┴──────────┴──────────┴──────────┘
```

## Component Breakdown

### Frontend (Port 5173)
- **Framework**: React 18 + TypeScript + Vite
- **UI**: TailwindCSS + Shadcn UI (Radix Primitives)
- **Routing**: React Router v6
- **State**: Zustand (global) + TanStack Query (server state)
- **Charts**: Recharts
- **Forms**: React Hook Form + Zod validation

### Backend (Port 8000)
- **Framework**: FastAPI (async)
- **ORM**: SQLAlchemy 2.0 (async)
- **Migrations**: Alembic
- **Validation**: Pydantic v2
- **Auth**: JWT (python-jose) + bcrypt
- **Background Tasks**: Celery + Redis
- **Docs**: OpenAPI / Swagger UI

### AI Layer
- **Workflow Engine**: LangGraph 0.2+
- **Framework**: LangChain 0.3+
- **LLMs**: Groq (cloud) + Ollama (local fallback)
- **Embeddings**: sentence-transformers / Groq embeddings
- **Vector DB**: Qdrant
- **OCR**: PaddleOCR

### Infrastructure
- **Primary DB**: PostgreSQL 16
- **Cache**: Redis 7
- **Vector DB**: Qdrant
- **Containerization**: Docker + Docker Compose
- **Storage**: Google Drive API

## Communication Patterns

### Synchronous
- REST API calls between frontend ↔ backend
- SQLAlchemy ORM queries to PostgreSQL

### Asynchronous
- Celery tasks for long-running agent workflows
- WebSocket for real-time status updates
- Redis pub/sub for notifications

### Event-Driven
- LangGraph state machine transitions
- Webhook callbacks for external status updates

## Security Architecture
- TLS 1.3 in production
- JWT with refresh token rotation
- Role-based permission guards
- Row-level security in PostgreSQL
- API rate limiting (slowapi)
- Input sanitization (pydantic)
- Audit logging on all mutations

## Deployment Architecture
```
Internet → Nginx (reverse proxy) → FastAPI (uvicorn workers)
                                 → React (static files)
                                 → Celery workers
PostgreSQL ← → Redis ← → Qdrant
```
