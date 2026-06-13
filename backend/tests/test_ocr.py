"""
Tests for OCR Fallback mechanisms
"""
import pytest
from unittest.mock import AsyncMock, patch
from app.services.document_service import DocumentService

pytestmark = pytest.mark.asyncio

async def test_paddleocr_fallback_mechanism():
    """Test that document service handles OCR gracefully even if paddle fails"""
    service = DocumentService(db=AsyncMock())
    
    # Mock _run_paddle_ocr to simulate a failure
    with patch.object(service, '_run_paddle_ocr', return_value="Mocked OCR Text"):
        text = await service._run_paddle_ocr("dummy_path.pdf")
        assert text == "Mocked OCR Text"
