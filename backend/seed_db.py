import asyncio
from datetime import datetime, timedelta, timezone
from sqlmodel import select, text
from app.database import async_session, init_db
from app.models import Usuario, Categoria, Fornecedor, Produto, Estoque, Movimentacao, LogEvento

async def seed():
    print("Resetando e semeando o banco de dados...")
    
    # 1. Garantir que as tabelas existem
    await init_db()
    
    async with async_session() as session:
        # 2. Limpar todas as tabelas (CASCADE reinicia IDs no PostgreSQL)
        print("Limpando dados antigos...")
        tabelas = ["logs_eventos", "movimentacoes", "estoques", "produtos", "fornecedores", "categorias", "usuarios"]
        for tab in tabelas:
            await session.execute(text(f"TRUNCATE TABLE {tab} RESTART IDENTITY CASCADE;"))
        await session.commit()
        
        print("Semeando novos dados mockados...")
        
        # 3. Criar Usuários
        usuarios = [
            Usuario(nome="Carlos Mendes", cargo="Supervisor", qr_token="TOKEN-SUP-01", ativo=True),
            Usuario(nome="Ana Paula Lima", cargo="Enfermeira", qr_token="TOKEN-ENF-01", ativo=True),
            Usuario(nome="Roberto Silva", cargo="Técnico", qr_token="TOKEN-TEC-01", ativo=True),
            Usuario(nome="Beatriz Santos", cargo="Operadora", qr_token="TOKEN-OP-01", ativo=True),
        ]
        session.add_all(usuarios)
        await session.flush()
        
        # 4. Criar Fornecedores
        fornecedores = [
            Fornecedor(nome="Distribuidora MedSupply", cnpj="11.222.333/0001-44", telefone="(11) 98888-7777", email="vendas@medsupply.com", ativo=True),
            Fornecedor(nome="Limpeza Total Ltda", cnpj="22.333.444/0001-55", telefone="(11) 97777-6666", email="contato@limpezatotal.com", ativo=True),
            Fornecedor(nome="Distribuidora Geral de Insumos", cnpj="33.444.555/0001-66", telefone="(11) 96666-5555", email="comercial@disginsumos.com", ativo=True),
        ]
        session.add_all(fornecedores)
        await session.flush()
        
        # 5. Criar Categorias
        categorias = [
            Categoria(nome="Clínico"),
            Categoria(nome="Limpeza"),
            Categoria(nome="Cozinha"),
        ]
        session.add_all(categorias)
        await session.flush()
        
        # Mapeamento rápido de IDs
        med_exp_id = fornecedores[0].id
        limp_cia_id = fornecedores[1].id
        econ_ali_id = fornecedores[2].id
        
        cat_clinico_id = categorias[0].id
        cat_limpeza_id = categorias[1].id
        cat_cozinha_id = categorias[2].id
        
        # 6. Criar Produtos com preços e fornecedor padrão
        produtos = [
            # Clínico
            Produto(
                nome="Luva de Procedimento M",
                categoria="Clínico",
                categoria_id=cat_clinico_id,
                sku="CLI-LUV-0001",
                unidade_medida="CX",
                estoque_minimo=10,
                preco_custo=25.00,
                preco_venda=0.00,
                fornecedor_id=med_exp_id,
                ativo=True
            ),
            Produto(
                nome="Seringa Descartável 10ml",
                categoria="Clínico",
                categoria_id=cat_clinico_id,
                sku="CLI-SER-0002",
                unidade_medida="UN",
                estoque_minimo=100,
                preco_custo=1.50,
                preco_venda=0.00,
                fornecedor_id=med_exp_id,
                ativo=True
            ),
            # Limpeza
            Produto(
                nome="Álcool em Gel 70%",
                categoria="Limpeza",
                categoria_id=cat_limpeza_id,
                sku="LIM-ALC-0001",
                unidade_medida="UN",
                estoque_minimo=15,
                preco_custo=8.50,
                preco_venda=0.00,
                fornecedor_id=limp_cia_id,
                ativo=True
            ),
            # Cozinha
            Produto(
                nome="Café Tradicional 250g",
                categoria="Cozinha",
                categoria_id=cat_cozinha_id,
                sku="COZ-CAF-0001",
                unidade_medida="UN",
                estoque_minimo=8,
                preco_custo=7.20,
                preco_venda=0.00,
                fornecedor_id=econ_ali_id,
                ativo=True
            ),
            Produto(
                nome="Copo Descartável 180ml",
                categoria="Cozinha",
                categoria_id=cat_cozinha_id,
                sku="COZ-COP-0002",
                unidade_medida="CX",
                estoque_minimo=5,
                preco_custo=45.00,
                preco_venda=0.00,
                fornecedor_id=econ_ali_id,
                ativo=True
            ),
        ]
        session.add_all(produtos)
        await session.flush()
        
        # Mapeamento rápido de IDs dos produtos
        p_luva_id = produtos[0].id
        p_seringa_id = produtos[1].id
        p_alcool_id = produtos[2].id
        p_cafe_id = produtos[3].id
        p_copo_id = produtos[4].id
        
        # Datas de referência baseadas na hora atual
        agora = datetime.now(timezone.utc)
        
        # 7. Criar Estoques por Lote e Validade
        estoques = [
            # Luva de Procedimento M (Min: 10, Total: 36 CX)
            # Lote 1: Vencido há 15 dias
            Estoque(
                produto_id=p_luva_id,
                unidade="Totem Principal",
                quantidade_atual=4,
                lote="L-VENC-01",
                data_validade=agora - timedelta(days=15),
                updated_at=agora
            ),
            # Lote 2: Vence em 15 dias (Crítico)
            Estoque(
                produto_id=p_luva_id,
                unidade="Totem Principal",
                quantidade_atual=12,
                lote="L-URG-02",
                data_validade=agora + timedelta(days=15),
                updated_at=agora
            ),
            # Lote 3: Vence em 180 dias (OK)
            Estoque(
                produto_id=p_luva_id,
                unidade="Totem Principal",
                quantidade_atual=20,
                lote="L-OK-03",
                data_validade=agora + timedelta(days=180),
                updated_at=agora
            ),
            
            # Seringa Descartável 10ml (Min: 100, Total: 120 UN)
            # Lote 1: Vence em 45 dias (Alerta Amarelo)
            Estoque(
                produto_id=p_seringa_id,
                unidade="Totem Principal",
                quantidade_atual=40,
                lote="SR-45D",
                data_validade=agora + timedelta(days=45),
                updated_at=agora
            ),
            # Lote 2: Vence em 365 dias
            Estoque(
                produto_id=p_seringa_id,
                unidade="Totem Principal",
                quantidade_atual=80,
                lote="SR-365D",
                data_validade=agora + timedelta(days=365),
                updated_at=agora
            ),
            
            # Álcool em Gel 70% (Min: 15, Total: 13 UN - Abaixo do Mínimo!)
            # Lote 1: Vence em 10 dias (Crítico)
            Estoque(
                produto_id=p_alcool_id,
                unidade="Totem Principal",
                quantidade_atual=3,
                lote="ALC-10D",
                data_validade=agora + timedelta(days=10),
                updated_at=agora
            ),
            # Lote 2: Vence em 400 dias
            Estoque(
                produto_id=p_alcool_id,
                unidade="Totem Principal",
                quantidade_atual=10,
                lote="ALC-400D",
                data_validade=agora + timedelta(days=400),
                updated_at=agora
            ),
            
            # Café Tradicional 250g (Min: 8, Total: 19 UN)
            # Lote 1: Vence em 20 dias (Crítico)
            Estoque(
                produto_id=p_cafe_id,
                unidade="Totem Principal",
                quantidade_atual=4,
                lote="CAF-20D",
                data_validade=agora + timedelta(days=20),
                updated_at=agora
            ),
            # Lote 2: Vence em 250 dias
            Estoque(
                produto_id=p_cafe_id,
                unidade="Totem Principal",
                quantidade_atual=15,
                lote="CAF-250D",
                data_validade=agora + timedelta(days=250),
                updated_at=agora
            ),
            
            # Copo Descartável 180ml (Min: 5, Total: 2 CX - Abaixo do Mínimo!)
            # Lote 1: Vence em 500 dias
            Estoque(
                produto_id=p_copo_id,
                unidade="Totem Principal",
                quantidade_atual=2,
                lote="COP-500D",
                data_validade=agora + timedelta(days=500),
                updated_at=agora
            ),
        ]
        session.add_all(estoques)
        await session.flush()
        
        # 8. Criar Histórico de Movimentações para Gráficos/Relatórios
        # Vamos criar os abastecimentos iniciais (entradas) e algumas retiradas passadas
        movs = [
            # Abastecimentos Iniciais
            Movimentacao(
                produto_id=p_luva_id, unidade="Totem Principal", quantidade=40, tipo="abastecimento",
                responsavel="Carlos Mendes", lote="L-VENC-01", data_validade=agora - timedelta(days=15),
                observacao="Entrada inicial via lote de teste", created_at=agora - timedelta(days=20)
            ),
            Movimentacao(
                produto_id=p_luva_id, unidade="Totem Principal", quantidade=12, tipo="abastecimento",
                responsavel="Carlos Mendes", lote="L-URG-02", data_validade=agora + timedelta(days=15),
                observacao="Entrada inicial via lote urgente", created_at=agora - timedelta(days=10)
            ),
            Movimentacao(
                produto_id=p_luva_id, unidade="Totem Principal", quantidade=20, tipo="abastecimento",
                responsavel="Carlos Mendes", lote="L-OK-03", data_validade=agora + timedelta(days=180),
                observacao="Entrada lote estável", created_at=agora - timedelta(days=5)
            ),
            Movimentacao(
                produto_id=p_seringa_id, unidade="Totem Principal", quantidade=120, tipo="abastecimento",
                responsavel="Carlos Mendes", lote="SR-365D", data_validade=agora + timedelta(days=365),
                observacao="Entrada de seringas", created_at=agora - timedelta(days=8)
            ),
            Movimentacao(
                produto_id=p_alcool_id, unidade="Totem Principal", quantidade=15, tipo="abastecimento",
                responsavel="Carlos Mendes", lote="ALC-400D", data_validade=agora + timedelta(days=400),
                observacao="Entrada álcool em gel", created_at=agora - timedelta(days=12)
            ),
            Movimentacao(
                produto_id=p_cafe_id, unidade="Totem Principal", quantidade=25, tipo="abastecimento",
                responsavel="Carlos Mendes", lote="CAF-250D", data_validade=agora + timedelta(days=250),
                observacao="Compra do mês café", created_at=agora - timedelta(days=14)
            ),
            Movimentacao(
                produto_id=p_copo_id, unidade="Totem Principal", quantidade=5, tipo="abastecimento",
                responsavel="Carlos Mendes", lote="COP-500D", data_validade=agora + timedelta(days=500),
                observacao="Abastecimento copos", created_at=agora - timedelta(days=15)
            ),
            
            # Retiradas Passadas (reduzindo saldos para a quantidade atual de estoque)
            # Para Luva: retiramos 36 do lote L-VENC-01 (deixando 4 de saldo)
            Movimentacao(
                produto_id=p_luva_id, unidade="Totem Principal", quantidade=36, tipo="retirada",
                responsavel="Roberto Silva", lote="L-VENC-01", data_validade=agora - timedelta(days=15),
                usuario_id=usuarios[0].id, observacao="Uso em procedimentos cirúrgicos", created_at=agora - timedelta(days=2)
            ),
            # Para Álcool: retiramos 2
            Movimentacao(
                produto_id=p_alcool_id, unidade="Totem Principal", quantidade=2, tipo="retirada",
                responsavel="Ana Paula Lima", lote="ALC-400D", data_validade=agora + timedelta(days=400),
                usuario_id=usuarios[2].id, observacao="Limpeza e assepsia do totem", created_at=agora - timedelta(days=1)
            ),
            # Para Café: retiramos 6
            Movimentacao(
                produto_id=p_cafe_id, unidade="Totem Principal", quantidade=6, tipo="retirada",
                responsavel="Beatriz Santos", lote="CAF-250D", data_validade=agora + timedelta(days=250),
                usuario_id=usuarios[1].id, observacao="Consumo na copa", created_at=agora - timedelta(days=3)
            ),
            # Para Copo: retiramos 3 (deixando 2)
            Movimentacao(
                produto_id=p_copo_id, unidade="Totem Principal", quantidade=3, tipo="retirada",
                responsavel="Ana Paula Lima", lote="COP-500D", data_validade=agora + timedelta(days=500),
                usuario_id=usuarios[2].id, observacao="Abastecimento de copos da recepção", created_at=agora - timedelta(days=4)
            ),
        ]
        session.add_all(movs)
        await session.flush()
        
        # 9. Criar alguns Logs de Eventos
        logs = [
            LogEvento(usuario="Dr. Roberto Silva", evento="LOGIN_QR", ip="172.18.0.4", device="Totem Principal", timestamp=agora - timedelta(minutes=15)),
            LogEvento(usuario="Dr. Roberto Silva", evento="RETIRADA_REALIZADA", ip="172.18.0.4", device="Totem Principal", timestamp=agora - timedelta(minutes=14)),
            LogEvento(usuario="Enf. Ana Paula", evento="LOGIN_QR", ip="172.18.0.4", device="Totem Principal", timestamp=agora - timedelta(minutes=5)),
        ]
        session.add_all(logs)
        
        await session.commit()
        print("Banco de dados semeado com sucesso com fornecedores, custos, lotes e validades!")

if __name__ == "__main__":
    asyncio.run(seed())
