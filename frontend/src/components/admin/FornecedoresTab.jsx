import React, { useState } from 'react';
import { Truck, Plus, Edit, Trash2, X, Check, Save } from 'lucide-react';

export default function FornecedoresTab({
  fornecedores = [],
  onAddFornecedor,
  onUpdateFornecedor,
  onDeleteFornecedor
}) {
  const [showModal, setShowModal] = useState(false);
  const [editingFornecedor, setEditingFornecedor] = useState(null);
  
  // Estado do Formulário
  const [formData, setFormData] = useState({
    nome: '',
    cnpj: '',
    telefone: '',
    email: ''
  });

  const handleOpenAdd = () => {
    setEditingFornecedor(null);
    setFormData({ nome: '', cnpj: '', telefone: '', email: '' });
    setShowModal(true);
  };

  const handleOpenEdit = (f) => {
    setEditingFornecedor(f);
    setFormData({
      nome: f.nome,
      cnpj: f.cnpj || '',
      telefone: f.telefone || '',
      email: f.email || ''
    });
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.nome.trim()) return;

    if (editingFornecedor) {
      onUpdateFornecedor(editingFornecedor.id, formData);
    } else {
      onAddFornecedor(formData);
    }
    setShowModal(false);
  };

  return (
    <div className="flex flex-col gap-6 animate-fade-in print:hidden">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
          <Truck className="w-5 h-5 text-appBlue" />
          Fornecedores Cadastrados
        </h3>
        
        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 rounded-xl bg-appBlue hover:bg-appBlue/90 text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Novo Fornecedor
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          {fornecedores.length === 0 ? (
            <div className="p-12 text-center text-slate-400 font-bold">
              Nenhum fornecedor cadastrado até o momento.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b border-slate-200/60 text-xs font-bold uppercase tracking-wider">
                  <th className="p-4 pl-6">Nome do Fornecedor</th>
                  <th className="p-4">CNPJ</th>
                  <th className="p-4">Telefone</th>
                  <th className="p-4">E-mail</th>
                  <th className="p-4 pr-6 text-right w-32">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fornecedores.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/50 text-slate-650 text-sm">
                    <td className="p-4 pl-6 font-bold text-slate-800 text-base">{f.nome}</td>
                    <td className="p-4 font-mono text-xs">{f.cnpj || '—'}</td>
                    <td className="p-4">{f.telefone || '—'}</td>
                    <td className="p-4 text-xs font-semibold">{f.email || '—'}</td>
                    <td className="p-4 pr-6 text-right space-x-1">
                      <button
                        onClick={() => handleOpenEdit(f)}
                        className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
                        title="Editar Fornecedor"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Deseja realmente excluir o fornecedor "${f.nome}"?`)) {
                            onDeleteFornecedor(f.id);
                          }
                        }}
                        className="p-2 text-rose-500 hover:bg-rose-550/10 rounded-lg"
                        title="Excluir Fornecedor"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal de Formulário (Add/Edit) */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-6 animate-fade-in text-left">
          <div className="bg-white w-full max-w-lg p-8 rounded-[2.5rem] border border-slate-200 shadow-2xl relative animate-scale-up">
            <button
              onClick={() => setShowModal(false)}
              className="absolute right-6 top-6 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 border border-slate-200 active:scale-95 transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6">
              <span className="text-xs uppercase tracking-widest font-black text-appBlue">
                {editingFornecedor ? 'Editar Registro' : 'Novo Cadastro'}
              </span>
              <h3 className="text-2xl font-black text-slate-900 mt-1 flex items-center gap-3">
                <Truck className="w-6 h-6 text-appBlue" />
                {editingFornecedor ? 'Editar Fornecedor' : 'Cadastrar Fornecedor'}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block px-1">Nome / Razão Social</label>
                <input
                  type="text"
                  required
                  value={formData.nome}
                  onChange={e => setFormData({ ...formData, nome: e.target.value })}
                  placeholder="Ex: Comercial Econ Ltda"
                  className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block px-1">CNPJ</label>
                <input
                  type="text"
                  value={formData.cnpj}
                  onChange={e => setFormData({ ...formData, cnpj: e.target.value })}
                  placeholder="Ex: 00.000.000/0001-00"
                  className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block px-1">Telefone</label>
                  <input
                    type="text"
                    value={formData.telefone}
                    onChange={e => setFormData({ ...formData, telefone: e.target.value })}
                    placeholder="(00) 00000-0000"
                    className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block px-1">E-mail</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="vendas@fornecedor.com"
                    className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="w-1/3 py-4 bg-slate-100 text-slate-500 font-bold rounded-2xl text-sm transition-all active:scale-95"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-grow py-4 bg-appBlue text-white font-black rounded-2xl shadow-xl shadow-appBlue/20 flex items-center justify-center gap-2 uppercase text-xs tracking-widest transition-all active:scale-95"
                >
                  <Save className="w-4 h-4" />
                  Salvar Fornecedor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
