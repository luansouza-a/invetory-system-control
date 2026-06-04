import asyncio
from sqlmodel import select
from app.database import async_session
from app.models import Produto
import unicodedata

def generate_sku(nome: str, categoria: str, prod_id: int) -> str:
    # Remove acentos
    def normalize_str(s: str):
        return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn')
    
    cat_prefix = normalize_str(categoria)[:3].upper()
    nome_prefix = normalize_str(nome).replace(" ", "")[:3].upper()
    return f"{cat_prefix}-{nome_prefix}-{prod_id:04d}"

async def update_products():
    async with async_session() as session:
        res = await session.execute(select(Produto))
        produtos = res.scalars().all()
        
        for p in produtos:
            # Update SKU se estiver vazio
            if not p.sku:
                p.sku = generate_sku(p.nome, p.categoria, p.id)
            
            # Update estoque_minimo se for 0
            if p.estoque_minimo == 0:
                p.estoque_minimo = 5  # Valor padrão razoável
                
        await session.commit()
        print("Produtos atualizados com sucesso!")

if __name__ == "__main__":
    asyncio.run(update_products())
