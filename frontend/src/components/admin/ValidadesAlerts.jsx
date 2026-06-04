import React from 'react';
import { Calendar, ShieldAlert, AlertTriangle, CheckCircle } from 'lucide-react';

export default function ValidadesAlerts({ alertasValidade = [] }) {
  return (
    <div className="flex flex-col gap-6 animate-fade-in print:hidden">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-appBlue" />
          Alertas de Validade (Próximos 90 dias / Vencidos)
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {alertasValidade.length === 0 ? (
          <div className="col-span-full bg-white rounded-3xl border border-slate-200/80 p-12 text-center text-slate-400 font-bold flex flex-col items-center gap-3">
            <CheckCircle className="w-12 h-12 text-appGreen" />
            Nenhum lote vencido ou próximo do vencimento nos próximos 90 dias.
          </div>
        ) : (
          alertasValidade.map((alerta) => {
            const isVencido = alerta.status === 'vencido';
            return (
              <div 
                key={alerta.id} 
                className={`bg-white p-6 rounded-3xl border transition-all shadow-sm flex flex-col justify-between gap-4 ${
                  isVencido 
                    ? 'border-rose-250/30 bg-rose-50/10' 
                    : 'border-appOrange/30 bg-amber-50/5'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                      {alerta.unidade}
                    </span>
                    <h4 className="text-lg font-black text-slate-800 mt-1 leading-tight">
                      {alerta.nome_produto}
                    </h4>
                    {alerta.sku && (
                      <code className="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-500 font-mono font-bold uppercase mt-1.5 inline-block">
                        SKU: {alerta.sku}
                      </code>
                    )}
                  </div>
                  
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                    isVencido 
                      ? 'bg-rose-100/50 border-rose-200 text-rose-600 animate-pulse' 
                      : 'bg-amber-100/50 border-amber-200 text-appOrange'
                  }`}>
                    {isVencido ? <ShieldAlert className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-150">
                  <div>
                    <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider block">Lote</span>
                    <span className="text-sm font-bold text-slate-700 font-mono">{alerta.lote || 'Sem lote'}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider block">Quantidade</span>
                    <span className="text-sm font-black text-slate-800">{alerta.quantidade_atual} un</span>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-1 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-500">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span>Vence em: <strong>{new Date(alerta.data_validade).toLocaleDateString('pt-BR')}</strong></span>
                  </div>
                  
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                    isVencido 
                      ? 'bg-rose-100 text-rose-700 border border-rose-200' 
                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                  }`}>
                    {isVencido ? 'Vencido' : `Vence em ${alerta.dias_restantes} dias`}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
