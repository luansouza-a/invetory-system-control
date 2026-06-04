from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession
from app.database import get_session
from app.models import Fornecedor, Produto
from app.schemas import FornecedorCreatePayload
from app.auth import verify_admin

router = APIRouter(prefix="/api/fornecedores", tags=["fornecedores"])

@router.get("/")
async def listar_fornecedores(session: AsyncSession = Depends(get_session)):
    return (await session.execute(select(Fornecedor).where(Fornecedor.ativo == True).order_by(Fornecedor.nome))).scalars().all()

@router.post("/", status_code=status.HTTP_201_CREATED, dependencies=[Depends(verify_admin)])
async def criar_fornecedor(payload: FornecedorCreatePayload, session: AsyncSession = Depends(get_session)):
    if payload.cnpj:
        existente = (await session.execute(select(Fornecedor).where(Fornecedor.cnpj == payload.cnpj))).scalar_one_or_none()
        if existente:
            if not existente.ativo:
                existente.ativo = True
                existente.nome = payload.nome
                existente.telefone = payload.telefone
                existente.email = payload.email
                session.add(existente)
                await session.commit()
                await session.refresh(existente)
                return existente
            raise HTTPException(status_code=400, detail="Já existe um fornecedor cadastrado com este CNPJ.")
            
    forn = Fornecedor(
        nome=payload.nome,
        cnpj=payload.cnpj,
        telefone=payload.telefone,
        email=payload.email,
        ativo=True
    )
    session.add(forn)
    await session.commit()
    await session.refresh(forn)
    return forn

@router.put("/{fornecedor_id}", dependencies=[Depends(verify_admin)])
async def atualizar_fornecedor(fornecedor_id: int, payload: FornecedorCreatePayload, session: AsyncSession = Depends(get_session)):
    forn = (await session.execute(select(Fornecedor).where(Fornecedor.id == fornecedor_id))).scalar_one_or_none()
    if not forn: raise HTTPException(status_code=404, detail="Fornecedor não encontrado.")
    
    if payload.cnpj and payload.cnpj != forn.cnpj:
        existente = (await session.execute(select(Fornecedor).where(Fornecedor.cnpj == payload.cnpj))).scalar_one_or_none()
        if existente:
            raise HTTPException(status_code=400, detail="Já existe outro fornecedor cadastrado com este CNPJ.")
            
    forn.nome = payload.nome
    forn.cnpj = payload.cnpj
    forn.telefone = payload.telefone
    forn.email = payload.email
    
    session.add(forn)
    await session.commit()
    await session.refresh(forn)
    return forn

@router.delete("/{fornecedor_id}", dependencies=[Depends(verify_admin)])
async def deletar_fornecedor(fornecedor_id: int, session: AsyncSession = Depends(get_session)):
    forn = (await session.execute(select(Fornecedor).where(Fornecedor.id == fornecedor_id))).scalar_one_or_none()
    if not forn: raise HTTPException(status_code=404, detail="Fornecedor não encontrado.")
    
    forn.ativo = False
    session.add(forn)
    
    stmt = select(Produto).where(Produto.fornecedor_id == fornecedor_id)
    produtos_vinculados = (await session.execute(stmt)).scalars().all()
    for prod in produtos_vinculados:
        prod.fornecedor_id = None
        session.add(prod)
        
    await session.commit()
    return {"status": "success"}
