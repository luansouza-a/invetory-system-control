import pytest
import os
from unittest.mock import MagicMock
from app.models import Usuario

TEST_ADMIN_SECRET = os.getenv("TEST_ADMIN_SECRET", "test-admin-secret-dev")

def test_login_qrcode_sucesso(client, mock_session):
    """Testa se a API permite fazer login informando um token de QR Code válido"""
    usuario = Usuario(id=1, nome="Dr. Lucas", qr_token="token-valido", qr_revoked=False, ativo=True)
    
    mock_execute_result = MagicMock()
    mock_execute_result.scalar_one_or_none.return_value = usuario
    mock_session.execute.return_value = mock_execute_result

    payload = {
        "qr_token": "token-valido"
    }
    response = client.post("/api/auth/qrcode-login", json=payload)
    
    assert response.status_code == 200
    assert response.json()["user"]["nome"] == "Dr. Lucas"
    assert mock_session.commit.call_count >= 1

def test_login_qrcode_invalido_erro(client, mock_session):
    """Testa se a API impede login com QR Code inválido"""
    mock_execute_result = MagicMock()
    mock_execute_result.scalar_one_or_none.return_value = None
    mock_session.execute.return_value = mock_execute_result

    payload = {
        "qr_token": "token-invalido"
    }
    response = client.post("/api/auth/qrcode-login", json=payload)
    
    assert response.status_code == 401
    assert "Crachá inválido." in response.json()["detail"]
    assert mock_session.commit.call_count >= 1

def test_regenerar_qrcode_sucesso(client, mock_session, admin_headers):
    """Testa se a API permite regenerar o token de QR Code de um colaborador"""
    usuario = Usuario(id=12, nome="Dra. Beatriz", qr_token="token-antigo", qr_revoked=False, ativo=True)
    
    mock_execute_result = MagicMock()
    mock_execute_result.scalar_one_or_none.return_value = usuario
    mock_session.execute.return_value = mock_execute_result

    response = client.post("/api/usuarios/12/regenerate-qr", headers=admin_headers)
    
    assert response.status_code == 200
    data = response.json()
    assert data["nome"] == "Dra. Beatriz"
    assert mock_session.commit.call_count >= 1

def test_regenerar_qrcode_nao_encontrado(client, mock_session, admin_headers):
    """Testa se a API retorna 404 ao tentar regenerar QR Code de usuário que não existe"""
    mock_execute_result = MagicMock()
    mock_execute_result.scalar_one_or_none.return_value = None
    mock_session.execute.return_value = mock_execute_result

    response = client.post("/api/usuarios/99/regenerate-qr", headers=admin_headers)
    
    assert response.status_code == 404
    assert "Não encontrado." in response.json()["detail"]

def test_supervisor_login_sucesso(client, mock_session):
    """Testa login de supervisor com PIN correto"""
    payload = {"pin": "123456"}
    response = client.post("/api/auth/supervisor-login", json=payload)
    assert response.status_code == 200
    assert response.json()["status"] == "authorized"
    assert "token" in response.json()

def test_supervisor_login_pin_invalido(client, mock_session):
    """Testa login de supervisor com PIN incorreto"""
    payload = {"pin": "errado"}
    response = client.post("/api/auth/supervisor-login", json=payload)
    assert response.status_code == 401
    assert "PIN de Supervisor inválido." in response.json()["detail"]

def test_supervisor_login_rate_limiting(client, mock_session):
    """Testa se o rate limiter bloqueia após 5 tentativas de login"""
    from app.utils import limite_pin
    limite_pin.history.clear() # Limpa o histórico antes de começar
    
    # 5 tentativas válidas/inválidas devem passar pela limitação
    for _ in range(5):
        response = client.post("/api/auth/supervisor-login", json={"pin": "errado"})
        assert response.status_code in (401, 200)
        
    # A 6ª tentativa deve disparar 429
    response = client.post("/api/auth/supervisor-login", json={"pin": "errado"})
    assert response.status_code == 429
    assert "Muitas requisições." in response.json()["detail"]
