import os
import time
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession
from app.database import get_session
from app.models import Usuario
from app.schemas import QrLoginPayload, SupervisorLoginPayload, QrcodeLoginResponse
from app.auth import encode_jwt
from app.routers.auditoria import registrar_evento
from app.utils import limite_pin

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/qrcode-login", response_model=QrcodeLoginResponse)
async def qrcode_login(request: Request, payload: QrLoginPayload, session: AsyncSession = Depends(get_session)):
    stmt = select(Usuario).where(
        Usuario.qr_token == payload.qr_token,
        Usuario.ativo == True,
        Usuario.qr_revoked == False
    )
    user = (await session.execute(stmt)).scalar_one_or_none()
    
    if not user:
        await registrar_evento(session, "Desconhecido", "AUTH_FAILED", request)
        await session.commit()
        raise HTTPException(status_code=401, detail="Crachá inválido.")
    
    await registrar_evento(session, user.nome, "LOGIN_QR", request)
    await session.commit()
    
    payload_jwt = {
        "sub": str(user.id),
        "nome": user.nome,
        "cargo": user.cargo,
        "role": "user",
        "exp": time.time() + 3600 * 2
    }
    token = encode_jwt(payload_jwt)
    return {"token": token, "user": user}

@router.post("/supervisor-login")
async def supervisor_login(request: Request, payload: SupervisorLoginPayload, session: AsyncSession = Depends(get_session), _rate_limit = Depends(limite_pin)):
    PIN_CORRETO = os.getenv("SUPERVISOR_PIN")
    if not PIN_CORRETO:
        raise HTTPException(status_code=500, detail="SUPERVISOR_PIN not configured.")
    if payload.pin != PIN_CORRETO:
        await registrar_evento(session, "Tentativa Admin", "AUTH_FAILED", request)
        await session.commit()
        raise HTTPException(status_code=401, detail="PIN de Supervisor inválido.")
    await registrar_evento(session, "Supervisor", "LOGIN_ADMIN", request)
    await session.commit()
    
    payload_jwt = {
        "sub": "supervisor",
        "nome": "Supervisor",
        "role": "admin",
        "exp": time.time() + 3600 * 4
    }
    token = encode_jwt(payload_jwt)
    return {"status": "authorized", "token": token}
