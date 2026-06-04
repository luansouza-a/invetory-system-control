import os
import logging
from datetime import datetime, timezone

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.utils import manager

# Configuração do Logger
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("almoxarifado")

@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        from app.database import init_db
        await init_db()
        logger.info("Banco de dados inicializado com sucesso.")
        
        from seed_db import seed
        await seed()
        logger.info("Seed do banco de dados realizado com sucesso.")
    except Exception as e:
        logger.error(f"Erro ao inicializar ou semear o banco de dados no startup: {e}")
    yield

app = FastAPI(title="Controle de Estoque API", version="2.2.0", lifespan=lifespan)

ALLOWED_ORIGINS = os.getenv(
    "CORS_ORIGINS", 
    "http://localhost:5173,http://localhost:80,http://localhost"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)

# --- INCLUSÃO DOS ROTEADORES ---
from app.routers import auth, categorias, usuarios, produtos, estoque, auditoria, fornecedores

app.include_router(auth.router)
app.include_router(categorias.router)
app.include_router(usuarios.router)
app.include_router(produtos.router)
app.include_router(estoque.router)
app.include_router(auditoria.router)
app.include_router(fornecedores.router)

@app.get("/health")
async def health():
    return {"status": "online", "timestamp": datetime.now(timezone.utc).isoformat()}
