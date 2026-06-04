import React, { useState, useMemo } from 'react';
import { Activity, History, Shield, ChevronDown, ChevronRight } from 'lucide-react';

/**
 * Agrupa movimentações pelo mesmo responsável, tipo e janela de 30s.
 */
function groupTransactions(transactions, products) {
  if (!transactions || transactions.length === 0) return [];
  const groups = [];
  let cur = null;

  for (const tx of transactions) {
    const t = new Date(tx.created_at || tx.queued_at).getTime();
    const tipo = (tx.tipo || '').toLowerCase();
    const resp = tx.responsavel || '';

    if (cur && cur.tipo === tipo && cur.resp === resp && Math.abs(cur.time - t) <= 30000) {
      cur.items.push(tx);
      if (t < cur.earliest) cur.earliest = t;
      if (t > cur.time) cur.time = t;
    } else {
      cur = { id: `g-${tx.id || tx.local_id}`, tipo, resp, time: t, earliest: t, items: [tx] };
      groups.push(cur);
    }
  }

  return groups.map(g => ({
    ...g,
    total: g.items.reduce((s, tx) => s + tx.quantidade, 0),
    count: g.items.length,
    date: new Date(g.time),
    names: g.items.map(tx => {
      const p = products.find(p => p.id === tx.produto_id);
      return p?.nome || `Produto #${tx.produto_id}`;
    }),
  }));
}

/**
 * Agrupa logs de acesso pelo mesmo usuário, evento e janela de 30s.
 */
function groupEventLogs(eventLogs) {
  if (!eventLogs || eventLogs.length === 0) return [];
  const groups = [];
  let cur = null;

  for (const log of eventLogs) {
    const t = new Date(log.timestamp).getTime();
    const evento = log.evento || '';
    const usuario = log.usuario || '';

    if (cur && cur.evento === evento && cur.usuario === usuario && Math.abs(cur.time - t) <= 30000) {
      cur.items.push(log);
      if (t < cur.earliest) cur.earliest = t;
      if (t > cur.time) cur.time = t;
    } else {
      cur = { id: `lg-${log.id}`, evento, usuario, ip: log.ip, device: log.device, time: t, earliest: t, items: [log] };
      groups.push(cur);
    }
  }

  return groups.map(g => ({ ...g, count: g.items.length, date: new Date(g.time) }));
}

function getEventLabel(evento) {
  return { 'LOGIN_QR': 'Login QR', 'LOGIN_ADMIN': 'Login Admin', 'AUTH_FAILED': 'Falha Auth', 'QR_REGENERATED': 'QR Regenerado', 'RETIRADA_REALIZADA': 'Retirada' }[evento] || evento;
}

function getEventStyle(evento) {
  if (evento === 'LOGIN_QR' || evento === 'LOGIN_ADMIN') return 'bg-emerald-50 text-emerald-600 border-emerald-100';
  if (evento === 'AUTH_FAILED') return 'bg-rose-50 text-rose-600 border-rose-100';
  if (evento === 'QR_REGENERATED') return 'bg-blue-50 text-blue-600 border-blue-100';
  if (evento === 'RETIRADA_REALIZADA') return 'bg-indigo-50 text-indigo-600 border-indigo-100';
  return 'bg-slate-50 text-slate-600 border-slate-200';
}

export default function AuditsTab({
  transactions, eventLogs, products,
  stockPage, setStockPage, accessPage, setAccessPage, renderPagination
}) {
  const [subTab, setSubTab] = useState('withdrawals');
  const [expanded, setExpanded] = useState({});
  const PER_PAGE = 10;

  const toggle = (id) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

  // Movimentações agrupadas
  const txGroups = useMemo(() => groupTransactions(transactions, products), [transactions, products]);
  const txPages = Math.max(1, Math.ceil(txGroups.length / PER_PAGE));
  const txSlice = txGroups.slice((stockPage - 1) * PER_PAGE, stockPage * PER_PAGE);

  // Logs agrupados
  const logGroups = useMemo(() => groupEventLogs(eventLogs), [eventLogs]);
  const logPages = Math.max(1, Math.ceil(logGroups.length / PER_PAGE));
  const logSlice = logGroups.slice((accessPage - 1) * PER_PAGE, accessPage * PER_PAGE);

  return (
    <div className="flex flex-col gap-6 animate-fade-in print:hidden">

      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
          <Activity className="w-5 h-5 text-appBlue" />
          {subTab === 'withdrawals' ? 'Auditoria de Movimentações de Estoque' : 'Logs de Acesso e Segurança'}
        </h3>
        <div className="flex flex-wrap gap-3 w-full sm:w-auto">
          <button onClick={() => setSubTab('withdrawals')}
            className={`flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-sm ${subTab === 'withdrawals' ? 'bg-appBlue text-white border-appBlue' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}>
            <History className="w-4 h-4" /> Movimentações
          </button>
          <button onClick={() => setSubTab('logs')}
            className={`flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-sm ${subTab === 'logs' ? 'bg-appBlue text-white border-appBlue' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}>
            <Shield className="w-4 h-4" /> Logs de Acesso
          </button>
        </div>
      </div>

      {/* === MOVIMENTAÇÕES === */}
      {subTab === 'withdrawals' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm">
          {/* Cabeçalho da tabela */}
          <div className="grid grid-cols-12 gap-2 px-6 py-3 bg-slate-50 border-b border-slate-200/60 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            <div className="col-span-1"></div>
            <div className="col-span-3">Responsável</div>
            <div className="col-span-2">Tipo</div>
            <div className="col-span-3">Data / Hora</div>
            <div className="col-span-3 text-right pr-2">Resumo da Movimentação</div>
          </div>

          {/* Linhas */}
          <div className="divide-y divide-slate-100">
            {txSlice.length === 0 ? (
              <div className="p-10 text-center text-slate-400 font-bold italic">
                Nenhuma movimentação de estoque registrada.
              </div>
            ) : (
              txSlice.map(group => {
                const isRet = group.tipo === 'retirada';
                const isOpen = expanded[group.id];
                const multi = group.count > 1;

                return (
                  <div key={group.id}>
                    {/* Linha principal */}
                    <button
                      type="button"
                      onClick={() => toggle(group.id)}
                      className={`w-full grid grid-cols-12 gap-2 px-6 py-3.5 items-center text-left transition-colors cursor-pointer hover:bg-slate-50/70 ${isOpen ? 'bg-slate-50/50' : ''}`}
                    >
                      {/* Seta */}
                      <div className="col-span-1 text-slate-400">
                        {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </div>

                      {/* Responsável */}
                      <div className="col-span-3">
                        <span className="font-bold text-slate-800 text-sm">{group.resp}</span>
                      </div>

                      {/* Tipo */}
                      <div className="col-span-2">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold border ${isRet ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100'
                          }`}>
                          {isRet ? 'Retirada' : 'Entrada'}
                        </span>
                      </div>

                      {/* Data/Hora */}
                      <div className="col-span-3 font-mono text-xs text-slate-400">
                        {group.date.toLocaleString('pt-BR')}
                      </div>

                      {/* Resumo */}
                      <div className="col-span-3 flex flex-col items-end justify-center pr-2">
                        <span className={`text-sm font-black ${isRet ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {isRet ? `− ${group.total} unidades` : `+ ${group.total} unidades`}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                          {isRet ? `Retirada de ${group.count} item(s)` : `Entrada de ${group.count} item(s)`}
                        </span>
                      </div>
                    </button>

                    {/* Sub-itens expandidos */}
                    {isOpen && (
                      <div className="bg-slate-50/40 border-t border-slate-100 py-2">
                        {group.items.map((tx, idx) => {
                          const nome = products.find(p => p.id === tx.produto_id)?.nome || `Produto #${tx.produto_id}`;
                           return (
                            <div key={tx.id || tx.local_id || idx}
                              className="grid grid-cols-12 gap-4 pl-8 pr-6 py-3.5 items-center text-sm hover:bg-white/60 transition-colors border-b border-slate-100/50 last:border-0">
                              <div className="col-span-6 text-slate-600 font-bold truncate">{nome}</div>
                              <div className="col-span-4 text-[11px] text-slate-400 truncate">{tx.observacao || '—'}</div>
                              <div className={`col-span-2 text-right pr-2 font-mono font-black text-sm ${isRet ? 'text-rose-500' : 'text-emerald-500'
                                }`}>
                                {isRet ? '−' : '+'}{tx.quantidade}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {renderPagination(stockPage, txPages, txGroups.length, setStockPage)}
        </div>
      )}

      {/* === LOGS DE ACESSO === */}
      {subTab === 'logs' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm">
          {/* Cabeçalho da tabela */}
          <div className="grid grid-cols-12 gap-2 px-6 py-3 bg-slate-50 border-b border-slate-200/60 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            <div className="col-span-1"></div>
            <div className="col-span-3">Colaborador</div>
            <div className="col-span-2">Evento</div>
            <div className="col-span-3">Data / Hora</div>
            <div className="col-span-1 text-center">Vezes</div>
            <div className="col-span-2 text-right pr-2">Dispositivo</div>
          </div>

          {/* Linhas */}
          <div className="divide-y divide-slate-100">
            {logSlice.length === 0 ? (
              <div className="p-10 text-center text-slate-400 font-bold italic">
                Nenhum evento de segurança registrado.
              </div>
            ) : (
              logSlice.map(group => {
                const isOpen = expanded[group.id];
                const multi = group.count > 1;
                const style = getEventStyle(group.evento);

                return (
                  <div key={group.id}>
                    {/* Linha principal */}
                    <button
                      type="button"
                      onClick={() => multi && toggle(group.id)}
                      className={`w-full grid grid-cols-12 gap-2 px-6 py-3.5 items-center text-left transition-colors ${multi ? 'cursor-pointer hover:bg-slate-50/70' : 'cursor-default'
                        } ${isOpen ? 'bg-slate-50/50' : ''}`}
                    >
                      {/* Seta */}
                      <div className="col-span-1 text-slate-400">
                        {multi ? (
                          isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />
                        ) : (
                          <span className="w-4 h-4 block" />
                        )}
                      </div>

                      {/* Colaborador */}
                      <div className="col-span-3">
                        <span className="font-bold text-slate-800 text-sm">{group.usuario}</span>
                      </div>

                      {/* Evento */}
                      <div className="col-span-2">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold border ${style}`}>
                          {getEventLabel(group.evento)}
                        </span>
                      </div>

                      {/* Data/Hora */}
                      <div className="col-span-3 font-mono text-xs text-slate-400">
                        {group.date.toLocaleString('pt-BR')}
                      </div>

                      {/* Vezes */}
                      <div className="col-span-1 text-center">
                        {multi ? (
                          <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                            {group.count}x
                          </span>
                        ) : (
                          <span className="text-xs text-slate-300">1</span>
                        )}
                      </div>

                      {/* Dispositivo */}
                      <div className="col-span-2 text-right pr-2 text-xs text-slate-400">
                        {group.device}
                      </div>
                    </button>

                    {/* Sub-itens expandidos */}
                    {isOpen && multi && (
                      <div className="bg-slate-50/40 border-t border-slate-100">
                        {group.items.map((log, idx) => (
                          <div key={log.id || idx}
                            className="grid grid-cols-12 gap-2 px-6 py-2.5 items-center text-sm hover:bg-white/60 transition-colors">
                            <div className="col-span-1 flex justify-center">
                              <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                            </div>
                            <div className="col-span-3 text-slate-600 font-medium">{log.usuario}</div>
                            <div className="col-span-2">
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${getEventStyle(log.evento)}`}>
                                {log.evento}
                              </span>
                            </div>
                            <div className="col-span-3 font-mono text-[11px] text-slate-400">
                              {new Date(log.timestamp).toLocaleTimeString('pt-BR')}
                            </div>
                            <div className="col-span-1 text-center font-mono text-[11px] text-slate-400">{log.ip}</div>
                            <div className="col-span-2 text-right pr-2 text-[11px] text-slate-400">{log.device}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {renderPagination(accessPage, logPages, logGroups.length, setAccessPage)}
        </div>
      )}
    </div>
  );
}
