import pytest
from unittest.mock import AsyncMock, MagicMock
from fastapi.testclient import TestClient
from sqlmodel.ext.asyncio.session import AsyncSession
from app.main import app
from app.database import get_session

@pytest.fixture
def mock_session():
    """Retorna um Mock Assíncrono da AsyncSession para simular o banco de dados."""
    session = AsyncMock(spec=AsyncSession)
    
    async def mock_refresh(instance):
        if not getattr(instance, "id", None):
            instance.id = 999
        if hasattr(instance, "created_at") and not instance.created_at:
            from datetime import datetime, timezone
            instance.created_at = datetime.now(timezone.utc)
            
    session.refresh.side_effect = mock_refresh
    
    # Simular o comportamento de session.execute().scalars().all()
    # que é comumente usado nas listagens
    mock_execute_result = MagicMock()
    mock_execute_result.scalars.return_value.all.return_value = []
    session.execute.return_value = mock_execute_result
    
    return session

@pytest.fixture
def client(mock_session):
    """Retorna o TestClient do FastAPI com a dependência get_session mockada."""
    # Sobrescreve a dependência get_session para usar o mock_session
    async def override_get_session():
        yield mock_session
        
    app.dependency_overrides[get_session] = override_get_session
    
    with TestClient(app) as test_client:
        yield test_client
        
    # Limpa dependências sobrescritas após o término dos testes
    app.dependency_overrides.clear()

@pytest.fixture
def admin_headers():
    """Retorna cabeçalhos com token JWT administrativo válido."""
    import time
    from app.auth import encode_jwt
    payload = {
        "sub": "supervisor",
        "nome": "Supervisor",
        "role": "admin",
        "exp": time.time() + 3600
    }
    token = encode_jwt(payload)
    return {"Authorization": f"Bearer {token}"}
