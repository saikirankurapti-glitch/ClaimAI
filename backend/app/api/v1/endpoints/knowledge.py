"""
Knowledge Base Endpoints — RAG Document Management
"""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional, List
import uuid
from datetime import datetime

from app.db.session import get_db
from app.core.security import get_current_user, require_roles
from app.services.knowledge_service import KnowledgeService
from app.schemas.schemas import (
    KnowledgeDocCreate, KnowledgeDocResponse, KnowledgeSearchResult,
    PaginatedResponse, PaginationMeta, MessageResponse
)

router = APIRouter()


@router.get("", response_model=PaginatedResponse)
async def list_documents(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    document_type: Optional[str] = None,
    insurance_company_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """List all knowledge base documents"""
    knowledge_service = KnowledgeService(db)
    skip = (page - 1) * per_page

    docs, total = await knowledge_service.get_all(
        skip=skip,
        limit=per_page,
        document_type=document_type,
        insurance_company_id=insurance_company_id,
    )

    return PaginatedResponse(
        items=[KnowledgeDocResponse.model_validate(d) for d in docs],
        meta=PaginationMeta(
            total=total, page=page, per_page=per_page,
            total_pages=(total + per_page - 1) // per_page,
        ),
    )


@router.post("/upload", response_model=KnowledgeDocResponse, status_code=201)
async def upload_document(
    file: UploadFile = File(...),
    title: str = Form(...),
    document_type: str = Form(...),
    insurance_company_id: Optional[str] = Form(None),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles("super_admin", "hospital_admin", "claims_reviewer")),
):
    """Upload a document to the knowledge base"""
    knowledge_service = KnowledgeService(db)

    # Validate file type
    if not file.filename.endswith((".pdf", ".txt", ".docx")):
        raise HTTPException(status_code=400, detail="Supported formats: PDF, TXT, DOCX")

    content = await file.read()
    doc = await knowledge_service.create_document(
        title=title,
        document_type=document_type,
        insurance_company_id=insurance_company_id,
        file_content=content,
        file_name=file.filename,
        uploaded_by=current_user.id,
    )

    return KnowledgeDocResponse.model_validate(doc)


@router.post("/{doc_id}/index", response_model=MessageResponse)
async def index_document(
    doc_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles("super_admin", "hospital_admin", "claims_reviewer")),
):
    """Index a document into Qdrant for RAG retrieval"""
    knowledge_service = KnowledgeService(db)

    success = await knowledge_service.index_document(doc_id)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found or indexing failed")

    return MessageResponse(message="Document indexed successfully into vector store")


@router.get("/search")
async def search_knowledge(
    q: str = Query(..., min_length=3),
    document_type: Optional[str] = None,
    insurance_company_id: Optional[str] = None,
    limit: int = Query(5, ge=1, le=20),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Semantic search in knowledge base"""
    knowledge_service = KnowledgeService(db)

    results = await knowledge_service.search(
        query=q,
        document_type=document_type,
        insurance_company_id=insurance_company_id,
        limit=limit,
    )

    return {"query": q, "results": results}


@router.delete("/{doc_id}", response_model=MessageResponse)
async def delete_document(
    doc_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles("super_admin")),
):
    """Delete a knowledge document"""
    knowledge_service = KnowledgeService(db)
    success = await knowledge_service.delete(doc_id)

    if not success:
        raise HTTPException(status_code=404, detail="Document not found")

    return MessageResponse(message="Document deleted successfully")
