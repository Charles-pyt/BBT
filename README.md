# OpenTerminal

A lightweight financial data terminal inspired by Bloomberg Terminal, built with Python and JavaScript.

OpenTerminal provides a command-driven interface to search financial assets, retrieve market quotes and access historical price data using real financial market data.

## Features

- **Asset Quotes** — Retrieve real-time quote data for a financial symbol.
- **Asset Search** — Search for financial instruments by name or ticker.
- **Historical Data** — Retrieve historical price information.
- **Command Interface** — Interact with the application using simple terminal commands.
- **API Integration** — Fetch financial data through Financial Modeling Prep (FMP).

## Commands


| Command  | Description                 | Example        |
| -------- | --------------------------- | -------------- |
| `HELP`   | Display available commands  | `HELP`         |
| `QUOTE`  | Retrieve an asset quote     | `QUOTE AAPL`   |
| `SEARCH` | Search for financial assets | `SEARCH Apple` |
| `CHART`  | Retrieve historical prices  | `CHART MSFT`   |


## Tech Stack


| Technology              | Purpose                                  |
| ----------------------- | ---------------------------------------- |
| Python                  | Backend logic                            |
| FastAPI                 | API and web server                       |
| HTTPX                   | Asynchronous HTTP requests               |
| Jinja2                  | HTML templating                          |
| HTML                    | Interface structure                      |
| CSS                     | Interface styling                        |
| JavaScript              | Command processing and API communication |
| Financial Modeling Prep | Financial market data                    |
| uv                      | Python dependency and project management |


## Project Structure

```
BBT/
├── app/
│   ├── main.py
│   │
│   ├── providers/
│   │   └── fmp.py
│   │
│   ├── services/
│   │
│   ├── routers/
│   │
│   ├── templates/
│   │   └── terminal.html
│   │
│   └── static/
│       ├── css/
│       │   └── style.css
│       │
│       └── js/
│           └── main.js
│
├── .env
├── .gitignore
├── pyproject.toml
└── README.md
```

## Installation

### 1. Clone the repository

```
git clone https://github.com/Charles-pyt/BBT.git
cd BBT
```

### 2. Install dependencies

```
uv sync
```

### 3. Configure the API key

Create a `.env` file in the project root:

```
FMP_API_KEY=your_api_key_here
```

Get an API key from [Financial Modeling Prep](https://site.financialmodelingprep.com/).

Never commit your `.env` file or expose your API key publicly.

### 4. Start the server

```
uv run uvicorn app.main:app --reload
```

### 5. Open OpenTerminal

Navigate to:

```
http://127.0.0.1:8000/dashboard
```

## API Endpoints


| Endpoint     | Method | Description                  |
| ------------ | ------ | ---------------------------- |
| `/health`    | GET    | Check server availability    |
| `/quote`     | GET    | Retrieve a quote             |
| `/search`    | GET    | Search for financial assets  |
| `/history`   | GET    | Retrieve historical prices   |
| `/dashboard` | GET    | Serve the terminal interface |


Example request:

```
/quote?symbol=AAPL
```

## Current Development Status

OpenTerminal is currently in its initial development stage.

The first version focuses on establishing the core architecture:

- FastAPI backend and API routes.
- Financial data provider integration.
- Browser-based terminal interface.
- JavaScript command parser.
- Basic error handling and server status monitoring.

Financial responses are currently displayed as raw JSON. Dedicated financial panels and historical chart visualizations are planned improvements.

## Disclaimer

OpenTerminal is an educational and development project.

It is not a trading platform and does not provide financial advice. Market data availability and accuracy depend on the external data provider and its subscription limits.

---

**Built as a hands-on project to explore financial APIs, asynchronous Python, backend development and frontend engineering.**