from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from .providers import get_json, get_quote, get_daily_history

app = FastAPI(title="OpenTerminal", version="0.1.0")

app.mount("/static", StaticFiles(directory="app/static"), name="static")
templates = Jinja2Templates(directory="app/templates")


@app.get("/health")
def health():
    return {"status": "ok", "application": "OpenTerminal"}

@app.get("/list")
async def list():
    return await get_json("stock-list")

@app.get("/search-symbol", )
async def search(symbol: str):
    return await get_json(f"search-symbol/{symbol}")

@app.get("/quote")
async def quote(symbol: str):
    return await get_quote(symbol)