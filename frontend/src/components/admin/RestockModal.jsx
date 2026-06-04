import React, { useState, useRef, useEffect } from 'react';
import { X, PackagePlus, ChevronDown } from 'lucide-react';

export default function RestockModal({
  showRestockForm,
  setShowRestockForm,
  restockData,
  setRestockData,
  products,
  handleRestockSubmit
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Fecha o dropdown ao clicar fora
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!showRestockForm) return null;

  const selectedProduct = products.find(p => String(p.id) === String(restockData.produto_id));

  const onSubmit = (e) => {
    e.preventDefault();
    if (!restockData.produto_id) {
      alert("Por favor, selecione um item para abastecer!");
      return;
    }
    handleRestockSubmit(e);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/60 backdrop-blur-md p-6 pt-16 md:items-center md:pt-6 animate-fade-in">
      <div className="w-full max-w-lg bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-2xl relative text-left">
        <button 
          onClick={() => setShowRestockForm(false)} 
          className="absolute right-6 top-6 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 border border-slate-200 active:scale-95 transition-all"
        >
          <X className="w-5 h-5" />
        </button>
        
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-10 h-10 bg-appGreen/10 rounded-xl flex items-center justify-center text-appGreen">
            <PackagePlus className="w-5 h-5" />
          </div>
          <h3 className="text-xl font-black text-slate-900">Abastecer Estoque</h3>
        </div>

        <form onSubmit={onSubmit} className="space-y-5">
          <div className="relative" ref={dropdownRef}>
            <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Item</label>
            
            {/* Botão que simula o campo do Select */}
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold flex justify-between items-center outline-none focus:border-appBlue focus:bg-white transition-all text-left"
            >
              <span className={selectedProduct ? 'text-slate-800' : 'text-slate-400'}>
                {selectedProduct ? selectedProduct.nome : 'Selecione...'}
              </span>
              <ChevronDown className="w-4 h-4 text-slate-500" />
            </button>
            
            {/* Lista suspensa simulando o Select padrão do navegador, abrindo estritamente para baixo */}
            {isOpen && (
              <div className="absolute top-[calc(100%+2px)] left-0 w-full bg-white border border-slate-300 rounded shadow-md z-50 max-h-60 overflow-y-auto py-0.5">
                <div
                  onClick={() => {
                    setRestockData({...restockData, produto_id: ""});
                    setIsOpen(false);
                  }}
                  className={`px-3 py-1.5 text-left text-sm font-normal cursor-pointer select-none transition-colors ${
                    !restockData.produto_id 
                      ? 'bg-[#0066cc] text-white' 
                      : 'text-slate-800 hover:bg-[#0066cc] hover:text-white'
                  }`}
                >
                  Selecione...
                </div>
                {products.map(p => (
                  <div
                    key={p.id}
                    onClick={() => {
                      setRestockData({...restockData, produto_id: String(p.id)});
                      setIsOpen(false);
                    }}
                    className={`px-3 py-1.5 text-left text-sm font-normal cursor-pointer select-none transition-colors ${
                      String(p.id) === String(restockData.produto_id) 
                        ? 'bg-[#0066cc] text-white' 
                        : 'text-slate-800 hover:bg-[#0066cc] hover:text-white'
                    }`}
                  >
                    {p.nome}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Quantidade</label>
              <input 
                type="number" 
                required 
                min={1} 
                value={restockData.quantidade} 
                onChange={e => setRestockData({...restockData, quantidade: e.target.value})} 
                className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-mono font-bold outline-none focus:border-appBlue focus:bg-white transition-all" 
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Lote</label>
              <input 
                type="text" 
                value={restockData.lote || ''} 
                onChange={e => setRestockData({...restockData, lote: e.target.value})} 
                placeholder="Ex: L1023"
                className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all" 
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest block mb-2 px-1">Data de Validade</label>
            <input 
              type="date" 
              value={restockData.data_validade || ''} 
              onChange={e => setRestockData({...restockData, data_validade: e.target.value})} 
              className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-bold outline-none focus:border-appBlue focus:bg-white transition-all" 
            />
          </div>

          <button 
            type="submit" 
            className="w-full py-4 mt-2 bg-appGreen hover:bg-appGreen/90 text-white font-black rounded-2xl shadow-xl shadow-appGreen/25 text-xs uppercase tracking-widest transition-all active:scale-95"
          >
            Confirmar Abastecimento
          </button>
        </form>
      </div>
    </div>
  );
}



