"""
Documents API — Upload, OCR, Google Drive
"""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional
import uuid

from app.db.session import get_db
from app.core.security import get_current_user
from app.models.models import ClaimDocument
from app.schemas.schemas import ClaimDocumentResponse, MessageResponse

router = APIRouter()


@router.post("/upload/{claim_id}", response_model=ClaimDocumentResponse, status_code=201)
async def upload_document(
    claim_id: str,
    file: UploadFile = File(...),
    document_type: str = Form("other"),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Upload a document for a claim"""
    from app.services.document_service import DocumentService

    doc_service = DocumentService(db)

    # Validate file size
    content = await file.read()
    if len(content) > 50 * 1024 * 1024:  # 50MB
        raise HTTPException(status_code=413, detail="File too large (max 50MB)")

    doc = await doc_service.upload(
        claim_id=claim_id,
        file_content=content,
        file_name=file.filename,
        mime_type=file.content_type,
        document_type=document_type,
        uploaded_by=current_user.id,
    )

    # Schedule OCR in background
    background_tasks.add_task(doc_service.process_document, doc.id, content)

    return ClaimDocumentResponse.model_validate(doc)


@router.post("/{doc_id}/ocr", response_model=MessageResponse)
async def trigger_ocr(
    doc_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Manually trigger OCR processing"""
    from app.services.document_service import DocumentService
    doc_service = DocumentService(db)
    
    result = await db.execute(select(ClaimDocument).where(ClaimDocument.id == doc_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    async def run_ocr_background():
        if not doc.google_drive_file_id:
            return
        from app.services.google_service import GoogleDriveService
        drive_service = GoogleDriveService()
        content = await drive_service.download_file_stream(doc.google_drive_file_id)
        if content:
            # We need a new session for the background task
            from app.db.session import AsyncSessionLocal
            async with AsyncSessionLocal() as bg_db:
                bg_doc_service = DocumentService(bg_db)
                await bg_doc_service.run_ocr(doc_id, content)
                
    background_tasks.add_task(run_ocr_background)
    return MessageResponse(message="OCR processing started")


@router.get("/{doc_id}", response_model=ClaimDocumentResponse)
async def get_document(
    doc_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    result = await db.execute(select(ClaimDocument).where(ClaimDocument.id == doc_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return ClaimDocumentResponse.model_validate(doc)
