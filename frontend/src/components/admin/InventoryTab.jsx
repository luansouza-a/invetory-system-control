import React from 'react';
import { Package, Upload, Plus, ShieldAlert, CheckCircle } from 'lucide-react';

export default function InventoryTab({ 
  products, 
  stockLevels, 
  setShowXmlModal, 
  setShowRestockForm, 
  setShowProductForm 
}) {
  return (
    <div className="flex flex-col gap-6 animate-fade-in print:hidden">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
          <Package className="w-5 h-5 text-appBlue" />
          Itens Cadastrados no Almoxarifado
        </h3>
        
        <div className="flex flex-wrap gap-3 w-full sm:w-auto">
          <button
            onClick={() => setShowXmlModal(true)}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-sm"
          >
            <Upload className="w-4 h-4 text-appBlue" />
            Importar XML (NF-e)
          </button>
          <button
            onClick={() => setShowRestockForm(true)}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-appGreen hover:bg-appGreen/90 text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Abastecer Estoque
          </button>
          <button
            onClick={() => setShowProductForm(true)}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-appBlue hover:bg-appBlue/90 text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Cadastrar Novo Item
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200/60 text-xs font-bold uppercase tracking-wider">
                <th className="p-4 pl-6 w-24">ID</th>
                <th className="p-4">Nome do Item</th>
                <th className="p-4">SKU</th>
                <th className="p-4">Categoria</th>
                <th className="p-4 text-center">Mínimo Exigido</th>
                <th className="p-4 text-center">Quantidade Atual</th>
                <th className="p-4 pr-6 w-44">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((prod) => {
                const qty = stockLevels[prod.id] ?? 0;
                const isLow = qty < prod.estoque_minimo;
                return (
                  <tr key={prod.id} className="hover:bg-slate-50/50 text-slate-650 transition-all text-sm">
                    <td className="p-4 pl-6 font-mono text-slate-450">#{prod.id}</td>
                    <td className="p-4 font-bold text-slate-800 text-base">{prod.nome}</td>
                    <td className="p-4 font-mono text-slate-500 font-bold uppercase text-xs">{prod.sku || '—'}</td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 border border-slate-200 text-slate-600">
                        {prod.categoria}
                      </span>
                    </td>
                    <td className="p-4 text-center font-mono font-semibold text-slate-500">{prod.estoque_minimo} {prod.unidade_medida}</td>
                    <td className="p-4 text-center font-black font-mono text-base">
                      <span className={isLow ? 'text-appOrange' : 'text-appGreen'}>
                        {qty}
                      </span>{' '}
                      <span className="text-xs text-slate-400 font-normal">{prod.unidade_medida}</span>
                    </td>
                    <td className="p-4 pr-6">
                      {qty === 0 ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-50 text-rose-600 border border-rose-100 rounded-full text-xs font-bold animate-pulse">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          Esgotado
                        </span>
                      ) : isLow ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-appOrange/5 text-appOrange border border-appOrange/10 rounded-full text-xs font-bold animate-pulse">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          Abaixo do Mínimo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-appGreen/5 text-appGreen border border-appGreen/10 rounded-full text-xs font-bold">
                          <CheckCircle className="w-3.5 h-3.5" />
                          Estável
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
