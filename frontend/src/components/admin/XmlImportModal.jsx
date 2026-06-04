import React, { useState } from 'react';
import { X, Upload, Package, CheckCircle, RefreshCw, Truck } from 'lucide-react';

export default function XmlImportModal({
  showXmlModal,
  setShowXmlModal,
  xmlFile,
  setXmlFile,
  parsedItems,
  setParsedItems,
  xmlResponsavel,
  setXmlResponsavel,
  xmlFornecedorNome,
  xmlFornecedorCnpj,
  xmlImportResult,
  setXmlImportResult,
  xmlLoading,
  setXmlLoading,
  xmlError,
  setXmlError,
  handleXmlFileChange,
  handleXmlSubmit,
  updateParsedItem,
  categorias
}) {
  if (!showXmlModal) return null;

  const [sessionNewCategories, setSessionNewCategories] = useState([]);

  const handleNewCategoryNameChange = (index, name) => {
    updateParsedItem(index, 'nova_categoria_nome', name);
  };

  const isCompact = parsedItems.length === 0 || !!xmlImportResult;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-6 animate-fade-in text-left">
      <div className={`bg-white w-full ${isCompact ? 'max-w-lg' : 'max-w-5xl'} p-8 rounded-[2.5rem] border border-slate-200 shadow-2xl relative max-h-[90vh] overflow-hidden flex flex-col transition-all duration-300`}>
        <button
          onClick={() => {
            setShowXmlModal(false);
            setXmlFile(null);
            setParsedItems([]);
            setXmlImportResult(null);
            setXmlError(null);
          }}
          className="absolute right-6 top-6 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 border border-slate-200 active:scale-95 transition-all z-10"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6">
          <h3 className="text-2xl font-black text-slate-900 mb-2 flex items-center gap-3">
            <Upload className="w-6 h-6 text-appBlue" />
            Importação de NF-e
          </h3>
          <p className="text-sm text-slate-400 font-bold">Classifique os insumos da nota fiscal para entrada no estoque.</p>
        </div>

        <div className="flex-grow overflow-y-auto pr-2 custom-scrollbar">
          {!xmlImportResult ? (
            parsedItems.length === 0 ? (
              <div className="flex flex-col gap-6 py-12">
                <div className="border-4 border-dashed border-slate-100 rounded-[3rem] p-16 text-center hover:border-appBlue/30 hover:bg-slate-50/50 transition-all group cursor-pointer relative">
                  <input
                    type="file"
                    accept=".xml"
                    required
                    onChange={handleXmlFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-20 h-20 bg-appBlue/10 text-appBlue rounded-[2rem] flex items-center justify-center group-hover:scale-110 transition-transform shadow-inner">
                      <Upload className="w-10 h-10" />
                    </div>
                    <div>
                      <span className="text-xl font-black text-slate-800 block">Arraste o arquivo XML</span>
                      <span className="text-sm text-slate-400 font-bold mt-1 block tracking-tight">Ou clique para selecionar manualmente</span>
                    </div>
                  </div>
                </div>
                {xmlError && (
                  <div className="text-sm text-rose-650 font-black bg-rose-50 border-2 border-rose-100 p-5 rounded-[1.5rem] flex items-center gap-4">
                    <X className="w-6 h-6" />
                    {xmlError}
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleXmlSubmit} className="flex flex-col gap-6 pb-4">

                {/* Cabeçalho de Configuração Simples */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-50 border border-slate-200 rounded-3xl p-6">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block px-1">Arquivo Carregado</label>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col justify-center text-xs font-bold text-slate-650 h-[58px]">
                      <span className="truncate">{xmlFile?.name}</span>
                      {xmlFornecedorNome && (
                        <span className="text-[9px] text-appBlue font-black mt-1 flex items-center gap-1 uppercase truncate" title={xmlFornecedorNome}>
                          <Truck className="w-3 h-3 flex-shrink-0" />
                          {xmlFornecedorNome}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block px-1">CNPJ Emitente</label>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center text-xs font-bold text-slate-650 font-mono h-[58px]">
                      {xmlFornecedorCnpj || 'Não identificado'}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block px-1">Responsável pela Entrada</label>
                    <input
                      type="text"
                      required
                      value={xmlResponsavel}
                      onChange={e => setXmlResponsavel(e.target.value)}
                      className="w-full p-4 rounded-2xl bg-white border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue transition-all h-[58px]"
                    />
                  </div>
                </div>

                {/* Grid de Itens Baseado no Design Padrão do Inventário */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center px-1">
                    <span className="text-xs font-black text-slate-400 uppercase tracking-widest block">Conferência de Itens ({parsedItems.length})</span>
                  </div>

                  <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-slate-500 border-b border-slate-200/60 text-xs font-bold uppercase tracking-wider">
                            <th className="p-3 pl-5">Nome do Insumo (XML)</th>
                            <th className="p-3 text-center">Quantidade</th>
                            <th className="p-3 text-center">Custo Unit. (R$)</th>
                            <th className="p-3 text-center">Lote / Validade</th>
                            <th className="p-3 text-center">Mín. Exigido</th>
                            <th className="p-3 w-[260px]">Classificação de Categoria</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {parsedItems.map((item, index) => (
                            <tr key={index} className="hover:bg-slate-50/50 text-slate-650 transition-all text-xs">
                              <td className="p-3 pl-5 font-bold text-slate-800 text-xs max-w-xs truncate" title={item.nome}>
                                {item.nome}
                              </td>
                              <td className="p-3 text-center font-black font-mono text-sm text-appBlue">
                                {item.quantidade} <span className="text-[9px] text-slate-400 font-normal font-sans uppercase">{item.unidade_medida}</span>
                              </td>
                              <td className="p-3 text-center">
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={item.preco_custo}
                                  onChange={e => updateParsedItem(index, 'preco_custo', parseFloat(e.target.value) || 0.0)}
                                  className="w-20 p-1.5 rounded-lg bg-white border border-slate-200 text-slate-800 text-xs font-mono font-bold text-center outline-none focus:border-appBlue transition-all"
                                />
                              </td>
                              <td className="p-3 text-center space-y-1.5">
                                <input
                                  type="text"
                                  placeholder="Lote"
                                  value={item.lote || ''}
                                  onChange={e => updateParsedItem(index, 'lote', e.target.value)}
                                  className="w-24 p-1 rounded-lg bg-white border border-slate-200 text-slate-800 text-[10px] font-bold text-center block mx-auto outline-none focus:border-appBlue transition-all font-mono"
                                />
                                <input
                                  type="date"
                                  value={item.data_validade || ''}
                                  onChange={e => updateParsedItem(index, 'data_validade', e.target.value)}
                                  className="w-28 p-1 rounded-lg bg-white border border-slate-200 text-slate-800 text-[9px] text-center block mx-auto outline-none focus:border-appBlue transition-all"
                                />
                              </td>
                              <td className="p-3 text-center">
                                <input
                                  type="number"
                                  min="0"
                                  value={item.estoque_minimo}
                                  onChange={e => updateParsedItem(index, 'estoque_minimo', parseInt(e.target.value) || 0)}
                                  className="w-12 p-1.5 rounded-lg bg-white border border-slate-200 text-slate-800 text-xs font-mono font-bold text-center outline-none focus:border-appBlue transition-all"
                                />
                              </td>
                              <td className="p-3 w-[260px] py-2">
                                <div className="flex flex-col gap-1.5">
                                  <div className="flex justify-between items-center px-0.5">
                                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Categoria</span>
                                    <div className="flex gap-2.5">
                                      <button
                                        type="button"
                                        onClick={() => updateParsedItem(index, 'categoriaMode', 'existing')}
                                        className={`text-[9px] font-black uppercase tracking-wider transition-colors ${item.categoriaMode === 'existing' ? 'text-appBlue underline' : 'text-slate-350 hover:text-slate-500'}`}
                                      >
                                        Existente
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => updateParsedItem(index, 'categoriaMode', 'new')}
                                        className={`text-[9px] font-black uppercase tracking-wider transition-colors ${item.categoriaMode === 'new' ? 'text-appBlue underline' : 'text-slate-350 hover:text-slate-500'}`}
                                      >
                                        + Nova
                                      </button>
                                    </div>
                                  </div>

                                  {item.categoriaMode === 'existing' ? (
                                    <select
                                      value={item.categoria_id}
                                      onChange={e => updateParsedItem(index, 'categoria_id', e.target.value)}
                                      className="w-full p-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold outline-none focus:border-appBlue focus:bg-white transition-all"
                                      required
                                    >
                                      <option value="">Selecione...</option>
                                      {categorias.map(c => (<option key={c.id} value={c.id}>{c.nome}</option>))}
                                      {sessionNewCategories.map((name, i) => (
                                        <option key={`session-${i}`} value={`FIXED:${name}`}>{name}</option>
                                      ))}
                                    </select>
                                  ) : (
                                    <div className="flex gap-1.5">
                                      <input
                                        type="text"
                                        placeholder="Nome da categoria..."
                                        value={item.nova_categoria_nome || ''}
                                        onChange={e => handleNewCategoryNameChange(index, e.target.value)}
                                        className="flex-grow p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold outline-none focus:border-appBlue focus:bg-white transition-all text-slate-700"
                                        required={item.categoriaMode === 'new'}
                                      />
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const name = item.nova_categoria_nome ? item.nova_categoria_nome.trim() : '';
                                          if (name && !sessionNewCategories.includes(name)) {
                                            setSessionNewCategories([...sessionNewCategories, name]);
                                            updateParsedItem(index, 'categoriaMode', 'existing');
                                            updateParsedItem(index, 'categoria_id', `FIXED:${name}`);
                                          }
                                        }}
                                        className="px-3.5 py-2 bg-appBlue hover:bg-appBlue/90 text-white rounded-lg text-[9px] font-black uppercase tracking-widest active:scale-95 transition-all shadow-sm flex-shrink-0"
                                      >
                                        Criar
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </td>

                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                <div className="sticky bottom-0 bg-white/95 backdrop-blur-sm pt-6 pb-2 border-t border-slate-100 flex gap-4">
                  <button type="button" onClick={() => { setShowXmlModal(false); setParsedItems([]); }} className="px-10 py-4 bg-slate-100 text-slate-500 font-bold rounded-2xl text-sm">Cancelar</button>
                  <button type="submit" disabled={xmlLoading} className="flex-grow py-4 bg-appBlue text-white font-black rounded-2xl shadow-xl shadow-appBlue/20 flex items-center justify-center gap-3 uppercase text-xs tracking-widest transition-all active:scale-95">
                    {xmlLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <><CheckCircle className="w-5 h-5" /> Confirmar e Abastecer</>}
                  </button>
                </div>
              </form>
            )
          ) : (
            <div className="py-20 flex flex-col items-center text-center animate-scale-up">
              <div className="w-24 h-24 bg-appGreen/10 text-appGreen rounded-full flex items-center justify-center mb-6 shadow-inner"><CheckCircle className="w-12 h-12" /></div>
              <h4 className="text-3xl font-black text-slate-900 mb-3">Sucesso!</h4>
              <p className="text-slate-500 font-bold mb-8 max-w-sm">A nota fiscal foi processada e o estoque atualizado na unidade Totem Principal.</p>
              <button onClick={() => { setShowXmlModal(false); setXmlImportResult(null); setParsedItems([]); }} className="px-12 py-5 bg-appBlue text-white font-black rounded-2xl shadow-xl active:scale-95 uppercase text-xs tracking-widest">Fechar Painel</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
