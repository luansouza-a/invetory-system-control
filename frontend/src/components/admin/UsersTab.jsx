import React from 'react';
import { Users, Plus, Eye, EyeOff, RefreshCw, Edit, Printer } from 'lucide-react';

export default function UsersTab({
  users,
  showTokenId,
  toggleTokenVisibility,
  setShowUserForm,
  setSelectedBadgeUser,
  onRegenerateQr,
  setEditingUser,
  setShowEditUserForm
}) {
  return (
    <div className="flex flex-col gap-6 animate-fade-in print:hidden">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
          <Users className="w-5 h-5 text-appBlue" />
          Colaboradores Cadastrados (Acesso QR)
        </h3>
        
        <button
          onClick={() => setShowUserForm(true)}
          className="px-4 py-2.5 rounded-xl bg-appBlue hover:bg-appBlue/90 text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Novo Colaborador
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200/60 text-xs font-bold uppercase tracking-wider">
                <th className="p-4 pl-6">Nome</th>
                <th className="p-4">Cargo</th>
                <th className="p-4">Status QR</th>
                <th className="p-4">Token</th>
                <th className="p-4 pr-6 text-right w-32">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/50 text-slate-650 text-sm">
                  <td className="p-4 pl-6 font-bold text-slate-800 text-base">{u.nome}</td>
                  <td className="p-4">{u.cargo}</td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                      u.qr_revoked ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
                    }`}>
                      {u.qr_revoked ? 'Revogado' : 'Ativo'}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <code className="text-xs bg-slate-100 px-3 py-1.5 rounded-lg font-mono text-slate-600">
                        {showTokenId[u.id] ? (u.qr_token || '********') : '••••••••••••••••'}
                      </code>
                      <button onClick={() => toggleTokenVisibility(u.id)} className="text-slate-400 hover:text-appBlue">
                        {showTokenId[u.id] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </td>
                  <td className="p-4 pr-6 text-right space-x-1">
                    <button
                      onClick={() => setSelectedBadgeUser(u)}
                      className="p-2 text-appBlue hover:bg-appBlue/10 rounded-lg active:scale-95 animate-fade-in"
                      title="Visualizar / Imprimir Crachá"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onRegenerateQr(u.id)}
                      className="p-2 text-appBlue hover:bg-appBlue/10 rounded-lg active:scale-95"
                      title="Regerar Crachá"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        setEditingUser({ id: u.id, nome: u.nome, cargo: u.cargo, ativo: u.ativo });
                        setShowEditUserForm(true);
                      }}
                      className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
