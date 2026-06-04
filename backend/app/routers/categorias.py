from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession
from app.database import get_session
from app.models import Categoria, Produto
from app.schemas import CategoriaCreatePayload
from app.auth import verify_admin

router = APIRouter(prefix="/api/categorias", tags=["categorias"])

@router.get("/")
async def listar_categorias(session: AsyncSession = Depends(get_session)):
    return (await session.execute(select(Categoria).order_by(Categoria.nome))).scalars().all()

@router.post("/", status_code=status.HTTP_201_CREATED, dependencies=[Depends(verify_admin)])
async def criar_categoria(payload: CategoriaCreatePayload, session: AsyncSession = Depends(get_session)):
    existente = (await session.execute(select(Categoria).where(Categoria.nome == payload.nome))).scalar_one_or_none()
    if existente: return existente
    cat = Categoria(nome=payload.nome)
    session.add(cat)
    await session.commit()
    await session.refresh(cat)
    return cat

@router.put("/{categoria_id}", dependencies=[Depends(verify_admin)])
async def atualizar_categoria(categoria_id: int, payload: CategoriaCreatePayload, session: AsyncSession = Depends(get_session)):
    cat = (await session.execute(select(Categoria).where(Categoria.id == categoria_id))).scalar_one_or_none()
    if not cat: raise HTTPException(status_code=404, detail="Categoria não encontrada.")
    cat.nome = payload.nome
    session.add(cat)
    
    # Atualiza o campo categoria (string) em todos os produtos vinculados
    stmt = select(Produto).where(Produto.categoria_id == categoria_id)
    produtos_vinculados = (await session.execute(stmt)).scalars().all()
    for prod in produtos_vinculados:
        prod.categoria = payload.nome
        session.add(prod)
        
    await session.commit()
    await session.refresh(cat)
    return cat

@router.delete("/{categoria_id}", dependencies=[Depends(verify_admin)])
async def deletar_categoria(categoria_id: int, session: AsyncSession = Depends(get_session)):
    cat = (await session.execute(select(Categoria).where(Categoria.id == categoria_id))).scalar_one_or_none()
    if not cat: raise HTTPException(status_code=404, detail="Categoria não encontrada.")
    
    # Verificar se existem produtos vinculados
    stmt = select(Produto).where(Produto.categoria_id == categoria_id)
    prod = (await session.execute(stmt)).first()
    if prod:
        raise HTTPException(status_code=400, detail="Não é possível deletar categoria com produtos vinculados.")
    
    await session.delete(cat)
    await session.commit()
    return {"status": "success"}
