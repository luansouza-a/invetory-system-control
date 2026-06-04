from datetime import datetime, timezone
from typing import List, Optional
from sqlmodel import Field, Relationship, SQLModel, Column, DateTime

class Usuario(SQLModel, table=True):
    __tablename__ = "usuarios"

    id: Optional[int] = Field(default=None, primary_key=True)
    nome: str = Field(nullable=False, index=True)
    cargo: str = Field(default="Colaborador", nullable=False, index=True)
    qr_token: str = Field(nullable=False, unique=True, index=True)
    qr_revoked: bool = Field(default=False, nullable=False)
    ativo: bool = Field(default=True, nullable=False)
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        sa_column=Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    )
    updated_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        sa_column=Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    )

    # Relacionamento: Um usuário pode realizar múltiplas movimentações de estoque
    movimentacoes: List["Movimentacao"] = Relationship(back_populates="usuario")


class Categoria(SQLModel, table=True):
    __tablename__ = "categorias"

    id: Optional[int] = Field(default=None, primary_key=True)
    nome: str = Field(nullable=False, unique=True, index=True)
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        sa_column=Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    )

    # Relacionamento
    produtos: List["Produto"] = Relationship(back_populates="categoria_rel")


class Fornecedor(SQLModel, table=True):
    __tablename__ = "fornecedores"

    id: Optional[int] = Field(default=None, primary_key=True)
    nome: str = Field(nullable=False, index=True)
    cnpj: Optional[str] = Field(default=None, unique=True, index=True)
    telefone: Optional[str] = Field(default=None)
    email: Optional[str] = Field(default=None)
    ativo: bool = Field(default=True, nullable=False)
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        sa_column=Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    )

    # Relacionamento: Um fornecedor pode fornecer múltiplos produtos
    produtos: List["Produto"] = Relationship(back_populates="fornecedor")


class Produto(SQLModel, table=True):
    __tablename__ = "produtos"

    id: Optional[int] = Field(default=None, primary_key=True)
    nome: str = Field(nullable=False, index=True)
    categoria: str = Field(nullable=False, index=True) # Mantido para compatibilidade rápida
    categoria_id: Optional[int] = Field(default=None, foreign_key="categorias.id", nullable=True)
    sku: Optional[str] = Field(default=None, unique=True, index=True)
    unidade_medida: str = Field(nullable=False)
    estoque_minimo: int = Field(default=0, nullable=False)
    preco_custo: Optional[float] = Field(default=None, nullable=True)
    preco_venda: Optional[float] = Field(default=None, nullable=True)
    fornecedor_id: Optional[int] = Field(default=None, foreign_key="fornecedores.id", nullable=True)
    ativo: bool = Field(default=True, nullable=False)
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        sa_column=Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    )

    # Relacionamentos
    estoques: List["Estoque"] = Relationship(back_populates="produto")
    movimentacoes: List["Movimentacao"] = Relationship(back_populates="produto")
    categoria_rel: Optional[Categoria] = Relationship(back_populates="produtos")
    fornecedor: Optional[Fornecedor] = Relationship(back_populates="produtos")


class Estoque(SQLModel, table=True):
    __tablename__ = "estoques"

    id: Optional[int] = Field(default=None, primary_key=True)
    produto_id: int = Field(foreign_key="produtos.id", nullable=False, index=True)
    unidade: str = Field(nullable=False, index=True)
    quantidade_atual: int = Field(default=0, nullable=False)
    lote: Optional[str] = Field(default=None, index=True, nullable=True)
    data_validade: Optional[datetime] = Field(
        default=None,
        sa_column=Column(DateTime(timezone=True), nullable=True)
    )
    updated_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        sa_column=Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    )

    # Relacionamento
    produto: Produto = Relationship(back_populates="estoques")


class Movimentacao(SQLModel, table=True):
    __tablename__ = "movimentacoes"

    id: Optional[int] = Field(default=None, primary_key=True)
    produto_id: int = Field(foreign_key="produtos.id", nullable=False, index=True)
    unidade: str = Field(nullable=False, index=True)
    quantidade: int = Field(nullable=False)
    tipo: str = Field(nullable=False) # retirada, abastecimento
    responsavel: str = Field(nullable=False, index=True)
    usuario_id: Optional[int] = Field(default=None, foreign_key="usuarios.id", nullable=True)
    observacao: Optional[str] = Field(default=None, max_length=500)
    lote: Optional[str] = Field(default=None, index=True, nullable=True)
    data_validade: Optional[datetime] = Field(
        default=None,
        sa_column=Column(DateTime(timezone=True), nullable=True)
    )
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        sa_column=Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    )

    # Relacionamentos
    produto: Produto = Relationship(back_populates="movimentacoes")
    usuario: Optional[Usuario] = Relationship(back_populates="movimentacoes")


class LogEvento(SQLModel, table=True):
    __tablename__ = "logs_eventos"

    id: Optional[int] = Field(default=None, primary_key=True)
    usuario: str = Field(nullable=False, index=True)
    evento: str = Field(nullable=False, index=True) # LOGIN_QR, LOGOUT_AUTO, AUTH_FAILED, QR_REGENERATED, RETIRADA_REALIZADA
    ip: str = Field(nullable=False)
    device: str = Field(default="Totem Principal", nullable=False)
    timestamp: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
        sa_column=Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    )
