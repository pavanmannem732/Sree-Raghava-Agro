from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import close_db_engine, init_db_engine
from app.core.exceptions import AppError, app_error_handler, unhandled_error_handler
from app.routes import admin, auth, farmers, ledger, reports


@asynccontextmanager
async def lifespan(_: FastAPI):
    if settings.DATABASE_URL:
        init_db_engine()
    yield
    close_db_engine()


app = FastAPI(
    title="Sri Raghava Biotech — Farmer Credit Management API",
    version="1.0.0",
    description="Phase 1 MVP API for Dealers (Android & Web) and Company Administrators (Web)",
    lifespan=lifespan,
)

# Middleware & CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Exception Handlers
app.add_exception_handler(AppError, app_error_handler)
app.add_exception_handler(Exception, unhandled_error_handler)

# Routers
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(farmers.router)
app.include_router(ledger.router)
app.include_router(reports.router)


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": "sri-raghava-credit-api"}
