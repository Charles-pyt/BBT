from fastapi import FastAPI, Query, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from .providers import get_quote, get_search, get_daily_history

app = FastAPI(title="OpenTerminal", version="0.1.0")

app.mount("/static", StaticFiles(directory="app/static"), name="static")
templates = Jinja2Templates(directory="app/templates")


@app.get("/")
def empty():
    raise HTTPException(
        status_code = 404,
        detail = "Please provide a valid endpoint"
    )

@app.get("/dashboard")
async def dashboard(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="terminal.html",
        context={}
    )

@app.get("/health")
def health():
    return {
        "status": "ok",
        "application": "OpenTerminal"}


@app.get("/quote")
async def quote(
    symbol: str
    ):
    return await get_quote(symbol)


@app.get("/search")
async def search(
    query: str,
    limit: int = Query(default=10, ge=1, le=50),
    exchange: str | None = None,
    ):
    return await get_search(query, limit, exchange)


@app.get("/history")
async def history(
    symbol: str
    ):
    return await get_daily_history(symbol)