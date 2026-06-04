import React from 'react';
import { X, PackagePlus } from 'lucide-react';

export default function ProductModal({
  showProductForm,
  setShowProductForm,
  newProd,
  setNewProd,
  categorias,
  fornecedores = [],
  handleProductSubmit
}) {
  if (!showProductForm) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-6 animate-fade-in">
      <div className="w-full max-w-lg bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-2xl relative text-left">
        <button onClick={() => setShowProductForm(false)} className="absolute right-6 top-6 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 border border-slate-200 active:scale-95 transition-all"><X className="w-5 h-5" /></button>
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-10 h-10 bg-appBlue/10 rounded-xl flex items-center justify-center text-appBlue">
            <PackagePlus className="w-5 h-5" />
          </div>
          <h3 className="text-xl font-black text-slate-900">Novo Produto</h3>
        </div>
        
        <form onSubmit={handleProductSubmit} className="space-y-5">
          <div>
            <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Nome do Item</label>
            <input autoFocus type="text" required value={newProd.nome} onChange={e => setNewProd({...newProd, nome: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all" placeholder="Ex: Seringa Descartável 10ml" />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Categoria</label>
              <select value={newProd.categoria_id} onChange={e => {
                  const cat = categorias.find(c => c.id === parseInt(e.target.value));
                  setNewProd({...newProd, categoria_id: e.target.value, categoria: cat ? cat.nome : ''});
              }} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all">
                <option value="">Selecione...</option>
                {categorias.map(c => (<option key={c.id} value={c.id}>{c.nome}</option>))}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Unidade</label>
              <input type="text" required value={newProd.unidade_medida} onChange={e => setNewProd({...newProd, unidade_medida: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all" placeholder="Ex: UN, CX" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Preço de Custo (R$)</label>
              <input type="number" step="0.01" min="0" value={newProd.preco_custo || ''} onChange={e => setNewProd({...newProd, preco_custo: e.target.value ? parseFloat(e.target.value) : ''})} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-mono font-bold outline-none focus:border-appBlue focus:bg-white transition-all" placeholder="0,00" />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Preço de Venda (R$)</label>
              <input type="number" step="0.01" min="0" value={newProd.preco_venda || ''} onChange={e => setNewProd({...newProd, preco_venda: e.target.value ? parseFloat(e.target.value) : ''})} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-mono font-bold outline-none focus:border-appBlue focus:bg-white transition-all" placeholder="0,00" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Fornecedor Padrão</label>
              <select value={newProd.fornecedor_id || ''} onChange={e => setNewProd({...newProd, fornecedor_id: e.target.value ? parseInt(e.target.value) : ''})} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all">
                <option value="">Nenhum</option>
                {fornecedores.map(f => (<option key={f.id} value={f.id}>{f.nome}</option>))}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Estoque Mínimo</label>
              <input type="number" required value={newProd.estoque_minimo} onChange={e => setNewProd({...newProd, estoque_minimo: parseInt(e.target.value) || 0})} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-mono font-bold outline-none focus:border-appBlue focus:bg-white transition-all" />
            </div>
          </div>

          <button type="submit" className="w-full py-4 mt-2 bg-appBlue hover:bg-appBlue/90 text-white font-black rounded-2xl shadow-xl shadow-appBlue/25 text-xs uppercase tracking-widest transition-all active:scale-95">Confirmar Cadastro</button>
        </form>
      </div>
    </div>
  );
}
