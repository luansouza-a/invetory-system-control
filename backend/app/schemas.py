from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict

TEXT_REGEX = r"^[\w\s\-\.áéíóúãõâêôçÁÉÍÓÚÃÕÂÊÔÇ]+$"

class CategoriaCreatePayload(BaseModel):
    nome: str = Field(..., min_length=2, max_length=100, pattern=TEXT_REGEX)

class FornecedorCreatePayload(BaseModel):
    model_config = ConfigDict(extra="forbid")
    nome: str = Field(..., min_length=2, max_length=150, pattern=TEXT_REGEX)
    cnpj: Optional[str] = Field(None, max_length=20)
    telefone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=100)

class FornecedorResponse(BaseModel):
    id: int
    nome: str
    cnpj: Optional[str] = None
    telefone: Optional[str] = None
    email: Optional[str] = None
    ativo: bool
    created_at: datetime

class ProdutoCreatePayload(BaseModel):
    model_config = ConfigDict(extra="forbid")
    nome: str = Field(..., min_length=2, max_length=100, pattern=TEXT_REGEX)
    categoria: str = Field(..., max_length=50, pattern=TEXT_REGEX)
    categoria_id: Optional[int] = Field(None)
    unidade_medida: str = Field(..., min_length=1, max_length=20, pattern=TEXT_REGEX)
    estoque_minimo: int = Field(default=0, ge=0)
    preco_custo: Optional[float] = Field(None, ge=0.0)
    preco_venda: Optional[float] = Field(None, ge=0.0)
    fornecedor_id: Optional[int] = Field(None)

class UsuarioCreatePayload(BaseModel):
    model_config = ConfigDict(extra="forbid")
    nome: str = Field(..., min_length=2, max_length=100, pattern=TEXT_REGEX)
    cargo: str = Field(default="Colaborador", max_length=100, pattern=TEXT_REGEX)

class UsuarioUpdatePayload(BaseModel):
    model_config = ConfigDict(extra="forbid")
    nome: Optional[str] = Field(None, min_length=2, max_length=100, pattern=TEXT_REGEX)
    cargo: Optional[str] = Field(None, max_length=100, pattern=TEXT_REGEX)
    ativo: Optional[bool] = Field(None)

class UsuarioResponse(BaseModel):
    id: int
    nome: str
    cargo: str
    qr_token: Optional[str] = None
    qr_revoked: bool
    ativo: bool
    created_at: datetime

class QrLoginPayload(BaseModel):
    qr_token: str

class SupervisorLoginPayload(BaseModel):
    pin: str = Field(..., min_length=6, max_length=6)

class MovimentacaoPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")
    produto_id: int = Field(...)
    unidade: str = Field(..., max_length=50, pattern=TEXT_REGEX)
    quantidade: int = Field(..., gt=0)
    tipo: str = Field(..., pattern=r"^(retirada|abastecimento)$")
    responsavel: str = Field(..., max_length=100, pattern=TEXT_REGEX)
    usuario_id: Optional[int] = Field(None)
    observacao: Optional[str] = Field(None, max_length=500)
    lote: Optional[str] = Field(None, max_length=50)
    data_validade: Optional[str] = Field(None) # no formato YYYY-MM-DD

class ItemImportacao(BaseModel):
    nome: str
    unidade_medida: str
    quantidade: int
    categoria_id: Optional[int] = None
    nova_categoria_nome: Optional[str] = None
    estoque_minimo: Optional[int] = 5
    preco_custo: Optional[float] = None
    preco_venda: Optional[float] = None
    lote: Optional[str] = None
    data_validade: Optional[str] = None

class ImportacaoJsonPayload(BaseModel):
    unidade: str
    responsavel: str
    itens: List[ItemImportacao]
    fornecedor_nome: Optional[str] = None
    fornecedor_cnpj: Optional[str] = None

class QrcodeLoginResponse(BaseModel):
    token: str
    user: UsuarioResponse
