import httpx

from app.config import settings

BASE_URL = "https://financialmodelingprep.com/stable"


class FMPError(Exception):
    pass


async def get_json(path: str, params: dict | None = None):
    query = dict(params or {})
    query["apikey"] = settings.fmp_api_key

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(f"{BASE_URL}/{path}", params=query)

    if response.status_code == 429:
        raise FMPError("Quota fournisseur atteint (HTTP 429).")

    if response.status_code in (401, 403):
        raise FMPError("Accès refusé : vérifier la clé et le forfait.")

    if response.status_code == 500:
        raise FMPError("Code 500: Internal server error")

    response.raise_for_status()
    return response.json()


async def get_quote(
    symbol: str
    ):
    return await get_json("quote", {"symbol": symbol.upper()})

async def get_search(
    query: str,
    limit: int = 10,
    exchange: str | None = None
    ):
    params = {
        "query": query,
        "limit": limit,
    }

    if exchange:
        params["exchange"] = exchange

    return await get_json("search-symbol", params)
async def get_daily_history(
    symbol: str
    ):
    return await get_json(
        "historical-price-eod/full",
        {"symbol": symbol.upper()},
    )
