import asyncio
import os
from dotenv import load_dotenv
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

# Carregar variáveis de ambiente
load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError(
        "Variável de ambiente DATABASE_URL não definida. "
        "Exemplo: DATABASE_URL=postgresql+asyncpg://user:senha@127.0.0.1:5432/almoxarifado"
    )

async def run_step(engine, step_desc, sql_queries):
    print(f"\n--- {step_desc} ---")
    try:
        async with engine.begin() as conn:
            for query in sql_queries:
                await conn.execute(text(query))
        print("Sucesso!")
    except Exception as e:
        print(f"Ignorado/Aviso: {e}")

async def run_migration():
    print(f"Conectando ao banco de dados em: {DATABASE_URL}")
    engine = create_async_engine(DATABASE_URL, echo=True)
    
    await run_step(
        engine,
        "1. Adicionando coluna 'cargo' se não existir",
        ["ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS cargo VARCHAR(255) DEFAULT 'Colaborador';"]
    )
    
    await run_step(
        engine,
        "2. Tornando a coluna 'email' opcional (DROP NOT NULL)",
        ["ALTER TABLE usuarios ALTER COLUMN email DROP NOT NULL;"]
    )
    
    await run_step(
        engine,
        "3. Removendo restrição UNIQUE da coluna 'email' se existir",
        [
            "ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS usuarios_email_key;",
            "DROP INDEX IF EXISTS ix_usuarios_email;"
        ]
    )
    
    await run_step(
        engine,
        "4. Criando índice não-único para o email",
        ["CREATE INDEX IF NOT EXISTS ix_usuarios_email ON usuarios (email);"]
    )
    
    await run_step(
        engine,
        "5. Populando cargos padrão baseados nos nomes cadastrados",
        [
            "UPDATE usuarios SET cargo = 'Médica' WHERE nome LIKE 'Dra.%';",
            "UPDATE usuarios SET cargo = 'Médico' WHERE nome LIKE 'Dr.%';",
            "UPDATE usuarios SET cargo = 'Enfermeira' WHERE nome LIKE 'Enf. Ana%';",
            "UPDATE usuarios SET cargo = 'Enfermeiro' WHERE nome LIKE 'Enf. Carlos%';",
            "UPDATE usuarios SET cargo = 'Supervisor' WHERE nome LIKE 'Supervisor%';"
        ]
    )

    await run_step(
        engine,
        "6. Criando tabela 'fornecedores' se não existir",
        [
            """
            CREATE TABLE IF NOT EXISTS fornecedores (
                id SERIAL PRIMARY KEY,
                nome VARCHAR(255) NOT NULL,
                cnpj VARCHAR(20) UNIQUE,
                telefone VARCHAR(20),
                email VARCHAR(100),
                ativo BOOLEAN NOT NULL DEFAULT TRUE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
            );
            """,
            "CREATE INDEX IF NOT EXISTS ix_fornecedores_nome ON fornecedores (nome);",
            "CREATE INDEX IF NOT EXISTS ix_fornecedores_cnpj ON fornecedores (cnpj);"
        ]
    )

    await run_step(
        engine,
        "7. Adicionando novas colunas na tabela 'produtos' se não existirem",
        [
            "ALTER TABLE produtos ADD COLUMN IF NOT EXISTS preco_custo DOUBLE PRECISION;",
            "ALTER TABLE produtos ADD COLUMN IF NOT EXISTS preco_venda DOUBLE PRECISION;",
            "ALTER TABLE produtos ADD COLUMN IF NOT EXISTS fornecedor_id INTEGER;",
            "ALTER TABLE produtos ADD CONSTRAINT fk_produtos_fornecedores FOREIGN KEY (fornecedor_id) REFERENCES fornecedores(id) ON DELETE SET NULL;"
        ]
    )

    await run_step(
        engine,
        "8. Adicionando colunas de lote e validade na tabela 'estoques' se não existirem",
        [
            "ALTER TABLE estoques ADD COLUMN IF NOT EXISTS lote VARCHAR(255);",
            "ALTER TABLE estoques ADD COLUMN IF NOT EXISTS data_validade TIMESTAMP WITH TIME ZONE;",
            "CREATE INDEX IF NOT EXISTS ix_estoques_lote ON estoques (lote);"
        ]
    )

    await run_step(
        engine,
        "9. Adicionando colunas de lote e validade na tabela 'movimentacoes' se não existirem",
        [
            "ALTER TABLE movimentacoes ADD COLUMN IF NOT EXISTS lote VARCHAR(255);",
            "ALTER TABLE movimentacoes ADD COLUMN IF NOT EXISTS data_validade TIMESTAMP WITH TIME ZONE;",
            "CREATE INDEX IF NOT EXISTS ix_movimentacoes_lote ON movimentacoes (lote);"
        ]
    )

    print("\nMigração do Banco de Dados Concluída!")

if __name__ == "__main__":
    asyncio.run(run_migration())
