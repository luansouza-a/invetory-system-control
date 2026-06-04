import React, { useState, useEffect } from 'react';
import { QrCode, LogOut, ShoppingBag, Check, Plus, X, Lock } from 'lucide-react';
import QrCodeScanner from '../components/totem/QrCodeScanner';
import ProductGrid from '../components/totem/ProductGrid';
import { apiService } from '../api/client';
import { offlineDB } from '../services/offlineDb';

export default function TotemPage({
  isOnline,
  currentUser,
  setCurrentUser,
  logout,
  products,
  stockLevels,
  setStockLevels,
  autenticarOffline,
  showNotification,
  setAppMode,
  setEventLogs,
  resetInactivityTimer,
  showSupervisorButton = true
}) {
  const [totemStep, setTotemStep] = useState('login'); // 'login' | 'scanning' | 'products' | 'qty' | 'success'
  const [sacola, setSacola] = useState({});
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [withdrawalQty, setWithdrawalQty] = useState(1);

  // Se o usuário foi deslogado (ex: por inatividade), resetamos o Totem
  useEffect(() => {
    if (!currentUser) {
      setTotemStep('login');
      setSacola({});
      setSelectedProduct(null);
    }
  }, [currentUser]);

  const handleQrScanSuccess = async (decodedToken) => {
    try {
      let user = null;
      if (isOnline) {
        try {
          user = await apiService.qrcodeLogin(decodedToken);
        } catch (apiErr) {
          if (apiErr.code === 'ERR_NETWORK' || !apiErr.response) {
            console.warn("Erro de rede ao validar online, recorrendo a validação offline...");
            user = await autenticarOffline(decodedToken);
          } else {
            throw apiErr;
          }
        }
      } else {
        user = await autenticarOffline(decodedToken);
      }

      if (navigator.vibrate) navigator.vibrate([30, 30]);
      setCurrentUser(user);
      setTotemStep('products');
      resetInactivityTimer();
    } catch (err) {
      showNotification("Crachá inválido!", 'error');
      setTotemStep('login');
    }
  };

  const handleOpenQuantitySelector = (product) => {
    if (navigator.vibrate) navigator.vibrate(10);
    setSelectedProduct(product);
    setWithdrawalQty(sacola[product.id] || 1);
    setTotemStep('qty');
  };

  const handleAddProductToSacola = () => {
    if (!selectedProduct) return;
    const qty = parseInt(withdrawalQty) || 1;
    const currentStock = stockLevels[selectedProduct.id] ?? 0;
    
    if (qty > currentStock) {
      showNotification(`Quantidade insuficiente! Saldo: ${currentStock} ${selectedProduct.unidade_medida}`, 'error');
      return;
    }
    setSacola(prev => ({ ...prev, [selectedProduct.id]: qty }));
    setSelectedProduct(null);
    setTotemStep('products');
  };

  const handleConfirmWithdrawal = async () => {
    const itemIds = Object.keys(sacola);
    if (itemIds.length === 0 || !currentUser) return;
    const batchTransactions = itemIds.map(id => ({
        produto_id: parseInt(id), unidade: "Totem Principal", quantidade: sacola[id],
        tipo: "retirada", responsavel: currentUser.nome, usuario_id: currentUser.id
    }));
    
    setTotemStep('success');
    let falhouAlguma = false;

    // Atualização otimista de estoque na tela local
    const updatedStock = { ...stockLevels };
    itemIds.forEach(id => {
      if (updatedStock[id] !== undefined) {
        updatedStock[id] = Math.max(0, updatedStock[id] - sacola[id]);
      }
    });
    setStockLevels(updatedStock);
    localStorage.setItem('cached_stock_levels', JSON.stringify(updatedStock));

    try {
      if (isOnline) {
        for (const tx of batchTransactions) {
          try {
            await apiService.lancarMovimentacao(tx);
          } catch (apiErr) {
            console.warn("Falha de rede ao lançar movimentação, enfileirando offline...", apiErr);
            await offlineDB.queuePendingTransaction(tx);
            falhouAlguma = true;
          }
        }
      } else {
        for (const tx of batchTransactions) {
          await offlineDB.queuePendingTransaction(tx);
        }
        falhouAlguma = true;
      }

      if (falhouAlguma) {
        showNotification("Retirada gravada localmente. Os dados serão enviados automaticamente ao restabelecer a conexão.", 'info');
      }
    } catch (err) {
      console.error("Erro ao registrar movimentações:", err);
    }
    setTimeout(() => logout('conclusao'), 3000);
  };

  return (
    <div className="w-full flex flex-col">

      {totemStep === 'login' && (
        <div className="w-full max-w-2xl mx-auto text-center space-y-8 animate-fade-in mt-12">
          <div className="py-12 bg-white rounded-[3rem] border border-slate-200 shadow-xl space-y-8">
              <div className="w-32 h-32 bg-appBlue/10 rounded-full flex items-center justify-center mx-auto text-appBlue">
                  <QrCode className="w-16 h-16" />
              </div>
              <button 
                  onClick={() => setTotemStep('scanning')}
                  className="px-12 py-6 bg-appBlue hover:bg-appBlue-dark text-white rounded-3xl font-black text-xl uppercase shadow-2xl shadow-appBlue/30 transition-all active:scale-95 flex items-center gap-4 mx-auto"
              >
                  <QrCode className="w-8 h-8" />
                  Acessar via Crachá
              </button>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Toque no botão para iniciar a leitura</p>
          </div>
        </div>
      )}

      {totemStep === 'scanning' && (
          <QrCodeScanner 
              onScanSuccess={handleQrScanSuccess} 
              onClose={() => setTotemStep('login')} 
          />
      )}

      {totemStep === 'products' && currentUser && (
          <div className="flex flex-col h-screen w-full animate-fade-in overflow-hidden">
              {/* Barra compacta do usuário logado — fixa no topo */}
              <div className="flex-shrink-0 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-appBlue rounded-full flex items-center justify-center text-white font-black text-sm">{currentUser.nome[0]}</div>
                      <div className="leading-none">
                          <h2 className="text-sm font-black text-slate-800">{currentUser.nome}</h2>
                          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{currentUser.cargo}</span>
                      </div>
                  </div>
                  <button onClick={() => logout('manual')} className="p-2.5 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-100 transition-colors active:scale-95"><LogOut className="w-4 h-4" /></button>
              </div>

              {/* Área principal: Produtos à esquerda + Sacola à direita */}
              <div className="flex-grow flex flex-row overflow-hidden">
                  {/* Coluna de Produtos (scroll vertical) */}
                  <div className="flex-grow overflow-y-auto px-4 pt-4 pb-4">
                      <ProductGrid 
                          products={products} 
                          stockLevels={stockLevels} 
                          onSelectProduct={handleOpenQuantitySelector} 
                          sacola={sacola} 
                      />
                  </div>

                  {/* Sacola fixa à direita */}
                  <div className="flex-shrink-0 w-[320px] bg-white border-l border-slate-200 shadow-[-4px_0_20px_rgba(0,0,0,0.04)] flex flex-col h-full">
                      <div className="px-6 pt-6 pb-4 border-b border-slate-100">
                          <h3 className="text-lg font-black text-slate-800 flex items-center gap-3"><ShoppingBag className="w-6 h-6 text-appOrange" /> Sacola</h3>
                      </div>
                      <div className="flex-grow overflow-y-auto px-6 py-4 space-y-3 custom-scrollbar">
                          {Object.keys(sacola).length === 0 && (
                            <div className="flex flex-col items-center justify-center h-full text-slate-300 gap-2">
                                <ShoppingBag className="w-12 h-12" />
                                <span className="text-xs font-bold uppercase tracking-wider">Sacola vazia</span>
                            </div>
                          )}
                          {Object.keys(sacola).map(id => {
                              const p = products.find(prod => prod.id === parseInt(id));
                              return (
                                  <div key={id} className="bg-slate-50 px-4 py-3 rounded-2xl flex justify-between items-center">
                                      <div className="min-w-0 flex-grow">
                                          <div className="text-sm font-black truncate">{p?.nome}</div>
                                          <div className="text-[9px] text-slate-400 font-bold uppercase">{p?.categoria}</div>
                                      </div>
                                      <div className="flex items-center gap-2.5 ml-3">
                                          <button 
                                              onClick={() => setSacola(prev => {
                                                  const current = prev[id] || 0;
                                                  if (current <= 1) {
                                                      const n = { ...prev };
                                                      delete n[id];
                                                      return n;
                                                  }
                                                  return { ...prev, [id]: current - 1 };
                                              })} 
                                              className="w-8 h-8 bg-white border border-slate-200 rounded-lg flex items-center justify-center text-xs font-black shadow-sm active:scale-90 transition-transform"
                                          >
                                              -
                                          </button>
                                          <span className="font-mono font-black w-5 text-center">{sacola[id]}</span>
                                          <button 
                                              onClick={() => {
                                                  const prod = products.find(p => p.id === parseInt(id));
                                                  const stock = stockLevels[id] || 0;
                                                  setSacola(prev => {
                                                      if ((prev[id] || 0) >= stock) {
                                                          showNotification(`Limite de estoque atingido (${stock} ${prod?.unidade_medida || 'UN'})`, 'error');
                                                          return prev;
                                                      }
                                                      return { ...prev, [id]: (prev[id] || 0) + 1 };
                                                  });
                                              }} 
                                              className="w-8 h-8 bg-white border border-slate-200 rounded-lg flex items-center justify-center text-xs font-black shadow-sm active:scale-90 transition-transform"
                                          >
                                              +
                                          </button>
                                      </div>
                                  </div>
                              );
                          })}
                      </div>
                      <div className="px-6 py-4 border-t border-slate-100">
                          <button 
                            onClick={handleConfirmWithdrawal} 
                            disabled={Object.keys(sacola).length === 0} 
                            className={`w-full py-4 rounded-2xl font-black flex items-center justify-center gap-3 shadow-xl transition-all active:scale-95 text-base ${
                              Object.keys(sacola).length > 0 
                                ? 'bg-appGreen text-white shadow-appGreen/20' 
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                            }`}
                          >
                            <Check className="w-5 h-5" />
                            {Object.keys(sacola).length > 0 
                              ? `CONFIRMAR (${Object.values(sacola).reduce((a, b) => a + b, 0)})` 
                              : 'CONFIRMAR'
                            }
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {totemStep === 'qty' && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-6">
          <div className="w-full max-w-lg bg-white rounded-[2.5rem] border border-slate-200 p-8 text-center shadow-2xl animate-scale-up">
            <span className="text-xs uppercase tracking-widest font-black text-appBlue">Quantidade de Retirada</span>
            <h2 className="text-2xl font-black text-slate-800 mt-2 mb-1">{selectedProduct.nome}</h2>
            <span className="px-3 py-1 bg-slate-50 border border-slate-200 text-slate-500 rounded-full text-[10px] font-bold uppercase tracking-wider">{selectedProduct.categoria}</span>
            
            <div className="flex flex-col items-center my-10">
              <div className="flex items-center gap-8">
                <button 
                  onClick={() => setWithdrawalQty(q => Math.max(1, q - 1))} 
                  className="w-16 h-16 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-2xl font-black text-slate-700 shadow-sm transition-all active:scale-90"
                >
                  -
                </button>
                <div className="flex flex-col items-center min-w-[120px]">
                  <span className="text-6xl font-black text-slate-800 font-mono tracking-tighter">{withdrawalQty}</span>
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">{selectedProduct.unidade_medida}</span>
                </div>
                <button 
                  onClick={() => setWithdrawalQty(q => Math.min(stockLevels[selectedProduct.id] || 0, q + 1))} 
                  className="w-16 h-16 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-2xl font-black text-slate-700 shadow-sm transition-all active:scale-90"
                >
                  +
                </button>
              </div>

              <div className="flex gap-3 mt-8">
                {[1, 3, 5, 10].map(num => (
                  <button 
                    key={num} 
                    onClick={() => setWithdrawalQty(Math.min(stockLevels[selectedProduct.id] || 0, num))}
                    className={`px-5 py-2.5 rounded-xl border text-xs font-black transition-all active:scale-95 ${
                      withdrawalQty === num 
                      ? 'bg-appBlue border-appBlue text-white shadow-lg shadow-appBlue/20 scale-105' 
                      : 'bg-white border-slate-200 text-slate-500 hover:border-appBlue/30'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={() => { setSelectedProduct(null); setTotemStep('products'); }} 
                className="py-5 bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-black rounded-2xl transition-all active:scale-95 uppercase tracking-widest"
              >
                Cancelar
              </button>
              <button 
                onClick={handleAddProductToSacola} 
                className="py-5 bg-appBlue hover:bg-appBlue-dark text-white text-sm font-black rounded-2xl shadow-xl shadow-appBlue/20 flex items-center justify-center gap-3 transition-all active:scale-95 uppercase tracking-widest"
              >
                <Plus className="w-5 h-5" /> Adicionar
              </button>
            </div>
          </div>
        </div>
      )}

      {totemStep === 'success' && (
          <div className="w-full max-w-lg mx-auto text-center space-y-6 animate-scale-up mt-16">
              <div className="w-24 h-24 bg-appGreen/10 text-appGreen rounded-full flex items-center justify-center mx-auto"><Check className="w-12 h-12 animate-bounce" /></div>
              <h2 className="text-4xl font-black text-slate-800">Retirada Concluída!</h2>
              <p className="text-slate-500">O Totem será liberado em instantes.</p>
          </div>
      )}
    </div>
  );
}
