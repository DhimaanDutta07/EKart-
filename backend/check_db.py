from sqlalchemy import create_engine, inspect, text
from src.database.database import DATABASE_URL

engine = create_engine(DATABASE_URL)

with engine.connect() as conn:
    print("Revision:", conn.execute(text("SELECT version_num FROM alembic_version")).scalar())

print("Tables:", inspect(engine).get_table_names())
