import pytest
import os
from app.models import Usuario, Produto, Estoque
from unittest.mock import MagicMock

# Segredo de teste lido do ambiente (sem valor real hardcoded)
TEST_ADMIN_SECRET = os.getenv("TEST_ADMIN_SECRET", "test-admin-secret-dev")

# ==========================================
# TESTES DE PRODUTOS
# ==========================================

def test_listar_produtos_vazio(client, mock_session):
    """Testa se a listagem de produtos retorna lista vazia quando não há dados"""
    response = client.get("/api/produtos")
    assert response.status_code == 200
    assert response.json() == []

def test_criar_produto_sucesso(client, mock_session, admin_headers):
    """Testa a criação de um novo produto via API"""
    payload = {
        "nome": "Luva de Procedimento",
        "categoria": "EPI",
        "unidade_medida": "CX",
        "estoque_minimo": 15
    }
    
    response = client.post("/api/produtos", json=payload, headers=admin_headers)
    
    assert response.status_code == 201
    data = response.json()
    assert data["nome"] == "Luva de Procedimento"
    assert data["categoria"] == "EPI"
    assert mock_session.add.call_count >= 1
    assert mock_session.commit.call_count >= 1

def test_criar_produto_validacao_erro(client, mock_session, admin_headers):
    """Testa se a API valida campos obrigatórios e tamanhos mínimos"""
    payload = {
        "nome": "A", # Menor que o min_length=2
        "categoria": "EPI",
        "unidade_medida": "" # Vazio
    }
    response = client.post("/api/produtos", json=payload, headers=admin_headers)
    assert response.status_code == 422


# ==========================================
# TESTES DE USUÁRIOS (COLABORADORES)
# ==========================================

def test_listar_usuarios_ativos(client, mock_session):
    """Testa se a listagem de usuários retorna apenas os ativos por padrão"""
    response = client.get("/api/usuarios")
    assert response.status_code == 200
    assert isinstance(response.json(), list)

def test_criar_usuario_sucesso(client, mock_session, admin_headers):
    """Testa o cadastro de um novo colaborador"""
    payload = {
        "nome": "Dr. Lucas Lima",
        "cargo": "Fisioterapeuta"
    }
    
    response = client.post("/api/usuarios", json=payload, headers=admin_headers)
    
    assert response.status_code == 200
    data = response.json()
    assert data["nome"] == "Dr. Lucas Lima"
    assert data["cargo"] == "Fisioterapeuta"
    assert mock_session.commit.call_count >= 1

def test_criar_usuario_nome_curto_erro(client, mock_session, admin_headers):
    """Testa se a API valida nome muito curto (min_length=2)"""
    payload = {
        "nome": "A",
        "cargo": "Fisioterapeuta"
    }
    
    response = client.post("/api/usuarios", json=payload, headers=admin_headers)
    
    assert response.status_code == 422


# ==========================================
# TESTES DE MOVIMENTAÇÃO E ESTOQUE
# ==========================================

def test_lancar_movimentacao_abastecimento_sucesso(client, mock_session):
    """Testa a entrada de estoque de um produto"""
    payload = {
        "produto_id": 1,
        "unidade": "Totem Principal",
        "quantidade": 50,
        "tipo": "abastecimento",
        "responsavel": "Admin"
    }
    
    # Mock de busca do estoque atual
    estoque = Estoque(id=1, produto_id=1, unidade="Totem Principal", quantidade_atual=10)
    
    mock_execute_result = MagicMock()
    mock_execute_result.scalar_one_or_none.return_value = estoque
    mock_session.execute.return_value = mock_execute_result

    response = client.post("/api/movimentacoes", json=payload)
    
    assert response.status_code == 200
    assert response.json()["sucesso"] is True
    assert response.json()["saldo"] == 60 # 10 + 50

def test_lancar_movimentacao_retirada_estoque_insuficiente(client, mock_session):
    """Testa se a API bloqueia retirada maior que o saldo atual"""
    payload = {
        "produto_id": 1,
        "unidade": "Totem Principal",
        "quantidade": 100,
        "tipo": "retirada",
        "responsavel": "Dr. Silva"
    }
    
    estoque = Estoque(id=1, produto_id=1, unidade="Totem Principal", quantidade_atual=30)
    
    mock_execute_result = MagicMock()
    mock_execute_result.scalar_one_or_none.return_value = estoque
    mock_session.execute.return_value = mock_execute_result

    response = client.post("/api/movimentacoes", json=payload)
    
    assert response.status_code == 400
    assert "Saldo insuficiente." in response.json()["detail"]

def test_ver_estoque_consolidado(client, mock_session):
    """Testa a listagem geral de saldos"""
    response = client.get("/api/estoque")
    assert response.status_code == 200
    assert isinstance(response.json(), list)

def test_health_check(client):
    """Testa se a API está online"""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "online"
