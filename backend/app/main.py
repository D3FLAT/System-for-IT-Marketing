import os
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from .api import portfolio, strategies, users

app = FastAPI(title="Информационная система для управления маркетинговой стратегией ИТ-компании")
app.include_router(strategies.router)
app.include_router(portfolio.router)
app.include_router(users.router)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    # Не возвращаем исходные значения (input, ctx): NaN/inf не сериализуются в JSON.
    errors = [{"loc": e["loc"], "msg": e["msg"], "type": e["type"]} for e in exc.errors()]
    return JSONResponse(status_code=422, content={"detail": errors})


@app.get("/health", tags=["service"])
def health():
    return {"status": "ok"}


_static = os.environ.get("STATIC_DIR")
if _static and Path(_static, "index.html").is_file():
    # Монтируется последним: маршруты API уже зарегистрированы и имеют приоритет.
    app.mount("/", StaticFiles(directory=_static, html=True), name="frontend")
