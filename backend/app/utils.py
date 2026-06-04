import time
from collections import defaultdict
from typing import List
import json
from fastapi import WebSocket, HTTPException, Request

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        msg_str = json.dumps(message)
        for connection in self.active_connections:
            try:
                await connection.send_text(msg_str)
            except Exception:
                pass

manager = ConnectionManager()

class RateLimiter:
    def __init__(self, requests_limit: int, window_seconds: int):
        self.requests_limit = requests_limit
        self.window_seconds = window_seconds
        self.history = defaultdict(list)

    def __call__(self, request: Request):
        ip = request.client.host if request.client else "127.0.0.1"
        now = time.time()
        self.history[ip] = [t for t in self.history[ip] if now - t < self.window_seconds]
        if len(self.history[ip]) >= self.requests_limit:
            raise HTTPException(status_code=429, detail="Muitas requisições.")
        self.history[ip].append(now)

limite_movimentacao = RateLimiter(requests_limit=45, window_seconds=60)
limite_acesso = RateLimiter(requests_limit=20, window_seconds=60)
limite_pin = RateLimiter(requests_limit=5, window_seconds=60)

def gerar_sku(nome_produto: str, categoria: str) -> str:
    cat_part = "".join([w[0] for w in categoria.split() if w]).upper()[:3]
    if not cat_part:
        cat_part = "GEN"
    name_clean = "".join([c for c in nome_produto if c.isalnum()]).upper()
    name_part = name_clean[:4] if name_clean else "PROD"
    import random
    rand_val = random.randint(100, 999)
    return f"{cat_part}-{name_part}-{rand_val}"
