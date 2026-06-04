import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 5000,
});

// Interceptor: injeta JWT Bearer token quando disponível
apiClient.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('jwt_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Interceptor de resposta: trata 401 (sessão expirada)
apiClient.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      // Token expirado — limpar sessão
      sessionStorage.removeItem('jwt_token');
    }
    return Promise.reject(error);
  }
);

export const apiService = {
  listarProdutos: async () => {
    const response = await apiClient.get('/api/produtos');
    return response.data;
  },

  listarUsuarios: async (todos = true) => {
    const response = await apiClient.get(`/api/usuarios?todos=${todos}`);
    return response.data;
  },

  qrcodeLogin: async (qr_token) => {
    const response = await apiClient.post('/api/auth/qrcode-login', { qr_token });
    if (response.data && response.data.token) {
      sessionStorage.setItem('jwt_token', response.data.token);
    }
    return response.data.user;
  },

  supervisorLogin: async (pin) => {
    const response = await apiClient.post('/api/auth/supervisor-login', { pin });
    if (response.data && response.data.token) {
      sessionStorage.setItem('jwt_token', response.data.token);
    }
    return response.data;
  },

  lancarMovimentacao: async (movimentacao) => {
    const response = await apiClient.post('/api/movimentacoes', movimentacao);
    return response.data;
  },

  verEstoques: async () => {
    const response = await apiClient.get('/api/estoque');
    return response.data;
  },

  listarMovimentacoes: async () => {
    const response = await apiClient.get('/api/movimentacoes');
    return response.data;
  },

  listarAuditoria: async () => {
    const response = await apiClient.get('/api/auditoria/eventos');
    return response.data;
  },

  listarCategorias: async () => {
    const response = await apiClient.get('/api/categorias');
    return response.data;
  },

  criarCategoria: async (payload) => {
    const response = await apiClient.post('/api/categorias', payload);
    return response.data;
  },

  atualizarCategoria: async (id, payload) => {
    const response = await apiClient.put(`/api/categorias/${id}`, payload);
    return response.data;
  },

  deletarCategoria: async (id) => {
    const response = await apiClient.delete(`/api/categorias/${id}`);
    return response.data;
  },

  criarUsuario: async (usuario) => {
    const response = await apiClient.post('/api/usuarios', usuario);
    return response.data;
  },

  editarUsuario: async (id, usuario) => {
    const response = await apiClient.put(`/api/usuarios/${id}`, usuario);
    return response.data;
  },

  regenerarQr: async (id) => {
    const response = await apiClient.post(`/api/usuarios/${id}/regenerate-qr`);
    return response.data;
  },

  criarProduto: async (produto) => {
    const response = await apiClient.post('/api/produtos', produto);
    return response.data;
  },

  importarXml: async (formData) => {
    const response = await apiClient.post('/api/produtos/importar-xml', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  importarJson: async (payload) => {
    const response = await apiClient.post('/api/produtos/importar-json', payload);
    return response.data;
  },

  // Fornecedores
  listarFornecedores: async () => {
    const response = await apiClient.get('/api/fornecedores');
    return response.data;
  },

  criarFornecedor: async (payload) => {
    const response = await apiClient.post('/api/fornecedores', payload);
    return response.data;
  },

  atualizarFornecedor: async (id, payload) => {
    const response = await apiClient.put(`/api/fornecedores/${id}`, payload);
    return response.data;
  },

  deletarFornecedor: async (id) => {
    const response = await apiClient.delete(`/api/fornecedores/${id}`);
    return response.data;
  },

  // Atualização/Exclusão de Produtos
  atualizarProduto: async (id, payload) => {
    const response = await apiClient.put(`/api/produtos/${id}`, payload);
    return response.data;
  },

  deletarProduto: async (id) => {
    const response = await apiClient.delete(`/api/produtos/${id}`);
    return response.data;
  },

  // Alertas de Validade
  listarAlertasValidade: async () => {
    const response = await apiClient.get('/api/estoque/alertas-validade');
    return response.data;
  },

  // Aliases de compatibilidade para manter o App.jsx funcionando
  getProdutos: async () => apiService.listarProdutos(),
  getUsuarios: async (todos = true) => apiService.listarUsuarios(todos),
  getEstoqueConsolidado: async () => apiService.verEstoques(),
  getMovimentacoes: async () => apiService.listarMovimentacoes(),
  getAuditoriaEventos: async () => apiService.listarAuditoria(),
  getCategorias: async () => apiService.listarCategorias(),
  getFornecedores: async () => apiService.listarFornecedores(),
  getAlertasValidade: async () => apiService.listarAlertasValidade()
};


export default apiService;
