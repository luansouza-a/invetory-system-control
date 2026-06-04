import React from 'react';
import { X } from 'lucide-react';

export function UserFormModal({
  showUserForm,
  setShowUserForm,
  newUser,
  setNewUser,
  handleUserSubmit
}) {
  if (!showUserForm) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-6 animate-fade-in">
        <div className="w-full max-w-md bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-2xl relative text-left">
            <button onClick={() => setShowUserForm(false)} className="absolute right-6 top-6 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 border border-slate-200 active:scale-95 transition-all"><X className="w-5 h-5" /></button>
            <h3 className="text-2xl font-black text-slate-900 mb-8">Novo Colaborador</h3>
            <form onSubmit={handleUserSubmit} className="space-y-6">
                <div>
                    <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Nome Completo</label>
                    <input autoFocus required value={newUser.nome} onChange={e => setNewUser({...newUser, nome: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all" />
                </div>
                <div>
                    <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Cargo</label>
                    <input required value={newUser.cargo} onChange={e => setNewUser({...newUser, cargo: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all" />
                </div>
                <div className="pt-2 flex flex-col gap-3">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest text-center mb-1">O token do crachá será gerado automaticamente.</p>
                    <button type="submit" className="w-full py-4 bg-appBlue hover:bg-appBlue/90 text-white font-black rounded-2xl shadow-xl shadow-appBlue/25 text-xs uppercase tracking-widest transition-all active:scale-95">Salvar e Gerar Token</button>
                </div>
            </form>
        </div>
    </div>
  );
}

export function EditUserModal({
  showEditUserForm,
  setShowEditUserForm,
  editingUser,
  setEditingUser,
  handleEditUserSubmit
}) {
  if (!showEditUserForm || !editingUser) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-6 animate-fade-in">
      <div className="w-full max-w-md bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-2xl relative text-left">
        <button onClick={() => { setShowEditUserForm(false); setEditingUser(null); }} className="absolute right-6 top-6 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 border border-slate-200 active:scale-95 transition-all"><X className="w-5 h-5" /></button>
        <h3 className="text-xl font-black text-slate-900 mb-6">Editar Colaborador</h3>
        <form onSubmit={handleEditUserSubmit} className="space-y-6">
          <div>
            <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Nome Completo</label>
            <input type="text" autoFocus required value={editingUser.nome} onChange={e => setEditingUser({...editingUser, nome: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all" />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Cargo</label>
            <input type="text" required value={editingUser.cargo} onChange={e => setEditingUser({...editingUser, cargo: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all" />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Status de Cadastro</label>
            <select value={editingUser.ativo ? 'true' : 'false'} onChange={e => setEditingUser({...editingUser, ativo: e.target.value === 'true'})} className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all">
              <option value="true">Ativo</option><option value="false">Inativo</option>
            </select>
          </div>
          <button type="submit" className="w-full py-4 mt-2 bg-appBlue hover:bg-appBlue/90 text-white font-black rounded-2xl shadow-xl shadow-appBlue/25 text-xs uppercase tracking-widest transition-all active:scale-95">Confirmar Alterações</button>
        </form>
      </div>
    </div>
  );
}
