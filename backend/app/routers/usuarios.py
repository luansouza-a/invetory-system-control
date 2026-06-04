import secrets
from typing import Optional, List
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession
from app.database import get_session
from app.models import Usuario
from app.schemas import UsuarioCreatePayload, UsuarioUpdatePayload, UsuarioResponse
from app.auth import verify_admin

router = APIRouter(prefix="/api/usuarios", tags=["usuarios"])

@router.get("/", response_model=List[UsuarioResponse])
async def listar_usuarios(todos: Optional[bool] = False, session: AsyncSession = Depends(get_session)):
    if todos:
        stmt = select(Usuario).order_by(Usuario.id)
    else:
        stmt = select(Usuario).where(Usuario.ativo == True).order_by(Usuario.id)
    return (await session.execute(stmt)).scalars().all()

@router.post("/", response_model=UsuarioResponse, dependencies=[Depends(verify_admin)])
async def criar_usuario(payload: UsuarioCreatePayload, session: AsyncSession = Depends(get_session)):
    usuario = Usuario(
        nome=payload.nome,
        cargo=payload.cargo,
        qr_token=secrets.token_hex(16),
        qr_revoked=False,
        ativo=True
    )
    session.add(usuario)
    await session.commit()
    await session.refresh(usuario)
    return usuario

@router.put("/{usuario_id}", response_model=UsuarioResponse, dependencies=[Depends(verify_admin)])
async def atualizar_usuario(usuario_id: int, payload: UsuarioUpdatePayload, session: AsyncSession = Depends(get_session)):
    usuario = (await session.execute(select(Usuario).where(Usuario.id == usuario_id))).scalar_one_or_none()
    if not usuario: raise HTTPException(status_code=404, detail="Não encontrado.")
    if payload.nome: usuario.nome = payload.nome
    if payload.cargo: usuario.cargo = payload.cargo
    if payload.ativo is not None: usuario.ativo = payload.ativo
    usuario.updated_at = datetime.now(timezone.utc)
    session.add(usuario)
    await session.commit()
    await session.refresh(usuario)
    return usuario

@router.post("/{usuario_id}/regenerate-qr", response_model=UsuarioResponse, dependencies=[Depends(verify_admin)])
async def regenerar_qr(usuario_id: int, session: AsyncSession = Depends(get_session)):
    usuario = (await session.execute(select(Usuario).where(Usuario.id == usuario_id))).scalar_one_or_none()
    if not usuario: raise HTTPException(status_code=404, detail="Não encontrado.")
    usuario.qr_token = secrets.token_hex(16)
    usuario.qr_revoked = False
    session.add(usuario)
    await session.commit()
    await session.refresh(usuario)
    return usuario
