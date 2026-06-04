import { useState } from 'react';
import { 
  Package, 
  Users, 
  Activity, 
  TrendingDown, 
  Tag,
  Truck,
  DollarSign,
  Calendar
} from 'lucide-react';

// Importando Sub-componentes
import InventoryTab from './InventoryTab';
import AuditsTab from './AuditsTab';
import UsersTab from './UsersTab';
import ReportsTab from './ReportsTab';
import CategoriesTab from './CategoriesTab';
import FornecedoresTab from './FornecedoresTab';
import ValidadesAlerts from './ValidadesAlerts';

// Importando Modais
import ProductModal from './ProductModal';
import RestockModal from './RestockModal';
import { UserFormModal, EditUserModal } from './UserModal';
import XmlImportModal from './XmlImportModal';
import BadgeModal from './BadgeModal';

export default function DashboardOverview({
  products = [],
  users = [],
  transactions = [],
  stockLevels = {},
  eventLogs = [],
  categorias = [],
  fornecedores = [],
  alertasValidade = [],
  onAddProduct,
  onAddUser,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onRestock,
  onEditUser,
  onRegenerateQr,
  onImportXml,
  onImportJson,
  onAddFornecedor,
  onUpdateFornecedor,
  onDeleteFornecedor
}) {
  const [activeTab, setActiveTab] = useState('inventory');
  const ITEMS_PER_PAGE = 10;

  // Modals / Formulários Visibility
  const [showProductForm, setShowProductForm] = useState(false);
  const [showUserForm, setShowUserForm] = useState(false);
  const [showRestockForm, setShowRestockForm] = useState(false);
  const [showEditUserForm, setShowEditUserForm] = useState(false);
  const [showXmlModal, setShowXmlModal] = useState(false);
  const [selectedBadgeUser, setSelectedBadgeUser] = useState(null);

  // Estados dos forms
  const [newProd, setNewProd] = useState({ nome: '', categoria: 'Consumíveis', categoria_id: '', unidade_medida: 'UN', estoque_minimo: 5, preco_custo: '', preco_venda: '', fornecedor_id: '' });
  const [newUser, setNewUser] = useState({ nome: '', cargo: '' });
  const [editingUser, setEditingUser] = useState(null);
  const [restockData, setRestockData] = useState({ produto_id: '', quantidade: '', unidade: 'Central', responsavel: 'Administrador', lote: '', data_validade: '' });
  const [showTokenId, setShowTokenId] = useState({});

  const [xmlFile, setXmlFile] = useState(null);
  const [parsedItems, setParsedItems] = useState([]);
  const [xmlResponsavel, setXmlResponsavel] = useState('Supervisor');
  const [xmlFornecedorNome, setXmlFornecedorNome] = useState('');
  const [xmlFornecedorCnpj, setXmlFornecedorCnpj] = useState('');
  const [xmlImportResult, setXmlImportResult] = useState(null);
  const [xmlLoading, setXmlLoading] = useState(false);
  const [xmlError, setXmlError] = useState(null);

  // Paginação das tabelas de auditoria
  const [stockPage, setStockPage] = useState(1);
  const [accessPage, setAccessPage] = useState(1);

  // Filtros de Relatório
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filterUser, setFilterUser] = useState('all');
  const [filterProduct, setFilterProduct] = useState('all');
  const [filterType, setFilterType] = useState('all');

  // Métricas Globais
  const totalProducts = products.length;
  const totalUsers = users.length;
  const itemsBelowMin = products.filter(p => (stockLevels[p.id] ?? 0) < p.estoque_minimo);
  const totalStockValue = products.reduce((acc, p) => {
    const qty = stockLevels[p.id] ?? 0;
    const cost = p.preco_custo ?? 0;
    return acc + (qty * cost);
  }, 0);

  const toggleTokenVisibility = (id) => {
    setShowTokenId(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleProductSubmit = (e) => {
    e.preventDefault();
    onAddProduct(newProd);
    setNewProd({ nome: '', categoria: 'Consumíveis', categoria_id: '', unidade_medida: 'UN', estoque_minimo: 5, preco_custo: '', preco_venda: '', fornecedor_id: '' });
    setShowProductForm(false);
  };

  const handleUserSubmit = async (e) => {
    e.preventDefault();
    try {
      const created = await onAddUser(newUser);
      setNewUser({ nome: '', cargo: '' });
      setShowUserForm(false);
      if (created) {
        setSelectedBadgeUser(created);
      }
    } catch (err) {
      console.error("Erro ao cadastrar colaborador:", err);
    }
  };


  const handleEditUserSubmit = (e) => {
    e.preventDefault();
    const { id, ...payload } = editingUser;
    onEditUser(id, payload);
    setShowEditUserForm(false);
    setEditingUser(null);
  };

  const handleRestockSubmit = (e) => {
    e.preventDefault();
    onRestock({
      produto_id: parseInt(restockData.produto_id),
      quantidade: parseInt(restockData.quantidade),
      unidade: "Totem Principal",
      responsavel: restockData.responsavel,
      lote: restockData.lote,
      data_validade: restockData.data_validade
    });
    setRestockData({ produto_id: '', quantidade: '', unidade: 'Central', responsavel: 'Administrador', lote: '', data_validade: '' });
    setShowRestockForm(false);
  };

  const handleXmlFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) return;
    setXmlFile(file);
    setXmlError(null);
    setXmlImportResult(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const xmlText = event.target.result;
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlText, "text/xml");
        
        let dets = xmlDoc.getElementsByTagName("det");
        if (dets.length === 0) {
          dets = xmlDoc.getElementsByTagNameNS("http://www.portalfiscal.inf.br/nfe", "det");
        }

        if (dets.length === 0) {
          setXmlError("Nenhum item (<det>) localizado no XML da Nota Fiscal.");
          setParsedItems([]);
          return;
        }

        // Emitente (Fornecedor)
        let emitNode = xmlDoc.getElementsByTagName("emit")[0];
        if (!emitNode) {
          emitNode = xmlDoc.getElementsByTagNameNS("http://www.portalfiscal.inf.br/nfe", "emit")[0];
        }
        let fornNome = "";
        let fornCnpj = "";
        if (emitNode) {
          fornNome = emitNode.getElementsByTagName("xNome")[0]?.textContent || "";
          fornCnpj = emitNode.getElementsByTagName("CNPJ")[0]?.textContent || "";
        }
        setXmlFornecedorNome(fornNome.trim());
        setXmlFornecedorCnpj(fornCnpj.trim());

        const items = [];
        for (let i = 0; i < dets.length; i++) {
          const det = dets[i];
          let prodNode = det.getElementsByTagName("prod")[0];
          if (!prodNode) {
            prodNode = det.getElementsByTagNameNS("http://www.portalfiscal.inf.br/nfe", "prod")[0];
          }

          if (prodNode) {
            let xProd = prodNode.getElementsByTagName("xProd")[0]?.textContent;
            let uCom = prodNode.getElementsByTagName("uCom")[0]?.textContent;
            let qCom = prodNode.getElementsByTagName("qCom")[0]?.textContent;
            let vUnCom = prodNode.getElementsByTagName("vUnCom")[0]?.textContent;

            // Rastro (Lote e Validade)
            let rastroNode = det.getElementsByTagName("rastro")[0];
            if (!rastroNode) {
              rastroNode = det.getElementsByTagNameNS("http://www.portalfiscal.inf.br/nfe", "rastro")[0];
            }
            let lote = "";
            let dataValidade = "";
            if (rastroNode) {
              lote = rastroNode.getElementsByTagName("nLote")[0]?.textContent || "";
              dataValidade = rastroNode.getElementsByTagName("dVal")[0]?.textContent || "";
            }

            if (xProd) {
              items.push({
                nome: xProd.trim(),
                unidade_medida: uCom ? uCom.trim() : "UN",
                quantidade: qCom ? Math.floor(parseFloat(qCom)) : 0,
                preco_custo: vUnCom ? parseFloat(vUnCom) : 0.0,
                lote: lote.trim(),
                data_validade: dataValidade.trim(),
                categoriaMode: 'existing',
                categoria_id: '',
                nova_categoria_nome: ''
              });
            }
          }
        }
        setParsedItems(items);
      } catch (err) {
        setXmlError("Erro ao processar arquivo XML: " + err.message);
        setParsedItems([]);
      }
    };
    reader.onerror = () => {
      setXmlError("Erro ao ler arquivo XML.");
    };
    reader.readAsText(file);
  };

  const updateParsedItem = (index, field, value) => {
    setParsedItems(prev => prev.map((item, idx) => {
      if (idx === index) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const handleXmlSubmit = async (e) => {
    e.preventDefault();
    if (parsedItems.length === 0) {
      setXmlError("Nenhum item para importar.");
      return;
    }

    // Validação
    for (let i = 0; i < parsedItems.length; i++) {
      const item = parsedItems[i];
      if (item.categoriaMode === 'existing' && !item.categoria_id) {
        setXmlError(`Por favor, classifique a categoria do item: "${item.nome}"`);
        return;
      }
      if (item.categoriaMode === 'new' && !item.nova_categoria_nome.trim()) {
        setXmlError(`Por favor, digite o nome da nova categoria para o item: "${item.nome}"`);
        return;
      }
    }

    setXmlLoading(true);
    setXmlError(null);

    const payload = {
      unidade: "Totem Principal",
      responsavel: xmlResponsavel,
      fornecedor_nome: xmlFornecedorNome,
      fornecedor_cnpj: xmlFornecedorCnpj,
      itens: parsedItems.map(item => {
        let catId = null;
        let newCatName = null;

        if (item.categoriaMode === 'existing') {
          if (typeof item.categoria_id === 'string' && item.categoria_id.startsWith('FIXED:')) {
            newCatName = item.categoria_id.replace('FIXED:', '');
          } else {
            catId = parseInt(item.categoria_id);
          }
        } else {
          newCatName = item.nova_categoria_nome.trim();
        }

        return {
          nome: item.nome,
          unidade_medida: item.unidade_medida,
          quantidade: item.quantidade,
          estoque_minimo: item.estoque_minimo,
          preco_custo: item.preco_custo,
          lote: item.lote || null,
          data_validade: item.data_validade || null,
          categoria_id: catId,
          nova_categoria_nome: newCatName
        };
      })
    };

    try {
      const res = await onImportJson(payload);
      setXmlImportResult(res);
      setXmlFile(null);
      setParsedItems([]);
      setXmlFornecedorNome('');
      setXmlFornecedorCnpj('');
    } catch (err) {
      const msg = err.response?.data?.detail || "Erro ao importar os itens cadastrados.";
      setXmlError(msg);
    } finally {
      setXmlLoading(false);
    }
  };

  // Filtragem dos eventos de Relatórios
  const getFilteredTransactions = () => {
    return transactions.filter(tx => {
      const txDateStr = tx.created_at || tx.queued_at;
      if (!txDateStr) return false;
      const txDate = new Date(txDateStr);
      
      if (startDate) {
        // Criar data de início como meia-noite no fuso local
        const [sy, sm, sd] = startDate.split('-').map(Number);
        const start = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
        if (txDate < start) return false;
      }
      if (endDate) {
        // Criar data final como 23:59:59.999 no fuso local
        const [ey, em, ed] = endDate.split('-').map(Number);
        const end = new Date(ey, em - 1, ed, 23, 59, 59, 999);
        if (txDate > end) return false;
      }
      if (filterUser !== 'all') {
        const user = users.find(u => u.id === parseInt(filterUser));
        if (user && tx.responsavel !== user.nome) return false;
      }
      if (filterProduct !== 'all' && tx.produto_id !== parseInt(filterProduct)) return false;
      if (filterType !== 'all' && tx.tipo.toLowerCase() !== filterType.toLowerCase()) return false;
      
      return true;
    });
  };

  const filteredTx = getFilteredTransactions();
  const totalRetiradas = filteredTx.filter(t => t.tipo.toLowerCase() === 'retirada').reduce((sum, t) => sum + t.quantidade, 0);
  const totalEntradas = filteredTx.filter(t => t.tipo.toLowerCase() === 'abastecimento').reduce((sum, t) => sum + t.quantidade, 0);

  const itemCounts = {};
  filteredTx.filter(t => t.tipo.toLowerCase() === 'retirada').forEach(t => {
    itemCounts[t.produto_id] = (itemCounts[t.produto_id] || 0) + t.quantidade;
  });
  let mostWithdrawnId = null;
  let mostWithdrawnQty = 0;
  Object.entries(itemCounts).forEach(([id, qty]) => {
    if (qty > mostWithdrawnQty) {
      mostWithdrawnQty = qty;
      mostWithdrawnId = parseInt(id);
    }
  });
  const mostWithdrawnItem = products.find(p => p.id === mostWithdrawnId)?.nome || 'Nenhum';

  const userCounts = {};
  filteredTx.filter(t => t.tipo.toLowerCase() === 'retirada').forEach(t => {
    userCounts[t.responsavel] = (userCounts[t.responsavel] || 0) + 1;
  });
  let mostActiveUser = 'Nenhum';
  let mostActiveCount = 0;
  Object.entries(userCounts).forEach(([name, count]) => {
    if (count > mostActiveCount) {
      mostActiveCount = count;
      mostActiveUser = name;
    }
  });

  const handleExportCSV = () => {
    // Agrupar transações para o CSV (mesma lógica do AuditsTab/ReportsTab)
    const csvGroups = [];
    let cur = null;
    for (const tx of filteredTx) {
      const t = new Date(tx.created_at || tx.queued_at).getTime();
      const tipo = (tx.tipo || '').toLowerCase();
      const resp = tx.responsavel || '';
      if (cur && cur.tipo === tipo && cur.resp === resp && Math.abs(cur.time - t) <= 30000) {
        cur.items.push(tx);
        if (t > cur.time) cur.time = t;
      } else {
        cur = { tipo, resp, time: t, items: [tx] };
        csvGroups.push(cur);
      }
    }

    let csvContent = "\uFEFF"; 
    csvContent += "Responsável;Tipo;Data/Hora;Qtd Itens;Qtd Total;Itens Detalhados\n";
    
    csvGroups.forEach(group => {
      const total = group.items.reduce((s, tx) => s + tx.quantidade, 0);
      const date = new Date(group.time).toLocaleString('pt-BR');
      const tipoLabel = group.tipo === 'retirada' ? 'Retirada' : 'Abastecimento';
      
      // Lista de itens detalhados numa célula
      const detalhes = group.items.map(tx => {
        const nome = products.find(p => p.id === tx.produto_id)?.nome || `Produto #${tx.produto_id}`;
        return `${nome} (x${tx.quantidade})`;
      }).join(' | ');

      csvContent += `"${group.resp}";"${tipoLabel}";"${date}";${group.items.length};${total};"${detalhes}"\n`;
    });

    csvContent += "\n";
    csvContent += "RESUMO DO RELATÓRIO FILTRADO\n";
    csvContent += `Total de Retiradas;${totalRetiradas} itens\n`;
    csvContent += `Total de Entradas;${totalEntradas} itens\n`;
    csvContent += `Item Mais Solicitado;"${mostWithdrawnItem}";(${mostWithdrawnQty} unidades retiradas)\n`;
    csvContent += `Profissional Mais Ativo;"${mostActiveUser}";(${mostActiveCount} eventos de retirada)\n`;
    csvContent += `Período do Relatório;${startDate ? new Date(startDate).toLocaleDateString('pt-BR') : 'Início'} até ${endDate ? new Date(endDate).toLocaleDateString('pt-BR') : 'Hoje'}\n`;
    csvContent += `Total de Eventos;${csvGroups.length}\n`;
    csvContent += `Total de Movimentações;${filteredTx.length}\n`;
    csvContent += `Gerado em;${new Date().toLocaleString('pt-BR')}\n`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `relatorio_almoxarifado_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderPagination = (currentPage, totalPages, totalItems, onPageChange) => {
    if (totalPages <= 1) return null;
    const startItem = (currentPage - 1) * ITEMS_PER_PAGE + 1;
    const endItem = Math.min(currentPage * ITEMS_PER_PAGE, totalItems);

    return (
      <div className="flex items-center justify-between px-6 py-4 bg-white border-t border-slate-100 text-xs text-slate-500 font-semibold select-none">
        <div>
          Mostrando <span className="font-bold text-slate-700">{startItem}</span> a <span className="font-bold text-slate-700">{endItem}</span> de <span className="font-bold text-slate-700">{totalItems}</span> registros
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg disabled:opacity-40 disabled:hover:bg-white text-slate-600 font-bold transition-all active:scale-95 cursor-pointer disabled:cursor-not-allowed"
          >
            Anterior
          </button>
          
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter(page => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1)
            .map((page, idx, arr) => {
              const showEllipsis = idx > 0 && page - arr[idx - 1] > 1;
              const isSelected = page === currentPage;
              return (
                <div key={page} className="flex items-center gap-1">
                  {showEllipsis && <span className="px-1 text-slate-400">...</span>}
                  <button
                    type="button"
                    onClick={() => onPageChange(page)}
                    className={`w-7 h-7 flex items-center justify-center rounded-lg border font-bold transition-all active:scale-95 cursor-pointer ${
                      isSelected
                        ? 'bg-appBlue text-white border-appBlue shadow-sm'
                        : 'bg-white hover:bg-slate-50 text-slate-650 border-slate-200'
                    }`}
                  >
                    {page}
                  </button>
                </div>
              );
            })}

          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg disabled:opacity-40 disabled:hover:bg-white text-slate-600 font-bold transition-all active:scale-95 cursor-pointer disabled:cursor-not-allowed"
          >
            Próxima
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col gap-6 animate-fade-in text-slate-800 print:bg-white print:text-black">
      
      {/* Indicadores Globais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 print:hidden">
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Produtos</span>
            <h2 className="text-3xl font-black text-slate-800 mt-1">{totalProducts}</h2>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-appBlue/10 flex items-center justify-center border border-appBlue/20 text-appBlue">
            <Package className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Colaboradores</span>
            <h2 className="text-3xl font-black text-slate-800 mt-1">{totalUsers}</h2>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-500/10 flex items-center justify-center border border-purple-500/20 text-purple-600">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Valor em Estoque</span>
            <h2 className="text-2xl font-black text-slate-800 mt-1">
              {totalStockValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </h2>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 text-emerald-650">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className={`p-6 rounded-3xl border transition-all shadow-sm ${
          itemsBelowMin.length > 0 
            ? 'border-appOrange/40 bg-appOrange/5 text-appOrange' 
            : 'bg-white border-slate-200/80 text-slate-800'
        } flex items-center justify-between`}>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Estoque Crítico</span>
            <h2 className={`text-3xl font-black mt-1 ${itemsBelowMin.length > 0 ? 'text-appOrange' : 'text-slate-800'}`}>
              {itemsBelowMin.length}
            </h2>
          </div>
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${
            itemsBelowMin.length > 0
              ? 'bg-appOrange/10 border-appOrange/30 text-appOrange animate-pulse'
              : 'bg-slate-100 border-slate-200 text-slate-400'
          }`}>
            <TrendingDown className="w-6 h-6" />
          </div>
        </div>

        <div className={`p-6 rounded-3xl border transition-all shadow-sm ${
          alertasValidade.length > 0 
            ? 'border-rose-400/40 bg-rose-50/5 text-rose-600' 
            : 'bg-white border-slate-200/80 text-slate-800'
        } flex items-center justify-between`}>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Alertas de Validade</span>
            <h2 className={`text-3xl font-black mt-1 ${alertasValidade.length > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
              {alertasValidade.length}
            </h2>
          </div>
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${
            alertasValidade.length > 0
              ? 'bg-rose-100 border-rose-200 text-rose-600 animate-pulse'
              : 'bg-slate-100 border-slate-200 text-slate-400'
          }`}>
            <Calendar className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Tabs Principais */}
      <div className="flex gap-6 border-b border-slate-200 pb-3 print:hidden overflow-x-auto custom-scrollbar">
        {[
          { id: 'inventory', label: 'Inventário' },
          { id: 'categories', label: 'Categorias' },
          { id: 'audits', label: 'Histórico e Auditoria' },
          { id: 'users', label: 'Colaboradores' },
          { id: 'fornecedores', label: 'Fornecedores' },
          { id: 'validades', label: 'Validades' },
          { id: 'reports', label: 'Relatórios' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-2 text-sm font-black transition-all relative whitespace-nowrap ${
              activeTab === tab.id ? 'text-appBlue' : 'text-slate-400 hover:text-slate-650'
            }`}
          >
            {tab.label}
            {activeTab === tab.id && <span className="absolute bottom-0 left-0 w-full h-1 bg-appBlue rounded-full" />}
          </button>
        ))}
      </div>

      {/* Conteúdo das Tabs */}
      <div className="mt-2">
        {activeTab === 'inventory' && (
          <InventoryTab 
            products={products} 
            stockLevels={stockLevels} 
            setShowXmlModal={setShowXmlModal}
            setShowRestockForm={setShowRestockForm}
            setShowProductForm={setShowProductForm}
          />
        )}

        {activeTab === 'categories' && (
          <CategoriesTab 
            categorias={categorias}
            onAddCategory={onAddCategory}
            onUpdateCategory={onUpdateCategory}
            onDeleteCategory={onDeleteCategory}
          />
        )}

        {activeTab === 'audits' && (
          <AuditsTab 
            transactions={transactions}
            eventLogs={eventLogs}
            products={products}
            stockPage={stockPage}
            setStockPage={setStockPage}
            accessPage={accessPage}
            setAccessPage={setAccessPage}
            renderPagination={renderPagination}
          />
        )}

        {activeTab === 'users' && (
          <UsersTab 
            users={users}
            showTokenId={showTokenId}
            toggleTokenVisibility={toggleTokenVisibility}
            setShowUserForm={setShowUserForm}
            setSelectedBadgeUser={setSelectedBadgeUser}
            onRegenerateQr={onRegenerateQr}
            setEditingUser={setEditingUser}
            setShowEditUserForm={setShowEditUserForm}
          />
        )}

        {activeTab === 'fornecedores' && (
          <FornecedoresTab 
            fornecedores={fornecedores}
            onAddFornecedor={onAddFornecedor}
            onUpdateFornecedor={onUpdateFornecedor}
            onDeleteFornecedor={onDeleteFornecedor}
          />
        )}

        {activeTab === 'validades' && (
          <ValidadesAlerts 
            alertasValidade={alertasValidade}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsTab 
            startDate={startDate} setStartDate={setStartDate}
            endDate={endDate} setEndDate={setEndDate}
            filterUser={filterUser} setFilterUser={setFilterUser}
            filterProduct={filterProduct} setFilterProduct={setFilterProduct}
            filterType={filterType} setFilterType={setFilterType}
            users={users}
            products={products}
            totalRetiradas={totalRetiradas}
            totalEntradas={totalEntradas}
            mostWithdrawnItem={mostWithdrawnItem}
            mostActiveUser={mostActiveUser}
            filteredTx={filteredTx}
            handleExportCSV={handleExportCSV}
            fornecedores={fornecedores}
            stockLevels={stockLevels}
          />
        )}
      </div>

      {/* Modais */}
      <ProductModal 
        showProductForm={showProductForm}
        setShowProductForm={setShowProductForm}
        newProd={newProd}
        setNewProd={setNewProd}
        categorias={categorias}
        fornecedores={fornecedores}
        handleProductSubmit={handleProductSubmit}
      />

      <RestockModal 
        showRestockForm={showRestockForm}
        setShowRestockForm={setShowRestockForm}
        restockData={restockData}
        setRestockData={setRestockData}
        products={products}
        handleRestockSubmit={handleRestockSubmit}
      />

      <UserFormModal 
        showUserForm={showUserForm}
        setShowUserForm={setShowUserForm}
        newUser={newUser}
        setNewUser={setNewUser}
        handleUserSubmit={handleUserSubmit}
      />

      <EditUserModal 
        showEditUserForm={showEditUserForm}
        setShowEditUserForm={setShowEditUserForm}
        editingUser={editingUser}
        setEditingUser={setEditingUser}
        handleEditUserSubmit={handleEditUserSubmit}
      />

      <XmlImportModal 
        showXmlModal={showXmlModal}
        setShowXmlModal={setShowXmlModal}
        xmlFile={xmlFile}
        setXmlFile={setXmlFile}
        parsedItems={parsedItems}
        setParsedItems={setParsedItems}
        xmlResponsavel={xmlResponsavel}
        setXmlResponsavel={setXmlResponsavel}
        xmlFornecedorNome={xmlFornecedorNome}
        xmlFornecedorCnpj={xmlFornecedorCnpj}
        xmlImportResult={xmlImportResult}
        setXmlImportResult={setXmlImportResult}
        xmlLoading={xmlLoading}
        setXmlLoading={setXmlLoading}
        xmlError={xmlError}
        setXmlError={setXmlError}
        handleXmlFileChange={handleXmlFileChange}
        handleXmlSubmit={handleXmlSubmit}
        updateParsedItem={updateParsedItem}
        categorias={categorias}
      />

      <BadgeModal 
        selectedBadgeUser={selectedBadgeUser}
        setSelectedBadgeUser={setSelectedBadgeUser}
      />

    </div>
  );
}
