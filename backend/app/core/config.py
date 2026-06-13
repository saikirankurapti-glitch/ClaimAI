"""
Core Configuration using Pydantic Settings
"""
from pydantic_settings import BaseSettings
from typing import List, Optional


class Settings(BaseSettings):
    # App
    PROJECT_NAME: str = "Healthcare Claims AI Platform"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    SECRET_KEY: str = "your-super-secret-jwt-key-change-in-production"
    DEBUG: bool = True

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/claims_db"
    DB_POOL_SIZE: int = 20
    DB_MAX_OVERFLOW: int = 10
    DB_ECHO: bool = False

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    CELERY_BROKER_URL: str = "redis://localhost:6379/1"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/2"

    # JWT
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    JWT_ALGORITHM: str = "HS256"

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://localhost:80",
    ]

    # Groq AI
    GROQ_API_KEY: str = ""
    GROQ_MODEL_FAST: str = "llama-3.1-8b-instant"
    GROQ_MODEL_SMART: str = "llama-3.3-70b-versatile"

    # Qdrant
    QDRANT_URL: str = "http://localhost:6333"
    QDRANT_API_KEY: Optional[str] = None
    QDRANT_COLLECTION_KNOWLEDGE: str = "knowledge_base"
    QDRANT_COLLECTION_PAYER_RULES: str = "payer_rules"

    # Embeddings
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"
    EMBEDDING_DIMENSION: int = 384

    # Google Workspace
    GOOGLE_SERVICE_ACCOUNT_KEY_PATH: str = "/path/to/service-account.json"
    GOOGLE_DRIVE_ROOT_FOLDER_ID: str = ""
    GOOGLE_SPREADSHEET_ID: str = ""

    # File Storage
    UPLOAD_DIR: str = "/tmp/claims_docs"
    MAX_FILE_SIZE_MB: int = 50

    # Business Rules
    ESCALATION_THRESHOLD_DAYS: int = 7
    HIGH_VALUE_CLAIM_THRESHOLD: float = 10000.0
    CLAIM_STATUS_POLLING_HOURS: int = 4

    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"


settings = Settings()
