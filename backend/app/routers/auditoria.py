from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Request
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession
from app.database import get_session
from app.models import LogEvento
from app.auth import verify_admin

router = APIRouter(prefix="/api/auditoria", tags=["auditoria"])

async def registrar_evento(session: AsyncSession, usuario: str, evento: str, request: Request):
    ip = request.client.host if request.client else "unknown"
    log = LogEvento(
        usuario=usuario,
        evento=evento,
        ip=ip,
        device="Totem Principal",
        timestamp=datetime.now(timezone.utc)
    )
    session.add(log)
    await session.flush()

@router.get("/eventos", dependencies=[Depends(verify_admin)])
async def listar_eventos(session: AsyncSession = Depends(get_session)):
    stmt = select(LogEvento).order_by(LogEvento.timestamp.desc()).limit(500)
    return (await session.execute(stmt)).scalars().all()
