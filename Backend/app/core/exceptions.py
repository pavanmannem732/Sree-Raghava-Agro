from fastapi import Request
from fastapi.responses import JSONResponse


class AppError(Exception):
    """Domain/service-level exception with explicit HTTP status code and optional extra payload."""

    def __init__(self, message: str, status_code: int = 400, extra: dict | None = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.extra = extra or {}


async def app_error_handler(_: Request, exc: AppError) -> JSONResponse:
    content = {"detail": exc.message, **exc.extra}
    return JSONResponse(status_code=exc.status_code, content=content)


async def unhandled_error_handler(_: Request, exc: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error", "error": str(exc)},
    )
