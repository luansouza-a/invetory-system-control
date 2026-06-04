from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession
import defusedxml.ElementTree as ET

from app.database import get_session
from app.models import Produto, Categoria, Estoque, Movimentacao
from app.schemas import ProdutoCreatePayload, ImportacaoJsonPayload
from app.auth import verify_admin
from app.utils import gerar_sku, manager

router = APIRouter(prefix="/api/produtos", tags=["produtos"])

@router.get("/")
async def listar_produtos(session: AsyncSession = Depends(get_session)):
    return (await session.execute(select(Produto).where(Produto.ativo == True).order_by(Produto.id))).scalars().all()

@router.post("/", status_code=status.HTTP_201_CREATED, dependencies=[Depends(verify_admin)])
async def criar_produto(payload: ProdutoCreatePayload, session: AsyncSession = Depends(get_session)):
    nome_categoria = payload.categoria
    if payload.categoria_id and not nome_categoria:
        cat = (await session.execute(select(Categoria).where(Categoria.id == payload.categoria_id))).scalar_one_or_none()
        if cat:
            nome_categoria = cat.nome

    sku_gerado = gerar_sku(payload.nome, nome_categoria)

    produto = Produto(
        nome=payload.nome, 
        categoria=nome_categoria, 
        categoria_id=payload.categoria_id,
        sku=sku_gerado,
        unidade_medida=payload.unidade_medida, 
        estoque_minimo=payload.estoque_minimo, 
        preco_custo=payload.preco_custo,
        preco_venda=payload.preco_venda,
        fornecedor_id=payload.fornecedor_id,
        ativo=True
    )
    session.add(produto)
    await session.commit()
    await session.refresh(produto)
    for unidade in ["Totem Principal", "Central"]:
        session.add(Estoque(produto_id=produto.id, unidade=unidade, quantidade_atual=0, updated_at=datetime.now(timezone.utc)))
    await session.commit()
    return produto

@router.post("/importar-xml", dependencies=[Depends(verify_admin)])
async def importar_xml(
    file: UploadFile = File(...),
    categoria_id: Optional[int] = Form(None),
    nova_categoria_nome: Optional[str] = Form(None),
    unidade: str = Form("Totem Principal"),
    responsavel: str = Form("Supervisor"),
    session: AsyncSession = Depends(get_session)
):
    try:
        content = await file.read()
        root = ET.fromstring(content)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Erro ao ler arquivo XML: {str(e)}")

    ns = {'ns': 'http://www.portalfiscal.inf.br/nfe'}
    
    dets = root.findall('.//ns:det', ns)
    if not dets:
        dets = root.findall('.//det')

    if not dets:
        raise HTTPException(status_code=400, detail="Nenhum item (<det>) localizado no XML.")

    final_categoria_id = None
    final_categoria_nome = "Importado"

    if nova_categoria_nome:
        stmt = select(Categoria).where(Categoria.nome == nova_categoria_nome)
        existing_cat = (await session.execute(stmt)).scalar_one_or_none()
        if existing_cat:
            final_categoria_id = existing_cat.id
            final_categoria_nome = existing_cat.nome
        else:
            new_cat = Categoria(nome=nova_categoria_nome)
            session.add(new_cat)
            await session.commit()
            await session.refresh(new_cat)
            final_categoria_id = new_cat.id
            final_categoria_nome = new_cat.nome
    elif categoria_id:
        cat = (await session.execute(select(Categoria).where(Categoria.id == categoria_id))).scalar_one_or_none()
        if cat:
            final_categoria_id = cat.id
            final_categoria_nome = cat.nome

    imported_count = 0
    created_products = []

    for det in dets:
        prod = det.find('ns:prod', ns) if ns else det.find('prod')
        if prod is None:
            prod = det.find('prod')
        if prod is not None:
            xProd = prod.find('ns:xProd', ns) if ns else prod.find('xProd')
            if xProd is None: xProd = prod.find('xProd')
            
            uCom = prod.find('ns:uCom', ns) if ns else prod.find('uCom')
            if uCom is None: uCom = prod.find('uCom')
            
            qCom = prod.find('ns:qCom', ns) if ns else prod.find('qCom')
            if qCom is None: qCom = prod.find('qCom')
            
            if xProd is not None and xProd.text:
                nome_prod = xProd.text.strip()
                unidade_medida = uCom.text.strip() if (uCom is not None and uCom.text) else "UN"
                qtd = float(qCom.text) if (qCom is not None and qCom.text) else 0.0
                qtd_int = int(qtd)

                stmt_prod = select(Produto).where(Produto.nome == nome_prod)
                prod_db = (await session.execute(stmt_prod)).scalar_one_or_none()

                if not prod_db:
                    sku_gerado = gerar_sku(nome_prod, final_categoria_nome)
                    prod_db = Produto(
                        nome=nome_prod,
                        categoria=final_categoria_nome,
                        categoria_id=final_categoria_id,
                        sku=sku_gerado,
                        unidade_medida=unidade_medida,
                        estoque_minimo=5,
                        ativo=True,
                        created_at=datetime.now(timezone.utc)
                    )
                    session.add(prod_db)
                    await session.flush()

                    session.add(Estoque(
                        produto_id=prod_db.id,
                        unidade="Totem Principal",
                        quantidade_atual=0,
                        updated_at=datetime.now(timezone.utc)
                    ))
                    await session.flush()

                if qtd_int > 0:
                    stmt_est = select(Estoque).where(Estoque.produto_id == prod_db.id, Estoque.unidade == unidade)
                    est = (await session.execute(stmt_est)).scalar_one_or_none()
                    if est:
                        est.quantidade_atual += qtd_int
                        est.updated_at = datetime.now(timezone.utc)
                        session.add(est)

                    session.add(Movimentacao(
                        produto_id=prod_db.id,
                        unidade=unidade,
                        quantidade=qtd_int,
                        tipo="abastecimento",
                        responsavel=responsavel,
                        observacao=f"Importado via XML: {file.filename}",
                        created_at=datetime.now(timezone.utc)
                    ))

                created_products.append({
                    "id": prod_db.id,
                    "nome": prod_db.nome,
                    "sku": prod_db.sku,
                    "quantidade_adicionada": qtd_int
                })
                imported_count += 1

    await session.commit()
    return {
        "status": "success",
        "imported_count": imported_count,
        "categoria_utilizada": final_categoria_nome,
        "produtos": created_products
    }

@router.post("/importar-json", dependencies=[Depends(verify_admin)])
async def importar_json(
    payload: ImportacaoJsonPayload,
    session: AsyncSession = Depends(get_session)
):
    from app.models import Fornecedor
    imported_count = 0
    created_products = []
    resolved_categories = {}

    # 1. Tratar Fornecedor
    fornecedor_id = None
    if payload.fornecedor_nome:
        forn_nome = payload.fornecedor_nome.strip()
        forn_cnpj = payload.fornecedor_cnpj.strip() if payload.fornecedor_cnpj else None
        
        forn_db = None
        if forn_cnpj:
            stmt_forn = select(Fornecedor).where(Fornecedor.cnpj == forn_cnpj)
            forn_db = (await session.execute(stmt_forn)).scalar_one_or_none()
            
        if not forn_db:
            stmt_forn = select(Fornecedor).where(Fornecedor.nome == forn_nome)
            forn_db = (await session.execute(stmt_forn)).scalar_one_or_none()
            
        if not forn_db:
            forn_db = Fornecedor(nome=forn_nome, cnpj=forn_cnpj, ativo=True)
            session.add(forn_db)
            await session.flush()
            
        fornecedor_id = forn_db.id

    for item in payload.itens:
        final_categoria_id = None
        final_categoria_nome = "Importado"

        if item.nova_categoria_nome:
            cat_name = item.nova_categoria_nome.strip()
            if cat_name in resolved_categories:
                final_categoria_id, final_categoria_nome = resolved_categories[cat_name]
            else:
                stmt = select(Categoria).where(Categoria.nome == cat_name)
                existing_cat = (await session.execute(stmt)).scalar_one_or_none()
                if existing_cat:
                    final_categoria_id = existing_cat.id
                    final_categoria_nome = existing_cat.nome
                else:
                    new_cat = Categoria(nome=cat_name)
                    session.add(new_cat)
                    await session.flush()
                    final_categoria_id = new_cat.id
                    final_categoria_nome = new_cat.nome
                resolved_categories[cat_name] = (final_categoria_id, final_categoria_nome)
        elif item.categoria_id:
            cat_id = item.categoria_id
            if cat_id in resolved_categories:
                final_categoria_id, final_categoria_nome = resolved_categories[cat_id]
            else:
                cat = (await session.execute(select(Categoria).where(Categoria.id == cat_id))).scalar_one_or_none()
                if cat:
                    final_categoria_id = cat.id
                    final_categoria_nome = cat.nome
                    resolved_categories[cat_id] = (final_categoria_id, final_categoria_nome)

        stmt_prod = select(Produto).where(Produto.nome == item.nome)
        prod_db = (await session.execute(stmt_prod)).scalar_one_or_none()

        if not prod_db:
            sku_gerado = gerar_sku(item.nome, final_categoria_nome)
            prod_db = Produto(
                nome=item.nome,
                categoria=final_categoria_nome,
                categoria_id=final_categoria_id,
                sku=sku_gerado,
                unidade_medida=item.unidade_medida,
                estoque_minimo=item.estoque_minimo,
                preco_custo=item.preco_custo,
                preco_venda=item.preco_venda,
                fornecedor_id=fornecedor_id,
                ativo=True,
                created_at=datetime.now(timezone.utc)
            )
            session.add(prod_db)
            await session.flush()
        else:
            if final_categoria_id is not None:
                prod_db.categoria_id = final_categoria_id
                prod_db.categoria = final_categoria_nome
            if item.preco_custo is not None:
                prod_db.preco_custo = item.preco_custo
            if item.preco_venda is not None:
                prod_db.preco_venda = item.preco_venda
            if fornecedor_id is not None:
                prod_db.fornecedor_id = fornecedor_id
            session.add(prod_db)
            await session.flush()

        if item.quantidade > 0:
            lote_val = item.lote.strip() if (item.lote and item.lote.strip()) else None
            validade_val = None
            if item.data_validade:
                try:
                    validade_val = datetime.strptime(item.data_validade, "%Y-%m-%d").replace(tzinfo=timezone.utc)
                except ValueError:
                    validade_val = None
                    
            stmt_est = select(Estoque).where(
                Estoque.produto_id == prod_db.id, 
                Estoque.unidade == payload.unidade,
                Estoque.lote == lote_val,
                Estoque.data_validade == validade_val
            ).with_for_update()
            
            est = (await session.execute(stmt_est)).scalar_one_or_none()
            if not est:
                est = Estoque(
                    produto_id=prod_db.id,
                    unidade=payload.unidade,
                    quantidade_atual=item.quantidade,
                    lote=lote_val,
                    data_validade=validade_val,
                    updated_at=datetime.now(timezone.utc)
                )
            else:
                est.quantidade_atual += item.quantidade
                est.updated_at = datetime.now(timezone.utc)
            session.add(est)

            session.add(Movimentacao(
                produto_id=prod_db.id,
                unidade=payload.unidade,
                quantidade=item.quantidade,
                tipo="abastecimento",
                responsavel=payload.responsavel,
                observacao="Importado e classificado via XML",
                lote=lote_val,
                data_validade=validade_val,
                created_at=datetime.now(timezone.utc)
            ))

        created_products.append({
            "id": prod_db.id,
            "nome": prod_db.nome,
            "sku": prod_db.sku,
            "quantidade_adicionada": item.quantidade,
            "categoria": final_categoria_nome
        })
        imported_count += 1

    await session.commit()
    await manager.broadcast({"type": "estoque_updated"})
    return {
        "status": "success",
        "imported_count": imported_count,
        "produtos": created_products
    }

@router.put("/{produto_id}", dependencies=[Depends(verify_admin)])
async def atualizar_produto(produto_id: int, payload: ProdutoCreatePayload, session: AsyncSession = Depends(get_session)):
    prod = (await session.execute(select(Produto).where(Produto.id == produto_id))).scalar_one_or_none()
    if not prod: raise HTTPException(status_code=404, detail="Produto não encontrado.")
    
    nome_categoria = payload.categoria
    if payload.categoria_id and not nome_categoria:
        cat = (await session.execute(select(Categoria).where(Categoria.id == payload.categoria_id))).scalar_one_or_none()
        if cat:
            nome_categoria = cat.nome

    prod.nome = payload.nome
    prod.categoria = nome_categoria
    prod.categoria_id = payload.categoria_id
    prod.unidade_medida = payload.unidade_medida
    prod.estoque_minimo = payload.estoque_minimo
    prod.preco_custo = payload.preco_custo
    prod.preco_venda = payload.preco_venda
    prod.fornecedor_id = payload.fornecedor_id
    
    session.add(prod)
    await session.commit()
    await session.refresh(prod)
    await manager.broadcast({"type": "estoque_updated"})
    return prod

@router.delete("/{produto_id}", dependencies=[Depends(verify_admin)])
async def deletar_produto(produto_id: int, session: AsyncSession = Depends(get_session)):
    prod = (await session.execute(select(Produto).where(Produto.id == produto_id))).scalar_one_or_none()
    if not prod: raise HTTPException(status_code=404, detail="Produto não encontrado.")
    
    prod.ativo = False
    session.add(prod)
    await session.commit()
    await manager.broadcast({"type": "estoque_updated"})
    return {"status": "success"}
