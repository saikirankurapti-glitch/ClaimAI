"""
Knowledge Base Service — RAG Document Pipeline
"""
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional, List, Dict, Any, Tuple
from datetime import datetime
import uuid
import logging
import io

from app.models.models import KnowledgeDocument, VectorIndexMetadata
from app.core.config import settings

logger = logging.getLogger(__name__)


class KnowledgeService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_all(
        self,
        skip: int = 0,
        limit: int = 50,
        document_type: Optional[str] = None,
        insurance_company_id: Optional[str] = None,
    ) -> Tuple[List[KnowledgeDocument], int]:
        query = select(KnowledgeDocument)
        if document_type:
            query = query.where(KnowledgeDocument.document_type == document_type)
        if insurance_company_id:
            query = query.where(KnowledgeDocument.insurance_company_id == insurance_company_id)

        total = (await self.db.execute(select(func.count()).select_from(query.subquery()))).scalar()
        result = await self.db.execute(query.offset(skip).limit(limit))
        return result.scalars().all(), total

    async def create_document(
        self,
        title: str,
        document_type: str,
        insurance_company_id: Optional[str],
        file_content: bytes,
        file_name: str,
        uploaded_by: str,
    ) -> KnowledgeDocument:
        # Extract text from PDF/DOCX
        extracted_text = await self._extract_text(file_content, file_name)

        doc = KnowledgeDocument(
            id=str(uuid.uuid4()),
            title=title,
            document_type=document_type,
            insurance_company_id=insurance_company_id,
            file_name=file_name,
            content_text=extracted_text,
            uploaded_by=uploaded_by,
        )
        self.db.add(doc)
        await self.db.flush()
        return doc

    async def _extract_text(self, content: bytes, file_name: str) -> str:
        """Extract text from PDF, DOCX, or TXT"""
        try:
            if file_name.endswith(".pdf"):
                from pypdf import PdfReader
                reader = PdfReader(io.BytesIO(content))
                return "\n".join(page.extract_text() or "" for page in reader.pages)
            elif file_name.endswith(".docx"):
                from docx import Document
                doc = Document(io.BytesIO(content))
                return "\n".join(para.text for para in doc.paragraphs)
            elif file_name.endswith(".txt"):
                return content.decode("utf-8", errors="ignore")
            else:
                return ""
        except Exception as e:
            logger.error(f"Text extraction failed: {e}")
            return ""

    async def index_document(self, doc_id: str) -> bool:
        """Chunk document text and store embeddings in Qdrant"""
        result = await self.db.execute(
            select(KnowledgeDocument).where(KnowledgeDocument.id == doc_id)
        )
        doc = result.scalar_one_or_none()
        if not doc or not doc.content_text:
            return False

        try:
            from langchain.text_splitter import RecursiveCharacterTextSplitter
            from sentence_transformers import SentenceTransformer
            from qdrant_client import QdrantClient
            from qdrant_client.models import PointStruct, VectorParams, Distance

            # Initialize
            splitter = RecursiveCharacterTextSplitter(
                chunk_size=512,
                chunk_overlap=64,
                separators=["\n\n", "\n", ".", " "],
            )
            chunks = splitter.split_text(doc.content_text)

            encoder = SentenceTransformer(settings.EMBEDDING_MODEL)
            client = QdrantClient(url=settings.QDRANT_URL, api_key=settings.QDRANT_API_KEY)

            # Ensure collection exists
            collection_name = settings.QDRANT_COLLECTION_KNOWLEDGE
            try:
                client.get_collection(collection_name)
            except Exception:
                client.create_collection(
                    collection_name=collection_name,
                    vectors_config=VectorParams(
                        size=settings.EMBEDDING_DIMENSION,
                        distance=Distance.COSINE,
                    ),
                )

            # Also ensure payer_rules collection
            try:
                client.get_collection(settings.QDRANT_COLLECTION_PAYER_RULES)
            except Exception:
                client.create_collection(
                    collection_name=settings.QDRANT_COLLECTION_PAYER_RULES,
                    vectors_config=VectorParams(
                        size=settings.EMBEDDING_DIMENSION,
                        distance=Distance.COSINE,
                    ),
                )

            # Embed and store chunks
            points = []
            for i, chunk in enumerate(chunks):
                embedding = encoder.encode(chunk).tolist()
                point_id = str(uuid.uuid4())

                points.append(PointStruct(
                    id=point_id,
                    vector=embedding,
                    payload={
                        "text": chunk,
                        "document_id": doc_id,
                        "document_type": doc.document_type,
                        "title": doc.title,
                        "insurance_company_id": doc.insurance_company_id,
                        "chunk_index": i,
                    },
                ))

                # Store metadata in DB
                meta = VectorIndexMetadata(
                    id=str(uuid.uuid4()),
                    document_id=doc_id,
                    chunk_index=i,
                    chunk_text=chunk[:500],
                    qdrant_point_id=point_id,
                    embedding_model=settings.EMBEDDING_MODEL,
                    token_count=len(chunk.split()),
                )
                self.db.add(meta)

            # Upload to correct collection
            target_collection = (
                settings.QDRANT_COLLECTION_PAYER_RULES
                if doc.document_type == "payer_rules"
                else collection_name
            )
            client.upsert(collection_name=target_collection, points=points)

            # Update document
            doc.chunk_count = len(chunks)
            doc.is_indexed = True
            doc.indexed_at = datetime.utcnow()
            await self.db.flush()

            logger.info(f"Indexed {len(chunks)} chunks for document {doc_id}")
            return True

        except Exception as e:
            logger.error(f"Indexing failed for {doc_id}: {e}")
            return False

    async def search(
        self,
        query: str,
        document_type: Optional[str] = None,
        insurance_company_id: Optional[str] = None,
        limit: int = 5,
    ) -> List[Dict]:
        """Semantic search in Qdrant"""
        try:
            from sentence_transformers import SentenceTransformer
            from qdrant_client import QdrantClient

            encoder = SentenceTransformer(settings.EMBEDDING_MODEL)
            client = QdrantClient(url=settings.QDRANT_URL, api_key=settings.QDRANT_API_KEY)

            query_vector = encoder.encode(query).tolist()

            # Build filter
            filter_conditions = {}
            if document_type:
                filter_conditions["document_type"] = document_type
            if insurance_company_id:
                filter_conditions["insurance_company_id"] = insurance_company_id

            from qdrant_client.models import Filter, FieldCondition, MatchValue
            qdrant_filter = None
            if filter_conditions:
                conditions = [
                    FieldCondition(key=k, match=MatchValue(value=v))
                    for k, v in filter_conditions.items()
                ]
                qdrant_filter = Filter(must=conditions)

            results = client.search(
                collection_name=settings.QDRANT_COLLECTION_KNOWLEDGE,
                query_vector=query_vector,
                query_filter=qdrant_filter,
                limit=limit,
                score_threshold=0.3,
            )

            return [
                {
                    "document_id": hit.payload.get("document_id"),
                    "title": hit.payload.get("title"),
                    "document_type": hit.payload.get("document_type"),
                    "chunk_text": hit.payload.get("text"),
                    "score": hit.score,
                    "chunk_index": hit.payload.get("chunk_index"),
                }
                for hit in results
            ]

        except Exception as e:
            logger.error(f"Search failed: {e}")
            return []

    async def delete(self, doc_id: str) -> bool:
        result = await self.db.execute(
            select(KnowledgeDocument).where(KnowledgeDocument.id == doc_id)
        )
        doc = result.scalar_one_or_none()
        if not doc:
            return False
        await self.db.delete(doc)
        await self.db.flush()
        return True
