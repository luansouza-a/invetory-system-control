import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Maximize2, Minimize2, LogOut, Lock, Clock } from 'lucide-react';
import { offlineDB } from './services/offlineDb';
import { apiService } from './api/client';
import AppLogo from './components/totem/AppLogo';
import TotemPage from './pages/TotemPage';
import AdminPage from './pages/AdminPage';
import NumericKeyboard from './components/totem/NumericKeyboard';
import { X } from 'lucide-react';

// Constantes
const INACTIVITY_TIMEOUT = 600000; // 10 minutos

function App() {
  const [appMode, setAppMode] = useState('totem');
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  // Dados globais (em cache local para totem funcionar offline)
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [alertasValidade, setAlertasValidade] = useState([]);
  const [stockLevels, setStockLevels] = useState({});
  const [transactions, setTransactions] = useState([]);
  const [eventLogs, setEventLogs] = useState([]);

  // Sessão local Totem
  const [currentUser, setCurrentUser] = useState(null);
  const [notification, setNotification] = useState(null);
  
  // Admin Login States
  const [showSupervisorModal, setShowSupervisorModal] = useState(false);
  const [supervisorPin, setSupervisorPin] = useState('');
  const [supervisorPinError, setSupervisorPinError] = useState(false);
  
  // Layout states
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  const timerRef = useRef(null);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      const elem = document.documentElement;
      if (elem.requestFullscreen) {
        elem.requestFullscreen().catch(err => {
          console.error(`Erro ao tentar modo tela cheia: ${err.message} (${err.name})`);
        });
      } else if (elem.webkitRequestFullscreen) { /* Safari */
        elem.webkitRequestFullscreen();
      }
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if (document.webkitExitFullscreen) { /* Safari */
        document.webkitExitFullscreen();
      }
      setIsFullscreen(false);
    }
  };

  const handleSupervisorLogin = async (pin) => {
    setSupervisorPin(pin);
    setSupervisorPinError(false);
    if (pin.length === 6) {
        try {
            await apiService.supervisorLogin(pin);
            const events = await apiService.getAuditoriaEventos();
            setEventLogs(events);
            setAppMode('admin');
            setShowSupervisorModal(false);
            setSupervisorPin('');
        } catch (e) {
            setSupervisorPinError(true);
            setSupervisorPin('');
        }
    }
  };

  const showNotification = useCallback((message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  }, []);

  const refreshData = useCallback(async () => {
    if (isOnline) {
      try {
        const [prodList, userList, stockList, catList, fornList, valAlertList] = await Promise.all([
          apiService.getProdutos(),
          apiService.getUsuarios(false),
          apiService.getEstoqueConsolidado(),
          apiService.getCategorias(),
          apiService.getFornecedores(),
          apiService.getAlertasValidade()
        ]);
        
        setProducts(prodList);
        setUsers(userList);
        setCategorias(catList);
        setFornecedores(fornList);
        setAlertasValidade(valAlertList);
        
        await offlineDB.setProducts(prodList);
        await offlineDB.setUsers(userList);
        
        const levels = {};
        stockList.forEach(s => {
            if (s.unidade === "Totem Principal") {
                levels[s.produto_id] = (levels[s.produto_id] || 0) + s.quantidade_atual;
            }
        });
        setStockLevels(levels);
        localStorage.setItem('cached_stock_levels', JSON.stringify(levels));

        if (appMode === 'admin') {
          const [txList, auditList] = await Promise.all([
            apiService.getMovimentacoes(),
            apiService.getAuditoriaEventos()
          ]);
          setTransactions(txList);
          setEventLogs(auditList);
        }
      } catch (err) {
        console.error("Erro ao recarregar dados da API:", err);
      }
    } else {
      try {
        const cachedProds = await offlineDB.getProducts();
        const cachedUsers = await offlineDB.getUsers();
        const savedStock = localStorage.getItem('cached_stock_levels');

        if (cachedProds && cachedProds.length > 0) setProducts(cachedProds);
        if (cachedUsers && cachedUsers.length > 0) setUsers(cachedUsers);
        if (savedStock) setStockLevels(JSON.parse(savedStock));
      } catch (dbErr) {
        console.error("Erro ao carregar cache do IndexedDB:", dbErr);
      }
    }
  }, [appMode, isOnline]);

  const sincronizarOffline = useCallback(async () => {
    try {
      const pendentes = await offlineDB.getPendingTransactions();
      if (!pendentes || pendentes.length === 0) return;

      console.log(`Tentando sincronizar ${pendentes.length} movimentações offline...`);
      for (const tx of pendentes) {
        try {
          await apiService.lancarMovimentacao({
            produto_id: tx.produto_id,
            unidade: tx.unidade,
            quantidade: tx.quantidade,
            tipo: tx.tipo,
            responsavel: tx.responsavel,
            usuario_id: tx.usuario_id,
            observacao: tx.observacao || `Retirada offline em ${new Date(tx.queued_at).toLocaleString('pt-BR')}`
          });
          await offlineDB.removePendingTransaction(tx.local_id);
          setIsOnline(true);
        } catch (apiErr) {
          if (apiErr.code === 'ERR_NETWORK' || !apiErr.response) {
            console.warn("Falha de rede ao sincronizar movimentação offline. Abortando loop de envio.");
            setIsOnline(false);
            break;
          } else {
            console.error("Erro lógico ao sincronizar movimentação offline, removendo da fila para não travar:", apiErr);
            await offlineDB.removePendingTransaction(tx.local_id);
          }
        }
      }
      refreshData();
    } catch (err) {
      console.error("Erro no processo de sincronização offline:", err);
    }
  }, [refreshData]);

  const autenticarOffline = useCallback(async (decodedToken) => {
    const cachedUsers = await offlineDB.getUsers();
    const matchedUser = cachedUsers.find(u => 
      u.qr_token === decodedToken && 
      u.ativo === true && 
      u.qr_revoked === false
    );

    if (!matchedUser) {
      throw new Error("Crachá inválido ou não sincronizado offline.");
    }
    return matchedUser;
  }, []);

  const logout = useCallback(async (reason = 'manual') => {
    setCurrentUser(null);
    sessionStorage.removeItem('jwt_token');
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const resetInactivityTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (currentUser) {
        timerRef.current = setTimeout(() => {
            logout('timeout');
        }, INACTIVITY_TIMEOUT);
    }
  }, [currentUser, logout]);

  useEffect(() => {
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    const handler = () => resetInactivityTimer();
    events.forEach(event => document.addEventListener(event, handler));
    return () => events.forEach(event => document.removeEventListener(event, handler));
  }, [resetInactivityTimer]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    refreshData();
    sincronizarOffline();

    const handleOnline = () => { setIsOnline(true); sincronizarOffline(); refreshData(); };
    const handleOffline = () => { setIsOnline(false); };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const syncInterval = setInterval(() => { sincronizarOffline(); }, 30000);

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    let ws = null;
    let reconnectTimeout = null;
    
    const connectWS = () => {
      ws = new WebSocket(wsUrl);
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type) refreshData();
        } catch (e) {
          console.error("Erro ao interpretar WS:", e);
        }
      };
      ws.onclose = () => { reconnectTimeout = setTimeout(connectWS, 3000); };
    };
    
    connectWS();
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(syncInterval);
      if (ws) { ws.onclose = null; ws.close(); }
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, [refreshData, sincronizarOffline]);

  useEffect(() => {
    const savedToken = sessionStorage.getItem('jwt_token');
    if (savedToken) {
      const parts = savedToken.split('.');
      if (parts.length === 3) {
        try {
          const payload = JSON.parse(atob(parts[1]));
          if (payload.role === 'admin' && payload.exp > Date.now() / 1000) {
            setAppMode('admin');
          }
        } catch (e) {
          sessionStorage.removeItem('jwt_token');
        }
      }
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      {/* Header: oculto quando logado no Totem */}
      {!(appMode === 'totem' && currentUser) && (
      <header className="glass-panel sticky top-0 z-40 border-b border-slate-200/80 px-6 py-4 flex flex-row items-center justify-between shadow-sm">
        <AppLogo />
        <div className="hidden md:flex items-center gap-3 bg-white border border-slate-200 px-5 py-2 rounded-2xl shadow-sm md:absolute md:left-1/2 md:-translate-x-1/2">
          <Clock className="w-5 h-5 text-appOrange animate-pulse" />
          <div className="flex flex-col text-left select-none leading-none">
            {(() => {
              const weekday = currentTime.toLocaleDateString('pt-BR', { weekday: 'long' });
              const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
              const time = currentTime.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
              return (
                <>
                  <span className="text-slate-500 font-bold text-[10px] uppercase tracking-wider">{capitalized}</span>
                  <span className="font-mono font-black text-slate-800 text-lg tracking-wide mt-1">{time}</span>
                </>
              );
            })()}
          </div>
        </div>
        <div className="flex items-center gap-4">
          {!['localhost', '127.0.0.1'].includes(window.location.hostname) && (
            <button 
              onClick={toggleFullscreen} 
              className="flex items-center justify-center p-2.5 bg-white border border-slate-200 hover:border-appBlue/50 rounded-xl transition-all active:scale-95 text-slate-700 shadow-sm"
              title={isFullscreen ? "Sair da Tela Cheia" : "Tela Cheia"}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4 text-appBlue" /> : <Maximize2 className="w-4 h-4 text-appBlue" />}
            </button>
          )}
          {appMode === 'totem' ? (
             !currentUser ? (
               ['localhost', '127.0.0.1'].includes(window.location.hostname) ? (
                 <button 
                   onClick={() => setShowSupervisorModal(true)} 
                   className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:border-appOrange/50 text-xs font-bold uppercase rounded-xl transition-all active:scale-95 text-slate-700 shadow-sm"
                 >
                   <Lock className="w-3.5 h-3.5 text-appOrange" /> Admin
                 </button>
               ) : null
             ) : null
          ) : (
            <button onClick={() => {
              setAppMode('totem');
              sessionStorage.removeItem('jwt_token');
            }} className="flex items-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-xs font-bold uppercase rounded-xl transition-all active:scale-95 text-white shadow-md shadow-rose-200">
              <LogOut className="w-3.5 h-3.5" /> Sair do Admin
            </button>
          )}        
        </div>
      </header>
      )}

      <main className={`flex-grow w-full mx-auto flex flex-col ${
        appMode === 'totem' && currentUser
          ? 'p-0 max-w-full h-screen'
          : 'p-4 md:p-8 max-w-7xl justify-center'
      }`}>
        {appMode === 'totem' ? (
          <TotemPage 
            isOnline={isOnline}
            currentUser={currentUser}
            setCurrentUser={setCurrentUser}
            logout={logout}
            products={products}
            stockLevels={stockLevels}
            setStockLevels={setStockLevels}
            autenticarOffline={autenticarOffline}
            showNotification={showNotification}
            setAppMode={setAppMode}
            setEventLogs={setEventLogs}
            resetInactivityTimer={resetInactivityTimer}
            showSupervisorButton={true}
          />
        ) : (
          <AdminPage 
            products={products}
            users={users}
            transactions={transactions}
            stockLevels={stockLevels}
            eventLogs={eventLogs}
            categorias={categorias}
            fornecedores={fornecedores}
            alertasValidade={alertasValidade}
            refreshData={refreshData}
            showNotification={showNotification}
          />
        )}
      </main>

      {notification && (
        <div className="fixed bottom-32 left-1/2 -translate-x-1/2 z-[100] animate-scale-up pointer-events-none">
          <div 
            className={`flex items-center gap-3 px-6 py-4 rounded-2xl border shadow-xl font-black text-sm pointer-events-auto select-none ${
              notification.type === 'error' 
                ? 'bg-rose-50 border-rose-200 text-rose-600 shadow-rose-100/55' 
                : notification.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-600 shadow-emerald-100/55'
                : 'bg-blue-50 border-blue-200 text-blue-600 shadow-blue-100/55'
            }`}
          >
            {notification.message}
          </div>
        </div>
      )}

      {showSupervisorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-6">
          <div className="w-full max-w-md bg-white rounded-[2.5rem] border border-slate-200 p-8 text-center shadow-2xl relative animate-scale-up">
            <button onClick={() => { setShowSupervisorModal(false); setSupervisorPin(''); }} className="absolute right-6 top-6 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 border border-slate-200 active:scale-95 transition-all"><X className="w-5 h-5" /></button>
            <span className="text-xs uppercase tracking-widest font-black text-appOrange">Acesso Supervisor</span>
            <div className="my-6"><Lock className="w-12 h-12 text-appOrange mx-auto mb-2 animate-pulse" /><h3 className="text-xl font-black text-slate-800">PIN de 6 Dígitos</h3></div>
            <NumericKeyboard value={supervisorPin} onChange={handleSupervisorLogin} maxLength={6} />
            {supervisorPinError && <div className="mt-6 text-xs text-rose-600 font-bold bg-rose-50 border border-rose-100 p-3 rounded-2xl animate-bounce">Acesso Negado!</div>}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
