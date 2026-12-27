# OpenTerminal — construire soi-même un terminal de données financières

**Guide de réalisation · version 1.0 · 23 décembre 2026**

> Objectif : construire une application personnelle inspirée des usages d'un terminal financier professionnel, avec de vraies données de marché et économiques, en écrivant soi-même le code. Ce projet n'est ni un clone officiel de Bloomberg, ni une plateforme de trading, ni un produit de conseil financier.

---

## 0. Le projet en une page

### Ce que tu vas construire

Un terminal web sombre, dense et pilotable au clavier, qui permet de :

- rechercher une entreprise par son ticker ;
- afficher son dernier cours disponible, sa variation et le volume ;
- consulter un historique OHLCV (Open, High, Low, Close, Volume) sous forme de graphique ;
- comparer plusieurs entreprises ;
- construire une watchlist persistante ;
- consulter des données fondamentales issues des publications réglementaires ;
- suivre quelques indicateurs macroéconomiques ;
- afficher la provenance, l'heure de récupération et le retard éventuel de chaque donnée.

Le but n'est pas de reproduire chaque fonction de Bloomberg. Il est de comprendre et de réaliser les briques fondamentales d'un terminal : données, normalisation, stockage, recherche, commandes, visualisation et fiabilité.

### Le résultat CV visé

**OpenTerminal — Financial Market & Macro Data Terminal**

> Designed and built a keyboard-driven financial data terminal aggregating real market, company filing and macroeconomic data. Implemented provider integrations, normalized time-series storage, interactive charts, watchlists and transparent data provenance.

N'écris cette description sur ton CV qu'une fois les fonctionnalités réellement terminées. Ajoute des chiffres mesurés : nombre de symboles suivis, années d'historique, temps moyen de réponse, tests réussis, disponibilité du déploiement.

### Règle de travail

Tu écris et comprends le code. L'IA peut éventuellement servir de documentation ou de relecteur si tu le souhaites, mais elle ne doit pas produire le projet à ta place. Pour chaque étape :

1. lis la documentation officielle ;
2. écris une petite partie ;
3. lance-la ;
4. vérifie le résultat ;
5. explique avec tes mots ce que tu viens de faire ;
6. commit uniquement quand cela fonctionne.

---

## 1. Comprendre les données avant de coder

### 1.1 Les catégories de données

| Catégorie | Exemple | Fréquence | Utilisation dans OpenTerminal |
|---|---|---|---|
| Cotations | dernier cours, ouverture, plus haut/bas, volume | intraday ou fin de journée | bandeau de marché et fiche instrument |
| Historique OHLCV | prix d'ouverture, plus haut, plus bas, clôture, volume | minute, heure, jour | graphiques et comparaison |
| Fondamentaux | chiffre d'affaires, résultat net, actifs, dette | trimestrielle / annuelle | fiche entreprise |
| Publications | 10-K, 10-Q, 8-K, rapports | à chaque dépôt | documents et traçabilité |
| Macroéconomie | inflation, chômage, taux, PIB | mensuelle / trimestrielle / quotidienne | panneau macro |
| Devises | EUR/USD, USD/JPY | variable | panneau FX |
| Actualités | titre, source, date, lien | variable | extension ultérieure |

**Important :** une donnée réelle n'est pas forcément une donnée temps réel. Les données de marché américaines sont soumises à des licences et règles de diffusion des places boursières. Une API gratuite peut fournir des cours de clôture ou des données retardées, mais pas nécessairement un flux live réutilisable dans une application publique. L'interface doit toujours afficher la nature et l'horodatage de la donnée.

### 1.2 Vocabulaire indispensable

- **Ticker / symbol** : code d'identification coté, par exemple `AAPL`.
- **OHLCV** : Open, High, Low, Close, Volume.
- **EOD** : End Of Day, donnée de fin de séance.
- **Intraday** : donnée à l'intérieur d'une séance.
- **Delayed data** : cotation retardée d'une durée annoncée par le fournisseur.
- **Adjusted close** : clôture ajustée de certains événements comme les divisions d'actions et dividendes, selon la méthodologie du fournisseur.
- **Fundamentals** : données comptables et financières de l'entreprise.
- **Point-in-time** : donnée telle qu'elle était effectivement connue à une date donnée. Très important pour éviter d'utiliser aujourd'hui une information qui n'était pas disponible à l'époque.
- **Rate limit** : nombre maximal de requêtes autorisées sur une période.
- **Data provenance** : source, endpoint, date de récupération, période couverte et éventuelles transformations.

Ne mélange jamais le cours de clôture brut, le cours ajusté et un cours intraday dans la même série sans l'indiquer.

---

## 2. Choisir les sources de données

Il vaut mieux combiner quelques sources officielles et bien documentées plutôt que dépendre d'un unique fournisseur opaque.

### 2.1 Comparatif pratique

| Source | Données utiles | Accès / limites à retenir | Rôle conseillé |
|---|---|---|---|
| [Financial Modeling Prep (FMP)](https://site.financialmodelingprep.com/developer/docs) | prix EOD, historique, profils, états financiers, actualités selon formule | formule Basic gratuite annoncée à 250 appels/jour ; la formule gratuite est présentée comme EOD et données de référence. Les droits d'affichage et de redistribution sont distincts | source initiale pour les prix historiques et profils |
| [Alpha Vantage](https://www.alphavantage.co/documentation/) | séries temporelles, fondamentaux, indicateurs, FX, crypto, macro et actualités selon endpoint | support annonce 25 requêtes/jour pour le service gratuit standard ; les cotations US temps réel et retardées sont des fonctions premium | alternative et comparaison de données |
| [SEC EDGAR APIs](https://www.sec.gov/search-filings/edgar-application-programming-interfaces) | dépôts réglementaires et données XBRL extraites des rapports | API JSON publique sans clé ; respecter les règles d'accès automatisé et le User-Agent ; pas de CORS sur `data.sec.gov` | source primaire pour les fondamentaux US |
| [FRED API](https://fred.stlouisfed.org/docs/api/fred/) | taux, inflation, emploi, activité économique | clé API requise ; version 2 disponible pour récupérer des observations en masse | panneau macro US |
| [ECB Data Portal API](https://data.ecb.europa.eu/help/api/overview) | taux de change, statistiques monétaires et économiques européennes | API REST SDMX 2.1 ; il faut comprendre les dimensions et codes de séries | panneau macro européen |

Les offres, quotas, endpoints et conditions peuvent changer. Reconsulte les pages officielles avant de figer ton architecture.

### 2.2 Pourquoi commencer par FMP + SEC + FRED

Pour une première version :

- **FMP** fournit une interface API relativement simple pour les cours historiques EOD et les profils.
- **SEC EDGAR** fournit des documents réglementaires et des données financières provenant des dépôts des entreprises.
- **FRED** apporte une vraie dimension macroéconomique.
- **ECB** peut être ajouté ensuite pour l'Europe.

Cette combinaison permet de créer un produit crédible sans prétendre avoir un flux de marché professionnel en temps réel.

### 2.3 Attention aux conditions de licence

Avant de déployer publiquement une application qui affiche des données :

1. lis les conditions du fournisseur ;
2. distingue usage personnel, démonstration publique et redistribution ;
3. vérifie si l'affichage sur un site public est permis ;
4. ne republie pas un flux ou un dataset si la licence ne l'autorise pas ;
5. affiche le nom du fournisseur et les mentions requises ;
6. n'essaie pas de contourner les limites d'une formule gratuite.

FMP indique explicitement que l'affichage et la redistribution de données peuvent nécessiter un accord de licence spécifique. Alpha Vantage rappelle que les données US temps réel et retardées sont réglementées. Pour le portfolio, privilégie un mode démonstration personnel, les données historiques autorisées et les données publiques réglementaires/macro. Si tu rends le site accessible au public, vérifie les droits de diffusion avant publication.

### 2.4 Les endpoints à tester manuellement

Commence par tester les endpoints dans un navigateur ou avec un client HTTP, sans écrire toute l'application.

Exemples FMP (la clé est un secret, remplace le placeholder localement) :

```text
GET https://financialmodelingprep.com/stable/search-symbol?query=Apple&apikey=YOUR_API_KEY

GET https://financialmodelingprep.com/stable/quote?symbol=AAPL&apikey=YOUR_API_KEY

GET https://financialmodelingprep.com/stable/historical-price-eod/full?symbol=AAPL&apikey=YOUR_API_KEY

GET https://financialmodelingprep.com/stable/profile?symbol=AAPL&apikey=YOUR_API_KEY
```

Les endpoints accessibles dépendent du plan et du compte. Un endpoint documenté n'est pas forcément inclus dans le forfait gratuit.

SEC EDGAR :

```text
GET https://data.sec.gov/submissions/CIK0000320193.json
GET https://data.sec.gov/api/xbrl/companyfacts/CIK0000320193.json
```

`0000320193` est le CIK d'Apple. Le SEC demande un User-Agent identifiable et applique une politique d'accès automatisé. N'envoie pas des rafales de requêtes.

FRED :

```text
GET https://api.stlouisfed.org/fred/series/observations
    ?series_id=CPIAUCSL
    &api_key=YOUR_FRED_API_KEY
    &file_type=json
```

Exemple de séries à explorer dans FRED : `CPIAUCSL` (indice des prix à la consommation), `UNRATE` (chômage), `FEDFUNDS` (taux des fonds fédéraux). Vérifie les unités, la fréquence et les dates de publication de chaque série.

ECB : l'API est basée sur SDMX. Ne devine pas les codes d'une série : explore d'abord les dataflows et la documentation, puis note précisément le code et les dimensions utilisés.

---

## 3. Définir un MVP réaliste

Ne commence pas par 40 écrans. Termine d'abord ce périmètre.

### MVP — version 0.1

- [ ] interface terminal sombre, responsive sur ordinateur ;
- [ ] barre de commande avec recherche de ticker ;
- [ ] page instrument pour un symbole ;
- [ ] dernier cours disponible + date de marché + date de récupération ;
- [ ] historique quotidien OHLCV ;
- [ ] graphique interactif en chandeliers ;
- [ ] volume sous le graphique ;
- [ ] watchlist stockée dans SQLite ;
- [ ] panneau macro avec deux ou trois séries FRED ;
- [ ] gestion des erreurs API et des limites ;
- [ ] tests de normalisation et tests API simulés ;
- [ ] README avec architecture, sources, limites et captures.

### Hors périmètre de la v1

- ordres d'achat/vente ;
- connexion à un courtier ;
- recommandations d'investissement ;
- carnet d'ordres / Level 2 ;
- options et produits dérivés ;
- streaming tick-by-tick ;
- moteur de backtesting ;
- modèles prédictifs ;
- IA générative.

Ce périmètre évite de confondre un projet d'ingénierie de données avec un outil de trading.

---

## 4. Architecture recommandée

### 4.1 Stack

Pour un projet que tu peux comprendre et maintenir seul :

| Couche | Technologie | Pourquoi |
|---|---|---|
| Langage | Python 3.12+ | langage que tu pratiques déjà |
| Gestion de projet | `uv` | environnement et dépendances reproductibles |
| Backend | FastAPI | routes HTTP simples et documentation OpenAPI automatique |
| Requêtes HTTP | HTTPX | appels API, délais d'attente et gestion des erreurs |
| Données | Pandas | nettoyage et transformation des séries |
| Base de données | SQLite + SQLModel | simple au début, migrable ensuite |
| Graphiques | Plotly | chandeliers, volumes et graphiques interactifs |
| Interface | HTML, CSS, JavaScript + Jinja2 | contrôle de l'interface sans gros framework |
| Tests | Pytest | vérifier les fonctions et routes |
| Qualité | Ruff | formatage et lint |
| Déploiement | hébergement Python compatible FastAPI | publication après validation des licences et secrets |

Ne rajoute pas React, Redis, Kafka ou Kubernetes au départ. Ils ne sont pas nécessaires pour démontrer la maîtrise du problème.

### 4.2 Schéma de fonctionnement

```text
Navigateur
   |
   | GET /api/instruments/AAPL
   v
FastAPI (routes)
   |
   +---- Service instrument
   |        |
   |        +---- Provider FMP
   |        +---- Normalisation OHLCV
   |        +---- Validation
   |
   +---- Service fundamentals ---- SEC EDGAR
   |
   +---- Service macro ----------- FRED / ECB
   |
   v
SQLite
   |
   +---- instruments
   +---- daily_prices
   +---- watchlists
   +---- watchlist_items
   +---- data_refresh_log
```

Le navigateur ne doit pas appeler directement les fournisseurs avec les clés API. Le backend garde les secrets et contrôle les quotas.

### 4.3 Arborescence

```text
openterminal/
├── pyproject.toml
├── .env.example
├── .gitignore
├── README.md
├── app/
│   ├── __init__.py
│   ├── main.py
│   ├── config.py
│   ├── database.py
│   ├── models.py
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── instruments.py
│   │   ├── watchlists.py
│   │   └── macro.py
│   ├── providers/
│   │   ├── __init__.py
│   │   ├── fmp.py
│   │   ├── sec.py
│   │   └── fred.py
│   ├── services/
│   │   ├── __init__.py
│   │   ├── market_data.py
│   │   ├── normalization.py
│   │   └── macro_data.py
│   ├── templates/
│   │   └── terminal.html
│   └── static/
│       ├── css/
│       │   └── terminal.css
│       └── js/
│           └── terminal.js
└── tests/
    ├── test_normalization.py
    ├── test_market_data.py
    └── test_routes.py
```

---

## 5. Installation et démarrage

### 5.1 Préparer le dépôt

Dans PowerShell :

```powershell
mkdir openterminal
cd openterminal
git init
uv init
uv python pin 3.12
uv add fastapi "uvicorn[standard]" httpx pandas sqlmodel jinja2 plotly python-dotenv
uv add --dev pytest ruff
```

Si une commande `uv` diffère selon ta version, consulte la documentation officielle de uv. Ne mélange pas `pip install` et `uv add` au hasard : laisse uv gérer les dépendances du projet.

### 5.2 Créer les fichiers de configuration

`.env.example` :

```dotenv
FMP_API_KEY=replace_me
FRED_API_KEY=replace_me
DATABASE_URL=sqlite:///./openterminal.db
```

Copie ce fichier en `.env`, puis remplace les valeurs localement.

`.gitignore` :

```gitignore
.env
.venv/
__pycache__/
.pytest_cache/
.ruff_cache/
*.db
*.sqlite
```

**Ne commit jamais `.env`, une clé API, un token ou une donnée privée.** Si une clé est publiée par erreur, révoque-la depuis le fournisseur et génère-en une nouvelle.

### 5.3 Configuration Python

`app/config.py` :

```python
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    fmp_api_key: str
    fred_api_key: str
    database_url: str = "sqlite:///./openterminal.db"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
    )


settings = Settings()
```

Ajoute la dépendance de configuration :

```powershell
uv add pydantic-settings
```

### 5.4 Première application FastAPI

`app/main.py` :

```python
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

app = FastAPI(title="OpenTerminal", version="0.1.0")

app.mount("/static", StaticFiles(directory="app/static"), name="static")
templates = Jinja2Templates(directory="app/templates")


@app.get("/health")
def health():
    return {"status": "ok", "application": "OpenTerminal"}
```

Lancement :

```powershell
uv run uvicorn app.main:app --reload
```

Vérifie :

- `http://127.0.0.1:8000/health`
- `http://127.0.0.1:8000/docs`

À ce stade, tu as un serveur et une documentation d'API automatique. N'ajoute pas les fournisseurs tant que cette étape n'est pas comprise.

---

## 6. Construire la couche fournisseur

### 6.1 Pourquoi isoler le fournisseur ?

Ne place pas des URLs FMP dans toutes les routes FastAPI. Sinon, changer de fournisseur impose de réécrire toute l'application.

Le fournisseur doit seulement récupérer les données externes. Le service métier décide quoi faire avec ces données. La normalisation transforme les réponses hétérogènes en format interne commun.

```text
Route HTTP -> Service -> Provider -> API externe
                    <- données normalisées <-
```

### 6.2 Client FMP minimal

`app/providers/fmp.py` :

```python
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

    response.raise_for_status()
    return response.json()


async def get_quote(symbol: str):
    return await get_json("quote", {"symbol": symbol.upper()})


async def get_daily_history(symbol: str):
    return await get_json(
        "historical-price-eod/full",
        {"symbol": symbol.upper()},
    )
```

Ce code est un point de départ, pas une intégration complète. Tu dois encore traiter les réponses vides, les formats inattendus, les erreurs réseau et les endpoints non inclus dans le plan.

### 6.3 Ne pas appeler l'API à chaque rafraîchissement de page

Un terminal peut être consulté plusieurs fois par minute. Si chaque rafraîchissement déclenche un appel fournisseur, tu épuises vite ton quota.

Pour le MVP :

- récupère l'historique à la demande ;
- enregistre les données en base ;
- réutilise le cache tant que la donnée est suffisamment récente ;
- prévois un bouton de rafraîchissement explicite ;
- garde un délai minimum entre deux rafraîchissements ;
- affiche l'heure de la dernière mise à jour.

Ne prétends pas que les données sont live si ton cache contient le cours de clôture de la veille.

---

## 7. Normaliser et valider les données

### 7.1 Format interne unique

Ton application doit stocker les prix dans un format commun, quel que soit le fournisseur :

```python
from dataclasses import dataclass
from datetime import date
from decimal import Decimal


@dataclass
class DailyBar:
    symbol: str
    session_date: date
    open: Decimal
    high: Decimal
    low: Decimal
    close: Decimal
    volume: int
    provider: str
    retrieved_at: str
```

Le modèle inclut la source et la date de récupération. Tu pourras ensuite ajouter `adjusted_close`, devise, fuseau horaire et statut de validation.

### 7.2 Contrôles de qualité

Pour chaque barre quotidienne, vérifie :

- le ticker n'est pas vide ;
- la date est valide ;
- les valeurs OHLC sont numériques ;
- `high >= low` ;
- `high >= open` et `high >= close` ;
- `low <= open` et `low <= close` ;
- le volume est positif ou nul ;
- aucune ligne dupliquée pour le même symbole et la même date ;
- la devise et la convention d'ajustement sont connues.

Exemple de validation :

```python
def validate_bar(row: dict) -> None:
    required = ("date", "open", "high", "low", "close", "volume")
    for field in required:
        if field not in row or row[field] is None:
            raise ValueError(f"Champ manquant : {field}")

    opening = float(row["open"])
    high = float(row["high"])
    low = float(row["low"])
    close = float(row["close"])
    volume = int(row["volume"])

    if high < low:
        raise ValueError("High doit être supérieur ou égal à Low.")
    if high < max(opening, close):
        raise ValueError("High incohérent avec Open/Close.")
    if low > min(opening, close):
        raise ValueError("Low incohérent avec Open/Close.")
    if volume < 0:
        raise ValueError("Volume négatif.")
```

Écris des tests pour les données valides et les cas invalides. Une réponse JSON reçue n'est pas automatiquement une donnée correcte.

### 7.3 Tests unitaires

`tests/test_normalization.py` :

```python
import pytest

from app.services.normalization import validate_bar


def test_valid_bar():
    validate_bar({
        "date": "2026-12-22",
        "open": 100,
        "high": 110,
        "low": 95,
        "close": 105,
        "volume": 120000,
    })


def test_high_cannot_be_below_close():
    with pytest.raises(ValueError):
        validate_bar({
            "date": "2026-12-22",
            "open": 100,
            "high": 101,
            "low": 95,
            "close": 105,
            "volume": 120000,
        })
```

Adapte les imports à l'endroit où tu places réellement la fonction.

---

## 8. Stocker les données avec SQLite

### 8.1 Tables minimales

| Table | Colonnes importantes |
|---|---|
| `instruments` | `symbol`, `name`, `exchange`, `currency`, `asset_type` |
| `daily_prices` | `symbol`, `session_date`, `open`, `high`, `low`, `close`, `volume`, `provider`, `retrieved_at` |
| `watchlists` | `id`, `name`, `created_at` |
| `watchlist_items` | `watchlist_id`, `symbol`, `added_at` |
| `data_refresh_log` | `provider`, `endpoint`, `started_at`, `status`, `rows_received`, `error_message` |

Ajoute une contrainte unique sur `(symbol, session_date, provider)` ou définis clairement ta règle de remplacement. Ne laisse pas les rafraîchissements créer des doublons.

### 8.2 Pourquoi stocker la provenance ?

Si deux fournisseurs renvoient des valeurs différentes, tu dois pouvoir répondre :

- qui a fourni la donnée ?
- à quelle date de marché correspond-elle ?
- quand l'as-tu téléchargée ?
- la donnée est-elle ajustée ?
- quelle transformation as-tu appliquée ?

C'est une vraie compétence de data engineering et un excellent sujet à expliquer en entretien.

---

## 9. Construire les routes API de ton application

Routes minimales :

| Méthode | Route | Fonction |
|---|---|---|
| `GET` | `/api/search?q=apple` | recherche d'instrument |
| `GET` | `/api/instruments/AAPL` | profil + dernière donnée connue |
| `GET` | `/api/instruments/AAPL/history?range=1y` | historique quotidien |
| `GET` | `/api/watchlists` | liste des watchlists |
| `POST` | `/api/watchlists` | créer une watchlist |
| `POST` | `/api/watchlists/1/items` | ajouter un symbole |
| `DELETE` | `/api/watchlists/1/items/AAPL` | retirer un symbole |
| `GET` | `/api/macro/CPIAUCSL` | observations macro |

Commence par `GET /api/instruments/{symbol}`. Vérifie que le symbole est normalisé en majuscules, que les erreurs fournisseur sont gérées et que les réponses ne contiennent jamais de clé API.

Exemple de route :

```python
from fastapi import APIRouter, HTTPException

from app.providers.fmp import FMPError, get_quote

router = APIRouter(prefix="/api", tags=["market"])


@router.get("/instruments/{symbol}/quote")
async def quote(symbol: str):
    try:
        data = await get_quote(symbol)
        if not data:
            raise HTTPException(status_code=404, detail="Symbole inconnu")
        return {"symbol": symbol.upper(), "data": data}
    except FMPError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
```

Enregistre ensuite le router dans `main.py`. Ajoute des schémas de réponse Pydantic plutôt que de laisser l'API renvoyer n'importe quelle structure.

---

## 10. Concevoir l'interface terminal

### 10.1 Organisation visuelle

Inspiration fonctionnelle, pas copie de marque :

```text
┌─────────────────────────────────────────────────────────────────────┐
│ OPENTERMINAL     MARKET: US       DATA: EOD       SEARCH [ AAPL   ] │
├───────────────┬─────────────────────────────────────────────────────┤
│ WATCHLIST     │ AAPL · APPLE INC.                 USD               │
│ AAPL          │  LAST AVAILABLE CLOSE             000.00            │
│ MSFT          │  SESSION DATE: YYYY-MM-DD         SOURCE: FMP       │
│ NVDA          ├─────────────────────────────────────────────────────┤
│ GOOGL         │                                                     │
│               │                 PRICE CHART                         │
│ COMMANDS      │                                                     │
│ HELP          │                                                     │
│ QUOTE         ├─────────────────────────────────────────────────────┤
│ CHART         │ OPEN      HIGH      LOW       CLOSE       VOLUME    │
│ COMPARE       │ ...       ...       ...       ...         ...       │
│               ├─────────────────────────────────────────────────────┤
│               │ COMPANY PROFILE | FUNDAMENTALS | FILINGS | MACRO    │
└───────────────┴─────────────────────────────────────────────────────┘
```

Caractéristiques recommandées :

- fond anthracite, typographie lisible et chiffres alignés ;
- densité d'information élevée mais hiérarchie claire ;
- bordures fines et peu d'effets décoratifs ;
- navigation clavier ;
- affichage explicite des états : loading, stale, unavailable, error ;
- aucune couleur seule pour transmettre une information (ajouter texte ou symbole).

Ne reprends pas le logo Bloomberg, son nom dans celui de ton produit, ni une interface pixel-perfect. Présente le projet comme « inspired by professional financial terminals ».

### 10.2 Commandes clavier

Commence par une petite grammaire de commandes :

| Commande | Action |
|---|---|
| `HELP` | afficher les commandes |
| `QUOTE AAPL` | ouvrir la fiche et le cours disponible |
| `CHART AAPL 1Y` | afficher un an d'historique quotidien |
| `COMPARE AAPL MSFT` | comparer deux séries |
| `WATCH ADD NVDA` | ajouter à la watchlist |
| `WATCH LIST` | afficher la watchlist |
| `MACRO CPI` | ouvrir une série macro |

N'essaie pas de coder un langage de commandes complexe. Une fonction qui découpe la commande, valide les arguments et appelle une action déterministe suffit.

Exemple JavaScript :

```javascript
function parseCommand(raw) {
  const parts = raw.trim().toUpperCase().split(/\s+/);

  if (parts[0] === "HELP") {
    return { action: "help" };
  }

  if (parts[0] === "QUOTE" && parts.length === 2) {
    return { action: "quote", symbol: parts[1] };
  }

  if (parts[0] === "CHART" && parts.length === 3) {
    return {
      action: "chart",
      symbol: parts[1],
      range: parts[2],
    };
  }

  return { action: "invalid" };
}
```

Teste les commandes invalides, les tickers vides et les caractères inattendus.

### 10.3 Graphique en chandeliers

Un chandelier représente une période :

- mèche haute : plus haut ;
- mèche basse : plus bas ;
- corps : écart entre ouverture et clôture ;
- volume : nombre de titres échangés pendant la période.

Plotly propose un graphique financier `Candlestick`. Le graphique doit recevoir des données historiques réelles et validées, pas des valeurs inventées.

Exemple Python :

```python
import plotly.graph_objects as go
import pandas as pd


def build_candlestick_chart(rows: list[dict]):
    df = pd.DataFrame(rows)

    fig = go.Figure(
        data=[
            go.Candlestick(
                x=df["date"],
                open=df["open"],
                high=df["high"],
                low=df["low"],
                close=df["close"],
                name="OHLC",
            )
        ]
    )

    fig.update_layout(
        template="plotly_dark",
        xaxis_rangeslider_visible=False,
        margin=dict(l=20, r=20, t=30, b=20),
        height=520,
    )

    return fig
```

Ajoute ensuite le volume dans un second panneau. Indique toujours la période et la fréquence du graphique.

---

## 11. Ajouter les fondamentaux et les publications SEC

Ne commence pas par calculer toi-même tous les ratios. Commence par afficher des faits vérifiables.

### 11.1 Première intégration SEC

L'API `companyfacts` renvoie des faits XBRL associés à un CIK. Il faut :

1. résoudre le ticker vers un CIK à partir des données SEC de référence ;
2. récupérer les faits de l'entreprise ;
3. identifier le concept XBRL pertinent ;
4. filtrer par unité, période, formulaire et date ;
5. éviter de mélanger les valeurs annuelles et trimestrielles ;
6. conserver le formulaire et la date de dépôt ;
7. afficher le lien vers le dépôt source.

Attention : un concept XBRL peut avoir plusieurs unités, périodes, contextes et versions. N'extrais pas simplement la première valeur du JSON.

### 11.2 Affichage initial conseillé

- chiffre d'affaires annuel ;
- résultat net annuel ;
- total des actifs ;
- dette à long terme si le concept est disponible ;
- date du dernier dépôt ;
- lien vers le dernier 10-K ou 10-Q.

Affiche « non disponible » si tu ne peux pas établir une correspondance fiable. Ne remplace jamais une donnée manquante par zéro.

---

## 12. Ajouter un panneau macroéconomique

Le panneau macro rend le projet plus proche d'un véritable outil de recherche.

Commence avec FRED :

- CPI : indice des prix à la consommation ;
- UNRATE : taux de chômage ;
- FEDFUNDS : taux des fonds fédéraux.

Pour chaque série, affiche :

- nom et identifiant ;
- valeur la plus récente ;
- date de l'observation ;
- fréquence ;
- unité ;
- source ;
- date de récupération.

**Attention aux révisions :** les statistiques économiques peuvent être révisées après leur première publication. Si tu veux faire des comparaisons historiques rigoureuses, explore ALFRED / les périodes de temps réel de FRED et conserve les millésimes des observations.

Ensuite, ajoute l'ECB Data Portal pour les données européennes. SDMX n'est pas une API « ticker → prix » : les dimensions, codelists et dataflows définissent la série. Lis les métadonnées avant d'interpréter les nombres.

---

## 13. Comparer les entreprises correctement

Une comparaison de prix bruts est trompeuse si les titres ont des niveaux de prix très différents.

Ajoute un mode de performance normalisée :

\[
\text{Performance}_t = \left(\frac{P_t}{P_0} - 1\right) \times 100
\]

où \(P_0\) est le premier cours de la période choisie.

Exemple : deux titres commencent à 100 % à la même date. Le graphique montre leur variation en pourcentage, pas leur prix absolu.

Conditions :

- même période de départ ;
- même fréquence ;
- même convention de prix (ajusté ou non) ;
- devise clairement affichée ;
- jours sans cotation gérés proprement.

Ne calcule pas une performance totale ajustée si tu n'as pas vérifié que les données incluent correctement dividendes et splits.

---

## 14. Fiabilité : les détails qui font la différence

Un projet de portfolio se distingue souvent par la gestion des cas difficiles.

### 14.1 Erreurs à gérer

- clé invalide (401/403) ;
- quota atteint (429) ;
- fournisseur indisponible (5xx) ;
- timeout réseau ;
- ticker inconnu ;
- historique vide ;
- champs absents ;
- dates dupliquées ;
- donnée ancienne ;
- devise non identifiée ;
- fournisseur ayant modifié son schéma JSON.

### 14.2 Politique de cache

Pour le MVP :

| Type de donnée | Cache initial suggéré | Remarque |
|---|---:|---|
| Historique EOD | plusieurs heures à 1 jour | ne pas le présenter comme intraday |
| Profil entreprise | 1 jour | change rarement |
| Fondamentaux SEC | quelques heures à 1 jour | actualiser après un nouveau dépôt |
| Macro | 1 à 24 heures | fréquence de publication variable |
| Recherche ticker | 1 jour | dépend du fournisseur |

Ces durées sont des paramètres techniques de départ, pas des garanties de fraîcheur. Adapte-les à la licence, au quota et au rythme réel de publication.

### 14.3 Statut de fraîcheur visible

Chaque composant de données doit pouvoir afficher l'un de ces états :

- `CURRENT` : récupéré selon la fréquence attendue ;
- `STALE` : dernière donnée plus ancienne que le seuil prévu ;
- `DELAYED` : retard annoncé par le fournisseur ;
- `UNAVAILABLE` : pas de donnée exploitable ;
- `ERROR` : la récupération a échoué.

N'affiche pas un ancien cours sous l'étiquette « live ».

### 14.4 Logs

Enregistre les appels fournisseurs : date, endpoint, statut, durée, nombre de lignes, message d'erreur. Ne loggue jamais les clés API ou les URLs contenant les secrets.

---

## 15. Plan de réalisation en 6 phases

Chaque phase doit aboutir à quelque chose qui fonctionne. Ne passe pas à la suivante tant que tu ne peux pas expliquer la précédente.

### Phase 1 — Fondations (1 à 2 jours)

- [ ] créer le dépôt et l'environnement `uv` ;
- [ ] installer FastAPI ;
- [ ] créer `/health` ;
- [ ] ouvrir `/docs` ;
- [ ] configurer `.env` et `.gitignore` ;
- [ ] ajouter un test de santé ;
- [ ] écrire le README initial.

**Validation :** serveur local opérationnel, clé absente de Git, test vert.

### Phase 2 — Premier vrai instrument (2 à 3 jours)

- [ ] créer un compte fournisseur si nécessaire et vérifier les conditions ;
- [ ] tester un endpoint historique avec un seul ticker ;
- [ ] comprendre la structure JSON reçue ;
- [ ] écrire le client HTTP ;
- [ ] écrire la fonction de normalisation ;
- [ ] ajouter les contrôles OHLCV ;
- [ ] créer `GET /api/instruments/{symbol}/history` ;
- [ ] tester avec un ticker connu.

**Validation :** l'application retourne des observations historiques réelles, avec dates, source et erreurs gérées.

### Phase 3 — Stockage et watchlist (2 à 3 jours)

- [ ] créer les tables SQLite ;
- [ ] sauvegarder les barres historiques ;
- [ ] empêcher les doublons ;
- [ ] créer une watchlist ;
- [ ] ajouter et retirer un ticker ;
- [ ] réutiliser les données en cache ;
- [ ] écrire les tests de base de données.

**Validation :** la watchlist et l'historique restent présents après redémarrage.

### Phase 4 — Interface terminal (3 à 5 jours)

- [ ] construire le layout sombre ;
- [ ] ajouter la barre de commande ;
- [ ] implémenter `HELP`, `QUOTE`, `CHART` ;
- [ ] afficher les informations de provenance ;
- [ ] afficher le graphique chandelier ;
- [ ] afficher le volume ;
- [ ] ajouter les états loading/error/stale ;
- [ ] vérifier l'usage au clavier.

**Validation :** tu peux ouvrir un ticker, lire son historique et naviguer sans utiliser les outils de développement.

### Phase 5 — Données fondamentales et macro (3 à 5 jours)

- [ ] intégrer SEC submissions ;
- [ ] résoudre ticker → CIK ;
- [ ] afficher le dernier dépôt et son lien ;
- [ ] extraire un petit nombre de concepts XBRL correctement ;
- [ ] intégrer deux ou trois séries FRED ;
- [ ] afficher unités, dates et fréquences ;
- [ ] tester les données absentes et révisées.

**Validation :** les panneaux fondamentaux et macro affichent des données sourcées et correctement datées.

### Phase 6 — Qualité, publication et démonstration (2 à 4 jours)

- [ ] tests unitaires et routes ;
- [ ] Ruff sans erreur ;
- [ ] vérifier le comportement sans clé API ;
- [ ] vérifier les quotas et erreurs fournisseur ;
- [ ] vérifier les licences de données pour le mode de publication choisi ;
- [ ] déployer le backend ;
- [ ] configurer les variables d'environnement sur l'hébergeur ;
- [ ] vérifier le site en navigation privée ;
- [ ] rédiger le README complet ;
- [ ] enregistrer une courte démonstration ;
- [ ] mesurer les performances réelles.

**Validation :** une personne peut ouvrir le projet, comprendre les sources, utiliser les fonctions principales et consulter les limites connues.

Durée indicative : environ 2 à 4 semaines à temps partiel selon ton rythme et le niveau de finition recherché. Ce n'est pas un délai garanti.

---

## 16. Tests à prévoir

### Tests unitaires

- normalisation d'un symbole ;
- validation d'une barre OHLCV ;
- calcul d'une performance normalisée ;
- conversion des dates ;
- parsing des commandes ;
- calcul du statut `STALE`.

### Tests d'intégration

- route avec réponse fournisseur simulée ;
- route avec réponse vide ;
- route avec erreur 429 ;
- route avec timeout ;
- persistance SQLite ;
- ajout et suppression de ticker.

Ne dépends pas du réseau ou d'un quota réel pour chaque test automatique. Simule les réponses HTTP dans les tests, tout en gardant un test manuel ponctuel contre le vrai fournisseur.

### Checklist de recette

- [ ] `AAPL` fonctionne ;
- [ ] un ticker inconnu renvoie une erreur propre ;
- [ ] l'API ne révèle pas les secrets ;
- [ ] une réponse vide ne casse pas l'interface ;
- [ ] les dates sont cohérentes ;
- [ ] les données anciennes sont marquées ;
- [ ] la watchlist persiste ;
- [ ] le graphique correspond aux données de l'API ;
- [ ] la source et le type de données sont visibles ;
- [ ] les tests passent hors connexion.

---

## 17. Ce qui fera vraiment la valeur du projet sur ton CV

Un terminal sombre avec un graphique n'est pas suffisant. Les points différenciants sont :

1. **Data engineering :** intégration de plusieurs sources et normalisation d'un schéma commun.
2. **Fiabilité :** cache, quotas, retries raisonnés, erreurs et données périmées.
3. **Traçabilité :** provenance, date de marché, date de récupération, unités et conventions.
4. **API design :** routes documentées, modèles de réponse et séparation des responsabilités.
5. **Analyse :** comparaison normalisée, séries temporelles et données fondamentales.
6. **Produit :** interface clavier rapide, dense et cohérente.
7. **Qualité :** tests, README, architecture claire et démonstration reproductible.

Pour un entretien, prépare-toi à expliquer :
- pourquoi tu as choisi chaque fournisseur ;
- pourquoi tu ne présentes pas les données gratuites comme du temps réel ;
- comment tu évites les doublons ;
- comment tu gères les limites d'API ;
- comment tu sais si un cours est ajusté ;
- comment tu vérifies une donnée SEC ;
- comment tu calcules une performance comparable.

---

## 18. Extensions après la v1

À ajouter seulement quand le MVP est stable :

- recherche multi-actifs (actions, ETF, indices, devises) selon les droits de données ;
- comparaison multi-entreprises ;
- calendrier des publications ;
- résultats trimestriels et ratios calculés ;
- visualisation de la courbe des taux ;
- séries FX via ECB ;
- export CSV ;
- alertes locales sur des seuils informatifs ;
- support d'un deuxième fournisseur pour comparer la qualité ;
- tests de cohérence entre fournisseurs ;
- documentation des concepts XBRL ;
- mode démo avec données historiques embarquées et clairement étiquetées.

Évite de promettre une couverture mondiale avant d'avoir vérifié les marchés, symboles, devises, licences et limites réellement couverts.

---

## 19. Références officielles

Documentation consultée le **23 décembre 2026**. Les pages tarifaires et conditions peuvent évoluer.

### Fournisseurs de données

- FMP — documentation : https://site.financialmodelingprep.com/developer/docs
- FMP — quickstart : https://site.financialmodelingprep.com/developer/docs/quickstart
- FMP — offres et quotas : https://site.financialmodelingprep.com/pricing-plans
- FMP — FAQ sur les données et licences : https://site.financialmodelingprep.com/faqs
- Alpha Vantage — documentation API : https://www.alphavantage.co/documentation/
- Alpha Vantage — quotas et temps réel : https://www.alphavantage.co/support/
- SEC — EDGAR APIs : https://www.sec.gov/search-filings/edgar-application-programming-interfaces
- SEC — ressources développeurs : https://www.sec.gov/about/developer-resources
- FRED — documentation API : https://fred.stlouisfed.org/docs/api/fred/
- FRED — observations d'une série : https://fred.stlouisfed.org/docs/api/fred/series_observations.html
- ECB — aperçu API : https://data.ecb.europa.eu/help/api/overview
- ECB — requêtes de données : https://data.ecb.europa.eu/help/api/data

### Technologies

- Python : https://docs.python.org/3/
- uv : https://docs.astral.sh/uv/
- FastAPI : https://fastapi.tiangolo.com/
- FastAPI + SQL : https://fastapi.tiangolo.com/tutorial/sql-databases/
- HTTPX : https://www.python-httpx.org/
- SQLModel : https://sqlmodel.tiangolo.com/
- Pandas : https://pandas.pydata.org/docs/
- Plotly : https://plotly.com/python/
- Plotly candlesticks : https://plotly.com/python/candlestick-charts/
- Pytest : https://docs.pytest.org/
- Ruff : https://docs.astral.sh/ruff/

---

## 20. Définition de « terminé »

Le projet n'est pas terminé parce que la page d'accueil est jolie.

La v1 est terminée lorsque :

- un utilisateur recherche un instrument ;
- l'application récupère ou relit des données réelles autorisées ;
- les données sont normalisées, validées et stockées ;
- un graphique correspond aux données retournées ;
- une watchlist persiste ;
- les données fondamentales et macro sont datées et sourcées ;
- les erreurs et quotas sont gérés ;
- les tests passent ;
- les limites de couverture, de fraîcheur et de licence sont documentées ;
- le dépôt est compréhensible par un développeur qui ne te connaît pas.

**Le meilleur résultat pour ton dossier San Francisco :** un produit fini, un dépôt GitHub propre, une courte démo, des décisions techniques argumentées et la capacité de défendre personnellement chaque partie du code.
