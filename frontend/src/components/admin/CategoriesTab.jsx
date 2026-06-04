import React, { useState } from 'react';
import { Tag, Plus, Edit, Trash2, X, CheckCircle, AlertCircle } from 'lucide-react';

export default function CategoriesTab({
  categorias,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewCategoryName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [error, setError] = useState(null);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddCategory(newName.trim());
    setNewCategoryName('');
    setShowAddForm(false);
  };

  const handleUpdate = (e) => {
    e.preventDefault();
    if (!editName.trim()) return;
    onUpdateCategory(editingId, editName.trim());
    setEditingId(null);
    setEditName('');
  };

  const handleDelete = async (id) => {
    if (window.confirm("Deseja realmente excluir esta categoria? Ela não deve possuir produtos vinculados.")) {
        try {
            await onDeleteCategory(id);
            setError(null);
        } catch (err) {
            setError(err.response?.data?.detail || "Erro ao excluir categoria.");
            setTimeout(() => setError(null), 5000);
        }
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-fade-in print:hidden">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
          <Tag className="w-5 h-5 text-appBlue" />
          Gerenciar Categorias
        </h3>
        
        <button
          onClick={() => setShowAddForm(true)}
          className="px-4 py-2.5 rounded-xl bg-appBlue hover:bg-appBlue/90 text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Nova Categoria
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-100 p-4 rounded-2xl flex items-center gap-3 text-rose-600 text-sm font-bold">
            <AlertCircle className="w-5 h-5" />
            {error}
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200/60 text-xs font-bold uppercase tracking-wider">
                <th className="p-4 pl-6">Nome da Categoria</th>
                <th className="p-4 text-right pr-6 w-32">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categorias.length === 0 ? (
                <tr>
                    <td colSpan="2" className="p-10 text-center text-slate-400 font-bold italic">Nenhuma categoria cadastrada.</td>
                </tr>
              ) : (
                categorias.map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-50/50 text-slate-650 transition-all text-sm group">
                    <td className="p-4 pl-6 font-bold text-slate-800 text-base">
                      {cat.nome}
                    </td>
                    <td className="p-4 pr-6 text-right space-x-2">
                      <button
                        onClick={() => {
                            setEditingId(cat.id);
                            setEditName(cat.nome);
                        }}
                        className="p-2 text-slate-400 hover:text-appBlue hover:bg-appBlue/5 rounded-lg transition-all"
                        title="Editar Nome"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(cat.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                        title="Excluir Categoria"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal - Nova Categoria */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-6">
          <div className="w-full max-w-md bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-2xl relative animate-scale-up text-left">
            <button onClick={() => { setShowAddForm(false); setNewCategoryName(''); }} className="absolute right-6 top-6 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 border border-slate-200 active:scale-95 transition-all"><X className="w-5 h-5" /></button>
            <div className="flex items-center gap-2.5 mb-6">
              <div className="w-10 h-10 bg-appBlue/10 rounded-xl flex items-center justify-center text-appBlue">
                <Tag className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-black text-slate-900">Nova Categoria</h3>
            </div>
            <form onSubmit={handleAdd} className="space-y-6">
              <div>
                <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Nome da Categoria</label>
                <input 
                  autoFocus
                  required
                  value={newName}
                  onChange={e => setNewCategoryName(e.target.value)}
                  placeholder="Ex: Material Cirúrgico"
                  className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all"
                />
              </div>
              <div className="flex gap-4">
                <button type="button" onClick={() => { setShowAddForm(false); setNewCategoryName(''); }} className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-500 font-bold rounded-2xl text-sm transition-all active:scale-95">Cancelar</button>
                <button type="submit" className="flex-grow py-4 bg-appBlue hover:bg-appBlue/90 text-white font-black rounded-2xl shadow-xl shadow-appBlue/25 text-xs uppercase tracking-widest transition-all active:scale-95">Criar Categoria</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal - Editar Categoria */}
      {editingId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-6">
          <div className="w-full max-w-md bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-2xl relative animate-scale-up text-left">
            <button onClick={() => { setEditingId(null); setEditName(''); }} className="absolute right-6 top-6 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 border border-slate-200 active:scale-95 transition-all"><X className="w-5 h-5" /></button>
            <div className="flex items-center gap-2.5 mb-6">
              <div className="w-10 h-10 bg-appBlue/10 rounded-xl flex items-center justify-center text-appBlue">
                <Tag className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-black text-slate-900">Editar Categoria</h3>
            </div>
            <form onSubmit={handleUpdate} className="space-y-6">
              <div>
                <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Nome da Categoria</label>
                <input 
                  autoFocus
                  required
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all"
                />
              </div>
              <div className="flex gap-4">
                <button type="button" onClick={() => { setEditingId(null); setEditName(''); }} className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-500 font-bold rounded-2xl text-sm transition-all active:scale-95">Cancelar</button>
                <button type="submit" className="flex-grow py-4 bg-appBlue hover:bg-appBlue/90 text-white font-black rounded-2xl shadow-xl shadow-appBlue/25 text-xs uppercase tracking-widest transition-all active:scale-95">Salvar Alterações</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
