
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy.pool import NullPool

DATABASE_URL = (
    "postgresql+psycopg://postgres.bbxmyfeydvrvxxfpginm:"
    "Dhimaan@2020@aws-1-ap-northeast-1.pooler.supabase.com:6543/postgres"
    "?sslmode=require"
)

engine = create_engine(
    DATABASE_URL,
    poolclass=NullPool,
    connect_args={
        "prepare_threshold": None
    }
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
