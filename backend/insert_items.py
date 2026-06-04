import asyncio
from sqlmodel import select
from app.database import async_session
from app.models import Categoria, Produto, Estoque

items = [
    ("Açúcar 1kg", "Cozinha", "UN"),
    ("Margarina 500g", "Cozinha", "UN"),
    ("Café 250g", "Cozinha", "UN"),
    ("Chá", "Cozinha", "UN"),
    ("Adoçante", "Cozinha", "UN"),
    ("Rapadura 300g", "Cozinha", "UN"),
    ("Bolacha Cream Cracker", "Cozinha", "UN"),
    ("Sal 1kg", "Cozinha", "UN"),
    ("Copo Descartável 180ml", "Cozinha", "UN"),
    ("Copo para Café", "Cozinha", "UN"),
    ("Guardanapo", "Cozinha", "UN"),
    ("Palitos", "Cozinha", "UN"),
    ("Limpa Vidro", "Limpeza", "UN"),
    ("Multiuso Desengordurante", "Limpeza", "UN"),
    ("Amaciante Concentrado", "Limpeza", "UN"),
    ("Sabão Ypê", "Limpeza", "UN"),
    ("Sabão em Pó", "Limpeza", "UN"),
    ("Lustra Móveis", "Limpeza", "UN"),
    ("Odorizador de Ambiente", "Limpeza", "UN"),
    ("Pastilha Sanitária", "Limpeza", "UN"),
    ("Sabonete Líquido", "Limpeza", "UN"),
    ("Água Sanitária", "Limpeza", "UN"),
    ("Desinfetante", "Limpeza", "UN"),
    ("Limpa Piso", "Limpeza", "UN"),
    ("Detergente", "Limpeza", "UN"),
    ("Papel Toalha", "Limpeza", "UN"),
    ("Papel Toalha Interfolhado", "Limpeza", "UN"),
    ("Papel Higiênico", "Limpeza", "UN"),
    ("Saco de Lixo", "Limpeza", "UN"),
    ("Álcool", "Limpeza", "UN"),
    ("Esponja", "Utensílios", "UN"),
    ("Bombril", "Utensílios", "UN"),
    ("Rodo", "Utensílios", "UN"),
    ("Vassoura", "Utensílios", "UN"),
    ("Pá", "Utensílios", "UN"),
    ("Luva de Limpeza M", "Utensílios", "UN"),
    ("Luva P", "Clínico", "UN"),
    ("Luva M", "Clínico", "UN"),
    ("Luva G", "Clínico", "UN"),
    ("Abaixador de Língua", "Clínico", "UN"),
    ("Algodão", "Clínico", "UN"),
    ("Máscara Descartável", "Clínico", "UN"),
    ("Cotonete", "Clínico", "UN"),
    ("Lençol Hospitalar", "Clínico", "UN"),
    ("Gazes", "Clínico", "UN"),
    ("Coletor Perfurocortante", "Descarte Hospitalar", "UN"),
    ("Saco Hospitalar", "Descarte Hospitalar", "UN"),
]

async def seed():
    async with async_session() as session:
        # Create categories first
        cats = set([i[1] for i in items])
        cat_map = {}
        for c in cats:
            res = await session.execute(select(Categoria).where(Categoria.nome == c))
            cat = res.scalars().first()
            if not cat:
                cat = Categoria(nome=c)
                session.add(cat)
                await session.flush()
            cat_map[c] = cat.id
            
        for nome, cat_nome, un in items:
            # Check if product exists
            res = await session.execute(select(Produto).where(Produto.nome == nome))
            prod = res.scalars().first()
            if not prod:
                prod = Produto(
                    nome=nome,
                    categoria=cat_nome,
                    categoria_id=cat_map[cat_nome],
                    unidade_medida=un,
                    estoque_minimo=0
                )
                session.add(prod)
                await session.flush()
                
                # Add default inventory
                estoque = Estoque(produto_id=prod.id, unidade="Totem Principal", quantidade_atual=10)
                session.add(estoque)

        await session.commit()
        print("Done seeding items!")

if __name__ == "__main__":
    asyncio.run(seed())
