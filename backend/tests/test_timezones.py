import pytest
from datetime import datetime, timezone
from app.main import app
from fastapi.testclient import TestClient

def test_timezone_accuracy_health_check():
    """Garante que o backend retorna ISO strings com informação de fuso horário (Z ou +00:00)"""
    client = TestClient(app)
    response = client.get("/health")
    assert response.status_code == 200
    
    data = response.json()
    timestamp_str = data["timestamp"]
    
    # Verifica se a string termina com Z ou contém +00:00 (Timezone Aware)
    # Isso é CRÍTICO para o frontend converter corretamente para o horário de Brasília
    assert ("Z" in timestamp_str or "+00:00" in timestamp_str)

def test_pydantic_schema_use_timezone_aware_defaults():
    """Garante que as instâncias do banco de dados nascem com fuso horário UTC definido"""
    from app.models import Movimentacao, Usuario
    
    mov = Movimentacao(produto_id=1, unidade="Teste", quantidade=1, tipo="retirada", responsavel="Luan")
    user = Usuario(nome="Teste")
    
    assert mov.created_at.tzinfo is not None
    assert mov.created_at.tzinfo == timezone.utc
    assert user.created_at.tzinfo == timezone.utc
