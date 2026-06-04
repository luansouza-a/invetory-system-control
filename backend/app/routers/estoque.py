from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession
from app.database import get_session
from app.models import Estoque, Movimentacao
from app.schemas import MovimentacaoPayload
from app.utils import manager

router = APIRouter(prefix="/api", tags=["estoque"])

@router.get("/estoque")
async def ver_estoques(session: AsyncSession = Depends(get_session)):
    return (await session.execute(select(Estoque))).scalars().all()

@router.get("/movimentacoes")
async def listar_movimentacoes(session: AsyncSession = Depends(get_session)):
    return (await session.execute(select(Movimentacao).order_by(Movimentacao.id.desc()))).scalars().all()

@router.post("/movimentacoes")
async def lancar_movimentacao(request: Request, payload: MovimentacaoPayload, session: AsyncSession = Depends(get_session)):
    from app.routers.auditoria import registrar_evento
    
    if payload.tipo == "retirada":
        # 1. Obter todos os saldos de estoque deste produto na unidade
        stmt_total = select(Estoque).where(Estoque.produto_id == payload.produto_id, Estoque.unidade == payload.unidade)
        saldos = (await session.execute(stmt_total)).scalars().all()
        
        # Filtrar apenas saldos maiores que zero e calcular saldo total
        saldos_disponiveis = [s for s in saldos if s.quantidade_atual > 0]
        saldo_total = sum(s.quantidade_atual for s in saldos_disponiveis)
        
        if saldo_total < payload.quantidade:
            raise HTTPException(status_code=400, detail="Saldo insuficiente.")
            
        # 2. Ordenar lotes por data de validade (FEFO)
        # Lotes sem validade (None) ficam por último.
        saldos_ordenados = sorted(
            saldos_disponiveis,
            key=lambda x: (x.data_validade is None, x.data_validade)
        )
        
        qtd_restante = payload.quantidade
        for est in saldos_ordenados:
            if qtd_restante <= 0:
                break
                
            qtd_a_retirar = min(est.quantidade_atual, qtd_restante)
            est.quantidade_atual -= qtd_a_retirar
            est.updated_at = datetime.now(timezone.utc)
            session.add(est)
            
            # Registrar movimentação individual para o lote
            session.add(Movimentacao(
                produto_id=payload.produto_id,
                unidade=payload.unidade,
                quantidade=qtd_a_retirar,
                tipo="retirada",
                responsavel=payload.responsavel,
                usuario_id=payload.usuario_id,
                observacao=f"Retirada automática (FEFO) - Lote: {est.lote or 'Sem Lote'}",
                lote=est.lote,
                data_validade=est.data_validade,
                created_at=datetime.now(timezone.utc)
            ))
            
            qtd_restante -= qtd_a_retirar
            
        saldo_final = saldo_total - payload.quantidade
        await registrar_evento(session, payload.responsavel, "RETIRADA_REALIZADA", request)
        
    else:
        # Abastecimento
        lote_val = payload.lote if payload.lote else None
        validade_val = None
        if payload.data_validade:
            try:
                # Trata entrada de validade YYYY-MM-DD
                validade_val = datetime.strptime(payload.data_validade, "%Y-%m-%d").replace(tzinfo=timezone.utc)
            except ValueError:
                validade_val = None
                
        stmt_est = select(Estoque).where(
            Estoque.produto_id == payload.produto_id, 
            Estoque.unidade == payload.unidade,
            Estoque.lote == lote_val,
            Estoque.data_validade == validade_val
        ).with_for_update()
        
        estoque = (await session.execute(stmt_est)).scalar_one_or_none()
        
        if not estoque:
            # Criar nova linha de estoque para este lote/validade específicos
            estoque = Estoque(
                produto_id=payload.produto_id,
                unidade=payload.unidade,
                quantidade_atual=payload.quantidade,
                lote=lote_val,
                data_validade=validade_val,
                updated_at=datetime.now(timezone.utc)
            )
        else:
            estoque.quantidade_atual += payload.quantidade
            estoque.updated_at = datetime.now(timezone.utc)
            
        session.add(estoque)
        
        # Registrar movimentação de abastecimento
        session.add(Movimentacao(
            produto_id=payload.produto_id,
            unidade=payload.unidade,
            quantidade=payload.quantidade,
            tipo="abastecimento",
            responsavel=payload.responsavel,
            usuario_id=payload.usuario_id,
            observacao=payload.observacao,
            lote=lote_val,
            data_validade=validade_val,
            created_at=datetime.now(timezone.utc)
        ))
        
        await registrar_evento(session, payload.responsavel, "ABASTECIMENTO_REALIZADO", request)
        
        # Calcular o saldo total atualizado do produto na unidade
        stmt_total = select(Estoque).where(Estoque.produto_id == payload.produto_id, Estoque.unidade == payload.unidade)
        saldos_db = (await session.execute(stmt_total)).scalars().all()
        saldo_final = sum(s.quantidade_atual for s in saldos_db if s.id != estoque.id) + estoque.quantidade_atual
        
    await session.commit()
    await manager.broadcast({"type": "estoque_updated"})
    return {"sucesso": True, "saldo": saldo_final}

@router.get("/estoque/alertas-validade")
async def alertas_validade(session: AsyncSession = Depends(get_session)):
    from app.models import Produto
    stmt = select(Estoque).where(Estoque.data_validade != None, Estoque.quantidade_atual > 0)
    estoques = (await session.execute(stmt)).scalars().all()
    
    alertas = []
    agora = datetime.now(timezone.utc)
    
    for est in estoques:
        dias_restantes = (est.data_validade - agora).days
        if dias_restantes <= 90:
            stmt_prod = select(Produto).where(Produto.id == est.produto_id)
            prod = (await session.execute(stmt_prod)).scalar_one_or_none()
            nome_produto = prod.nome if prod else f"Produto #{est.produto_id}"
            sku = prod.sku if prod else ""
            
            status_validade = "vencido" if dias_restantes <= 0 else "critico"
            
            alertas.append({
                "id": est.id,
                "produto_id": est.produto_id,
                "nome_produto": nome_produto,
                "sku": sku,
                "unidade": est.unidade,
                "lote": est.lote,
                "data_validade": est.data_validade.isoformat(),
                "quantidade_atual": est.quantidade_atual,
                "dias_restantes": dias_restantes,
                "status": status_validade
            })
            
    alertas.sort(key=lambda x: x["dias_restantes"])
    return alertas
