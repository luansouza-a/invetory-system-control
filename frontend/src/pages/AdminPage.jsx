import React from 'react';
import DashboardOverview from '../components/admin/DashboardOverview';
import { apiService } from '../api/client';

const extractErrorMessage = (err, defaultMsg) => {
  if (err.response?.data?.detail) {
    const detail = err.response.data.detail;
    if (typeof detail === 'string') {
      return detail;
    }
    if (Array.isArray(detail)) {
      return detail.map(d => {
        const fieldName = d.loc[d.loc.length - 1];
        return `Campo '${fieldName}': ${d.msg}`;
      }).join('; ');
    }
    if (typeof detail === 'object') {
      return detail.message || JSON.stringify(detail);
    }
  }
  return err.message || defaultMsg;
};

export default function AdminPage({ 
  products, users, transactions, stockLevels, eventLogs, categorias, fornecedores, alertasValidade,
  refreshData, showNotification 
}) {
  const handleRestock = async (data) => {
    try {
      const payload = {
        produto_id: data.produto_id,
        unidade: data.unidade,
        quantidade: data.quantidade,
        tipo: 'abastecimento',
        responsavel: data.responsavel || 'Supervisor',
        lote: data.lote || null,
        data_validade: data.data_validade || null
      };
      await apiService.lancarMovimentacao(payload);
      showNotification("Estoque abastecido com sucesso!", "success");
      refreshData();
    } catch (err) {
      const msg = extractErrorMessage(err, "Erro ao abastecer estoque.");
      showNotification(msg, 'error');
    }
  };

  return (
    <div className="w-full">
      <h2 className="text-3xl font-black tracking-tight text-slate-800 mb-6">Painel de Gestão e Auditoria</h2>
      <DashboardOverview 
        products={products} 
        users={users} 
        transactions={transactions} 
        stockLevels={stockLevels} 
        eventLogs={eventLogs}
        categorias={categorias}
        fornecedores={fornecedores}
        alertasValidade={alertasValidade}
        onAddProduct={(p) => {
          // Sanitização do payload para evitar enviar string vazia para campos numéricos/foreign keys
          const cleanP = { ...p };
          if (cleanP.categoria_id === "" || cleanP.categoria_id === undefined || cleanP.categoria_id === null) {
            cleanP.categoria_id = null;
          } else {
            cleanP.categoria_id = parseInt(cleanP.categoria_id);
          }
          if (cleanP.preco_custo === "" || cleanP.preco_custo === undefined || cleanP.preco_custo === null) {
            cleanP.preco_custo = null;
          } else {
            cleanP.preco_custo = parseFloat(cleanP.preco_custo);
          }
          if (cleanP.preco_venda === "" || cleanP.preco_venda === undefined || cleanP.preco_venda === null) {
            cleanP.preco_venda = null;
          } else {
            cleanP.preco_venda = parseFloat(cleanP.preco_venda);
          }
          if (cleanP.fornecedor_id === "" || cleanP.fornecedor_id === undefined || cleanP.fornecedor_id === null) {
            cleanP.fornecedor_id = null;
          } else {
            cleanP.fornecedor_id = parseInt(cleanP.fornecedor_id);
          }

          apiService.criarProduto(cleanP)
            .then(() => {
              showNotification("Produto cadastrado com sucesso!", "success");
              refreshData();
            })
            .catch((err) => {
              const msg = extractErrorMessage(err, "Erro ao cadastrar produto.");
              showNotification(msg, "error");
            });
        }}
        onAddUser={async (u) => {
          try {
            const created = await apiService.criarUsuario(u);
            showNotification("Usuário cadastrado com sucesso!", "success");
            await refreshData();
            return created;
          } catch (err) {
            const msg = extractErrorMessage(err, "Erro ao cadastrar usuário.");
            showNotification(msg, "error");
            throw err;
          }
        }}
        onAddCategory={(nome) => 
          apiService.criarCategoria({ nome })
            .then(() => {
              showNotification("Categoria cadastrada com sucesso!", "success");
              refreshData();
            })
            .catch((err) => {
              const msg = extractErrorMessage(err, "Erro ao cadastrar categoria.");
              showNotification(msg, "error");
            })
        }
        onUpdateCategory={(id, nome) => 
          apiService.atualizarCategoria(id, { nome })
            .then(() => {
              showNotification("Categoria atualizada com sucesso!", "success");
              refreshData();
            })
            .catch((err) => {
              const msg = extractErrorMessage(err, "Erro ao atualizar categoria.");
              showNotification(msg, "error");
            })
        }
        onDeleteCategory={(id) => 
          apiService.deletarCategoria(id)
            .then(() => {
              showNotification("Categoria excluída com sucesso!", "success");
              refreshData();
            })
            .catch((err) => {
              const msg = extractErrorMessage(err, "Erro ao excluir categoria.");
              showNotification(msg, "error");
            })
        }
        onEditUser={(id, u) => 
          apiService.editarUsuario(id, u)
            .then(() => {
              showNotification("Usuário atualizado com sucesso!", "success");
              refreshData();
            })
            .catch((err) => {
              const msg = extractErrorMessage(err, "Erro ao atualizar usuário.");
              showNotification(msg, "error");
            })
        }
        onRestock={handleRestock}
        onRegenerateQr={(id) => apiService.regenerarQr(id).then((res) => {
            showNotification(`Novo Token: ${res.qr_token}`, 'success');
            refreshData();
        }).catch((err) => {
            const msg = extractErrorMessage(err, "Erro ao regenerar QR code.");
            showNotification(msg, "error");
        })}
        onImportXml={async (formData) => {
          try {
            const res = await apiService.importarXml(formData);
            showNotification("XML importado com sucesso!", "success");
            await refreshData();
            return res;
          } catch (err) {
            const msg = extractErrorMessage(err, "Erro ao importar XML.");
            showNotification(msg, "error");
            throw err;
          }
        }}
        onImportJson={async (payload) => {
          try {
            const res = await apiService.importarJson(payload);
            showNotification("JSON importado com sucesso!", "success");
            await refreshData();
            return res;
          } catch (err) {
            const msg = extractErrorMessage(err, "Erro ao importar JSON.");
            showNotification(msg, "error");
            throw err;
          }
        }}
        onAddFornecedor={(f) => 
          apiService.criarFornecedor(f)
            .then(() => {
              showNotification("Fornecedor cadastrado com sucesso!", "success");
              refreshData();
            })
            .catch((err) => {
              const msg = extractErrorMessage(err, "Erro ao cadastrar fornecedor.");
              showNotification(msg, "error");
            })
        }
        onUpdateFornecedor={(id, f) => 
          apiService.atualizarFornecedor(id, f)
            .then(() => {
              showNotification("Fornecedor atualizado com sucesso!", "success");
              refreshData();
            })
            .catch((err) => {
              const msg = extractErrorMessage(err, "Erro ao atualizar fornecedor.");
              showNotification(msg, "error");
            })
        }
        onDeleteFornecedor={(id) => 
          apiService.deletarFornecedor(id)
            .then(() => {
              showNotification("Fornecedor excluído com sucesso!", "success");
              refreshData();
            })
            .catch((err) => {
              const msg = extractErrorMessage(err, "Erro ao excluir fornecedor.");
              showNotification(msg, "error");
            })
        }
      />
    </div>
  );
}
