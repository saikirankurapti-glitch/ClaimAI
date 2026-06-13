"""
AI Agents API Endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.core.security import get_current_user
from app.schemas.schemas import MessageResponse

router = APIRouter()


@router.get("/health")
async def agent_health():
    """Check AI agent system health"""
    from app.core.config import settings
    return {
        "status": "operational",
        "groq_model": settings.GROQ_MODEL_FAST,
        "groq_smart_model": settings.GROQ_MODEL_SMART,
        "qdrant_url": settings.QDRANT_URL,
        "embedding_model": settings.EMBEDDING_MODEL,
    }


@router.post("/run-workflow/{claim_id}", response_model=dict)
async def run_workflow(
    claim_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Manually trigger AI workflow for a claim"""
    from app.services.workflow_service import WorkflowService
    workflow_service = WorkflowService(db)
    background_tasks.add_task(workflow_service.run_workflow, claim_id)
    return {"message": "Workflow started", "claim_id": claim_id}


@router.get("/workflow-status/{thread_id}")
async def get_workflow_status(
    thread_id: str,
    current_user=Depends(get_current_user),
):
    """Get status of a running workflow by thread ID"""
    from app.langgraph.workflow import compiled_workflow
    config = {"configurable": {"thread_id": thread_id}}
    try:
        state = compiled_workflow.get_state(config)
        return {
            "thread_id": thread_id,
            "current_step": state.values.get("current_step", "unknown") if state.values else "unknown",
            "needs_human_review": state.values.get("needs_human_review", False) if state.values else False,
        }
    except Exception as e:
        return {"thread_id": thread_id, "status": "not_found", "error": str(e)}


@router.post("/resume/{thread_id}", response_model=MessageResponse)
async def resume_workflow(
    thread_id: str,
    decision: dict,
    background_tasks: BackgroundTasks,
    current_user=Depends(get_current_user),
):
    """Resume a paused workflow after human review"""
    from app.langgraph.workflow import resume_claim_workflow
    background_tasks.add_task(resume_claim_workflow, thread_id, decision)
    return MessageResponse(message="Workflow resumed")
