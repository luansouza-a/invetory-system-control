# Inventory Control System

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

> Full-stack inventory management system: employees withdraw supplies by scanning a QR Code badge — no passwords, no typing. Supervisors manage everything through a PIN-protected admin panel.

---

## Overview

The system provides **two interfaces** within the same application:

| Interface | Target users | Access method |
| --- | --- | --- |
| **Totem** | Warehouse operators | QR Code badge (camera) |
| **Admin Panel** | Supervisors | 6-digit PIN |

**Totem workflow:** scan badge → select product → enter quantity → confirm withdrawal.  
Designed for tablets and touchscreens.

---

## Totem Communication Modes

### 1. Local Network (Wi-Fi / LAN) — Recommended
The tablet accesses the system via browser on the internal network.

```
Tablet (Browser) ──[Wi-Fi/LAN]──▶ Server (Docker)
                                       │
                                  ┌────▼────┐
                                  │ Nginx   │ :80  → Frontend
                                  │ FastAPI │ :8001 → API + WS
                                  └─────────┘
```

### 2. Localhost (Development)
Everything runs on the same machine. Access at `http://localhost:5173` (dev) or `http://localhost` (Docker).

### 3. Offline Mode (IndexedDB)
When the network drops, the Totem keeps working with cached data. Withdrawals are queued locally and synced automatically when connectivity is restored.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Python 3.11+, FastAPI, SQLModel, asyncpg, PostgreSQL 15 |
| **Frontend** | React 19, Vite 8, Tailwind CSS 3, Lucide Icons, Axios |
| **Auth** | QR Code (employees) + PIN (supervisor), JWT (HMAC-SHA256) |
| **Real-time** | WebSocket (`/ws`) |
| **Offline** | IndexedDB (`offlineDb.js`) |
| **Infra** | Docker Compose, Nginx |

---

## Features

**Totem Interface**
- QR Code badge login (camera-based, no passwords)
- Product grid with live stock levels
- Touch-optimized numeric keyboard
- Withdrawal validation (prevents negative stock)
- Auto-logout on inactivity
- Offline resilience with automatic sync

**Admin Panel**
- Dashboard with stock indicators and alerts
- Full CRUD: users, products, categories, suppliers
- QR Code badge generation/regeneration
- Batch and lot tracking with expiry dates
- Expiry date alerts
- NF-e XML import for automated stock entry
- Audit log with full event history

**Real-time Updates**
- WebSocket broadcasts stock changes to all connected clients

---

## Project Structure

```
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, WebSocket
│   │   ├── models.py            # SQLModel ORM (6 tables)
│   │   ├── schemas.py           # Pydantic request/response schemas
│   │   ├── auth.py              # JWT encode/decode (HMAC-SHA256)
│   │   ├── database.py          # Async engine + session
│   │   └── routers/             # auth, users, products, stock, categories, suppliers, audit
│   ├── tests/                   # pytest test suite
│   ├── seed_db.py               # Sample data seeder
│   ├── migrate.py               # Manual schema migrations
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/client.js        # Axios with JWT interceptors
│   │   ├── components/admin/    # Admin panel components (13 files)
│   │   ├── components/totem/    # Totem components (4 files)
│   │   ├── pages/               # TotemPage, AdminPage
│   │   └── services/offlineDb.js
│   ├── nginx.conf
│   └── Dockerfile
├── docker-compose.yml
├── .env.example
└── LICENSE
```

---

## Getting Started

### With Docker (Recommended)

**1. Set up environment variables:**
```bash
cp .env.example .env
# Edit .env and set ALL required values:
#   JWT_SECRET, SUPERVISOR_PIN, DB_PASSWORD
```

**2. Start all containers:**
```bash
docker-compose up --build -d
```

**3. Access:**
- Frontend: http://localhost
- API Docs (Swagger): http://localhost:8001/docs

**Stop:** `docker-compose down`  
**Reset (wipe data):** `docker-compose down -v`

### Local Development

**Prerequisites:** Python ≥ 3.11, Node.js ≥ 18

**Database:**
```bash
docker-compose up -d db
```

**Backend:**
```bash
cd backend
python -m venv .venv && .venv\Scripts\activate
pip install -r requirements.txt
# Set environment variables in .env
uvicorn app.main:app --reload --port 8001
```

**Frontend:**
```bash
cd frontend
npm install && npm run dev
```

---

## API Endpoints

Full interactive docs at `http://localhost:8001/docs`.

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/auth/login/qr` | QR Code login |
| `POST` | `/auth/login/admin` | Supervisor PIN login |
| `GET/POST/PUT/DELETE` | `/usuarios` | User management |
| `GET/POST/PUT/DELETE` | `/categorias` | Category management |
| `GET/POST/PUT/DELETE` | `/produtos` | Product management |
| `POST` | `/produtos/importar/xml` | NF-e XML import |
| `GET/POST` | `/estoque` | Stock queries & movements |
| `GET/POST/PUT` | `/fornecedores` | Supplier management |
| `GET` | `/auditoria` | Audit event logs |
| `GET` | `/health` | Health check |
| `WS` | `/ws` | Real-time updates |

---

## Environment Variables

Copy `.env.example` to `.env`. **All values must be set before running.**

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | PostgreSQL connection string (asyncpg) |
| `JWT_SECRET` | ✅ | Secret key for JWT signing |
| `SUPERVISOR_PIN` | ✅ | 6-digit admin access PIN |
| `DB_PASSWORD` | ✅ | PostgreSQL password |
| `CORS_ORIGINS` | — | Allowed origins (comma-separated) |
| `VITE_API_URL` | — | API base URL (empty = Vite proxy) |

> Generate `JWT_SECRET`: `python -c "import secrets; print(secrets.token_hex(32))"`

---

## Tests

```bash
cd backend
pytest tests/ -v
```

| File | Coverage |
| --- | --- |
| `test_main.py` | Core endpoints (health, auth, products, stock) |
| `test_qrcode.py` | QR Code generation, validation, revocation |
| `test_refactor.py` | Post-refactoring integrity |
| `test_timezones.py` | Timezone consistency |

---

## AI Attribution / Atribuição de IA

This project was built with the assistance of AI tools as a pair-programming and development assistant, optimizing the code structure, quality, and implementation.

Este projeto foi desenvolvido utilizando inteligência artificial como ferramenta auxiliar na produção, refinamento de código e estruturação da arquitetura.

---

## License

Distributed under the **MIT License**. See [LICENSE](./LICENSE) for details.
