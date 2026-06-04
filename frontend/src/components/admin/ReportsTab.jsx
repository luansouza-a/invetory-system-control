import React, { useState, useMemo } from 'react';
import { Download, Filter, Calendar, ChevronDown, ChevronRight, Truck } from 'lucide-react';

/**
 * Agrupa movimentações pelo mesmo responsável, tipo e janela de 30s.
 * (Mesma lógica do AuditsTab)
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
      cur = { id: `rg-${tx.id || tx.local_id}`, tipo, resp, time: t, earliest: t, items: [tx] };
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

export default function ReportsTab({
  startDate, setStartDate,
  endDate, setEndDate,
  filterUser, setFilterUser,
  filterProduct, setFilterProduct,
  filterType, setFilterType,
  users,
  products,
  totalRetiradas,
  totalEntradas,
  mostWithdrawnItem,
  mostActiveUser,
  filteredTx,
  handleExportCSV,
  fornecedores = [],
  stockLevels = {}
}) {
  const [expanded, setExpanded] = useState({});
  const toggle = (id) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

  // Agrupamento das transações filtradas
  const txGroups = useMemo(() => groupTransactions(filteredTx, products), [filteredTx, products]);

  // Cálculos financeiros do período filtrado
  const custoRetiradas = useMemo(() => {
    return filteredTx
      .filter(t => t.tipo.toLowerCase() === 'retirada')
      .reduce((sum, t) => {
        const p = products.find(prod => prod.id === t.produto_id);
        const cost = p?.preco_custo || 0.0;
        return sum + (t.quantidade * cost);
      }, 0);
  }, [filteredTx, products]);

  const investimentoEntradas = useMemo(() => {
    return filteredTx
      .filter(t => t.tipo.toLowerCase() === 'abastecimento')
      .reduce((sum, t) => {
        const p = products.find(prod => prod.id === t.produto_id);
        const cost = p?.preco_custo || 0.0;
        return sum + (t.quantidade * cost);
      }, 0);
  }, [filteredTx, products]);

  // Sugestão de Compras (itens abaixo do mínimo)
  const itensParaComprar = useMemo(() => {
    return products.filter(p => {
      const qty = stockLevels[p.id] ?? 0;
      return qty < p.estoque_minimo;
    }).map(p => {
      const qty = stockLevels[p.id] ?? 0;
      const forn = fornecedores.find(f => f.id === p.fornecedor_id);
      return {
        ...p,
        saldo: qty,
        sugerido: p.estoque_minimo - qty,
        fornecedor_nome: forn ? forn.nome : 'Não definido'
      };
    });
  }, [products, stockLevels, fornecedores]);

  return (
    <div className="flex flex-col gap-8 animate-fade-in print:bg-white print:p-0">
      
      {/* Filtros de Relatório */}
      <div className="bg-white p-8 rounded-[2rem] border border-slate-200/80 shadow-sm print:hidden">
        <h3 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-2">
          <Filter className="w-5 h-5 text-appBlue" />
          Personalizar Relatório
        </h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
          <div>
            <label className="text-xs text-slate-400 font-bold uppercase block mb-1">Data Início</label>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-sm focus:outline-none focus:border-appBlue focus:bg-white" />
          </div>
          <div>
            <label className="text-xs text-slate-400 font-bold uppercase block mb-1">Data Fim</label>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-sm focus:outline-none focus:border-appBlue focus:bg-white" />
          </div>
          <div>
            <label className="text-xs text-slate-400 font-bold uppercase block mb-1">Colaborador</label>
            <select value={filterUser} onChange={e => setFilterUser(e.target.value)} className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-sm focus:outline-none focus:border-appBlue focus:bg-white">
              <option value="all">Todos</option>
              {users.map(u => (<option key={u.id} value={u.id}>{u.nome}</option>))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 font-bold uppercase block mb-1">Insumo</label>
            <select value={filterProduct} onChange={e => setFilterProduct(e.target.value)} className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-sm focus:outline-none focus:border-appBlue focus:bg-white">
              <option value="all">Todos</option>
              {products.map(p => (<option key={p.id} value={p.id}>{p.nome}</option>))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 font-bold uppercase block mb-1">Tipo de Evento</label>
            <select value={filterType} onChange={e => setFilterType(e.target.value)} className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-sm focus:outline-none focus:border-appBlue focus:bg-white">
              <option value="all">Todos</option>
              <option value="retirada">Retirada</option>
              <option value="abastecimento">Abastecimento</option>
            </select>
          </div>
        </div>
      </div>

      {/* Cards de Métricas do Relatório */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Retiradas (Física)</span>
          <span className="text-xl font-black text-rose-600 block mt-1 font-mono">{totalRetiradas} itens</span>
        </div>
        <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Custo Retiradas</span>
          <span className="text-xl font-black text-rose-650 block mt-1 font-mono">
            {custoRetiradas.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </span>
        </div>
        <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Entradas (Física)</span>
          <span className="text-xl font-black text-appGreen block mt-1 font-mono">{totalEntradas} itens</span>
        </div>
        <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Custo Entradas</span>
          <span className="text-xl font-black text-appGreen block mt-1 font-mono">
            {investimentoEntradas.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </span>
        </div>
        <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Mais Solicitado</span>
          <span className="text-sm font-black text-slate-800 block mt-2 truncate" title={mostWithdrawnItem}>{mostWithdrawnItem}</span>
        </div>
        <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Mais Ativo</span>
          <span className="text-sm font-black text-slate-800 block mt-2 truncate" title={mostActiveUser}>{mostActiveUser}</span>
        </div>
      </div>

      {/* Tabela de Resultados Agrupados */}
      <div className="bg-white rounded-[2.5rem] border border-slate-200/80 overflow-hidden shadow-sm">
        <div className="p-6 bg-slate-50/50 border-b border-slate-200/60 flex justify-between items-center print:hidden">
          <h3 className="text-sm font-black text-slate-700 uppercase tracking-widest flex items-center gap-2">
            <Calendar className="w-4 h-4 text-appBlue" />
            Resultados do Período
            <span className="text-xs font-bold text-slate-400 normal-case tracking-normal ml-2">
              ({txGroups.length} {txGroups.length === 1 ? 'evento' : 'eventos'} · {filteredTx.length} {filteredTx.length === 1 ? 'movimentação' : 'movimentações'})
            </span>
          </h3>
          <button 
            onClick={handleExportCSV}
            className="px-4 py-2 bg-appBlue text-white rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-appBlue-dark transition-colors shadow-lg shadow-appBlue/20"
          >
            <Download className="w-4 h-4" />
            Exportar CSV
          </button>
        </div>
        
        {/* Cabeçalho da tabela */}
        <div className="grid grid-cols-12 gap-2 px-6 py-3 bg-slate-50 border-b border-slate-200/60 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
          <div className="col-span-1"></div>
          <div className="col-span-3">Responsável</div>
          <div className="col-span-2">Tipo</div>
          <div className="col-span-3">Data / Hora</div>
          <div className="col-span-1 text-center">Itens</div>
          <div className="col-span-2 text-right pr-2">Quantidade</div>
        </div>

        {/* Linhas agrupadas */}
        <div className="divide-y divide-slate-100">
          {txGroups.length === 0 ? (
            <div className="p-10 text-center text-slate-400 font-bold italic">
              Nenhum registro encontrado para os filtros aplicados.
            </div>
          ) : (
            txGroups.map(group => {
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
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold border ${isRet ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100'}`}>
                        {isRet ? 'Retirada' : 'Entrada'}
                      </span>
                    </div>

                    {/* Data/Hora */}
                    <div className="col-span-3 font-mono text-xs text-slate-400">
                      {group.date.toLocaleString('pt-BR')}
                    </div>

                    {/* Itens */}
                    <div className="col-span-1 text-center">
                      {multi ? (
                        <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                          {group.count}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-300">1</span>
                      )}
                    </div>

                    {/* Quantidade total */}
                    <div className={`col-span-2 text-right pr-2 font-mono font-black text-sm ${isRet ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {isRet ? '−' : '+'}{group.total}
                    </div>
                  </button>

                   {/* Sub-itens expandidos */}
                  {isOpen && (
                    <div className="bg-slate-50/40 border-t border-slate-100">
                      {group.items.map((tx, idx) => {
                        const nome = products.find(p => p.id === tx.produto_id)?.nome || `Produto #${tx.produto_id}`;
                        return (
                          <div key={tx.id || tx.local_id || idx}
                            className="grid grid-cols-12 gap-2 pl-8 pr-6 py-2.5 items-center text-sm hover:bg-white/60 transition-colors">
                            <div className="col-span-6 text-slate-600 font-medium truncate">{nome}</div>
                            <div className="col-span-4 text-[11px] text-slate-400 truncate">{tx.observacao || '—'}</div>
                            <div className={`col-span-2 text-right pr-2 font-mono font-bold text-xs ${isRet ? 'text-rose-500' : 'text-emerald-500'}`}>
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
      </div>
      {/* Tabela de Sugestão de Compras */}
      <div className="bg-white rounded-[2.5rem] border border-slate-200/80 overflow-hidden shadow-sm">
        <div className="p-6 bg-slate-50/50 border-b border-slate-200/60 flex justify-between items-center print:hidden">
          <h3 className="text-sm font-black text-slate-700 uppercase tracking-widest flex items-center gap-2">
            <Truck className="w-4 h-4 text-appBlue" />
            Sugestão de Compras para Reposição
          </h3>
        </div>
        
        <div className="overflow-x-auto">
          {itensParaComprar.length === 0 ? (
            <div className="p-10 text-center text-slate-400 font-bold italic">
              Nenhum insumo está abaixo do estoque mínimo. Reposição ideal!
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b border-slate-200/60 text-xs font-bold uppercase tracking-wider">
                  <th className="p-4 pl-6">Insumo</th>
                  <th className="p-4 text-center">Saldo Atual</th>
                  <th className="p-4 text-center">Mínimo</th>
                  <th className="p-4 text-center text-appOrange">Faltante (Sugerido)</th>
                  <th className="p-4">Fornecedor Padrão</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {itensParaComprar.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 text-slate-650 text-xs">
                    <td className="p-4 pl-6 font-bold text-slate-800 text-sm">{item.nome}</td>
                    <td className="p-4 text-center font-mono font-semibold text-rose-500">{item.saldo} {item.unidade_medida}</td>
                    <td className="p-4 text-center font-mono text-slate-450">{item.estoque_minimo} {item.unidade_medida}</td>
                    <td className="p-4 text-center font-black font-mono text-appOrange text-sm">+{item.sugerido} {item.unidade_medida}</td>
                    <td className="p-4 font-bold text-slate-700">{item.fornecedor_nome}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

    </div>
  );
}

