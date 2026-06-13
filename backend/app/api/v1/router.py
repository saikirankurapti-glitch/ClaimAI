"""
API V1 Router — Aggregates all endpoint routers
"""
from fastapi import APIRouter

from app.api.v1.endpoints import auth, claims, analytics, knowledge, users, hospitals, insurance, documents, patients, agents, reviews, notifications, audit

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])
api_router.include_router(claims.router, prefix="/claims", tags=["Claims"])
api_router.include_router(documents.router, prefix="/documents", tags=["Documents"])
api_router.include_router(hospitals.router, prefix="/hospitals", tags=["Hospitals"])
api_router.include_router(insurance.router, prefix="/insurance-companies", tags=["Insurance"])
api_router.include_router(patients.router, prefix="/patients", tags=["Patients"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
api_router.include_router(knowledge.router, prefix="/knowledge", tags=["Knowledge Base"])
api_router.include_router(agents.router, prefix="/agents", tags=["AI Agents"])
api_router.include_router(reviews.router, prefix="/reviews", tags=["Reviews"])
api_router.include_router(notifications.router, prefix="/notifications", tags=["Notifications"])
api_router.include_router(audit.router, prefix="/audit-logs", tags=["Audit Logs"])
