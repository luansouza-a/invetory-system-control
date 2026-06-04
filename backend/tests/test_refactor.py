import pytest
import os
from datetime import datetime, timezone, timedelta
from app.models import Usuario, LogEvento
from unittest.mock import MagicMock

TEST_ADMIN_SECRET = os.getenv("TEST_ADMIN_SECRET", "test-admin-secret-dev")

def test_login_valido_via_qr(client, mock_session):
    """1. Testar login válido via QR"""
    token = "token-valido-123"
    user = Usuario(id=1, nome="Luan", qr_token=token, ativo=True, qr_revoked=False, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc))
    
    mock_execute_result = MagicMock()
    mock_execute_result.scalar_one_or_none.return_value = user
    mock_session.execute.return_value = mock_execute_result

    payload = {"qr_token": token}
    response = client.post("/api/auth/qrcode-login", json=payload)
    
    assert response.status_code == 200
    assert response.json()["user"]["nome"] == "Luan"

def test_login_qr_revogado(client, mock_session):
    """2. Testar QR revogado"""
    token = "token-revogado"
    # mock_session deve retornar None pois o filtro no select inclui qr_revoked == False
    mock_execute_result = MagicMock()
    mock_execute_result.scalar_one_or_none.return_value = None
    mock_session.execute.return_value = mock_execute_result

    payload = {"qr_token": token}
    response = client.post("/api/auth/qrcode-login", json=payload)
    
    assert response.status_code == 401
    assert "inválido" in response.json()["detail"]

def test_login_usuario_inativo(client, mock_session):
    """3. Testar usuário inativo"""
    token = "token-inativo"
    mock_execute_result = MagicMock()
    mock_execute_result.scalar_one_or_none.return_value = None
    mock_session.execute.return_value = mock_execute_result

    payload = {"qr_token": token}
    response = client.post("/api/auth/qrcode-login", json=payload)
    
    assert response.status_code == 401
    assert "inválido" in response.json()["detail"]

def test_regeneracao_qr(client, mock_session, admin_headers):
    """6. Testar regeneração de QR"""
    user = Usuario(id=1, nome="Luan", qr_token="token-velho", ativo=True, qr_revoked=False, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc))
    
    mock_execute_result = MagicMock()
    mock_execute_result.scalar_one_or_none.return_value = user
    mock_session.execute.return_value = mock_execute_result

    response = client.post("/api/usuarios/1/regenerate-qr", headers=admin_headers)
    
    assert response.status_code == 200
    data = response.json()
    assert data["qr_token"] != "token-velho"
    assert len(data["qr_token"]) == 32 # hex(16)

def test_falha_autenticacao_token_inexistente(client, mock_session):
    """9. Testar tentativa de QR inexistente"""
    mock_execute_result = MagicMock()
    mock_execute_result.scalar_one_or_none.return_value = None
    mock_session.execute.return_value = mock_execute_result

    payload = {"qr_token": "token-fantasma"}
    response = client.post("/api/auth/qrcode-login", json=payload)
    
    assert response.status_code == 401

def test_auditoria_login(client, mock_session):
    """Testar se o login gera log de auditoria"""
    token = "token-auditoria"
    user = Usuario(id=1, nome="Luan", qr_token=token, ativo=True, qr_revoked=False, created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc))
    
    mock_execute_result = MagicMock()
    mock_execute_result.scalar_one_or_none.return_value = user
    mock_session.execute.return_value = mock_execute_result

    payload = {"qr_token": token}
    client.post("/api/auth/qrcode-login", json=payload)
    
    # Verifica se o evento foi adicionado à sessão
    # Nota: mock_session.add é chamado dentro de registrar_evento
    assert mock_session.add.call_count >= 1
    call_args = mock_session.add.call_args_list
    # O log de evento deve ser um dos itens adicionados
    log_evento = next((arg[0][0] for arg in call_args if isinstance(arg[0][0], LogEvento)), None)
    assert log_evento is not None
    assert log_evento.evento == "LOGIN_QR"
    assert log_evento.usuario == "Luan"
