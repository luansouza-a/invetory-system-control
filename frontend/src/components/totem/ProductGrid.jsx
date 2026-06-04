import React, { useState } from 'react';
import { Package, Search, Sparkles, ShoppingBag } from 'lucide-react';

export default function ProductGrid({ products = [], stockLevels = {}, onSelectProduct, sacola = {} }) {
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [searchTerm, setSearchTerm] = useState('');

  // Extrair categorias unicas
  const categories = ['Todos', ...new Set(products.map((p) => p.categoria))];

  // Filtrar produtos com base na busca e na categoria selecionada
  const filteredProducts = products.filter((product) => {
    const matchesCategory = selectedCategory === 'Todos' || product.categoria === selectedCategory;
    const matchesSearch = product.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          product.categoria.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Mapeamento de cores para categorias para design vibrante no Light Mode
  const getCategoryColor = (cat) => {
    const colors = {
      'Medicação': 'from-sky-50 to-white border-sky-100 text-sky-700 hover:border-sky-300',
      'Consumíveis': 'from-amber-50 to-white border-amber-100 text-amber-700 hover:border-amber-300',
      'Equipamentos': 'from-purple-50/10 to-white border-purple-100 text-purple-700 hover:border-purple-300',
      'Higiene': 'from-emerald-50 to-white border-emerald-100 text-emerald-700 hover:border-emerald-300',
      'Escritório': 'from-slate-50 to-white border-slate-150 text-slate-750 hover:border-slate-350',
    };
    return colors[cat] || 'from-teal-50 to-white border-teal-100 text-teal-700 hover:border-teal-300';
  };

  const handleProductTap = (product) => {
    if (navigator.vibrate) {
      navigator.vibrate(20);
    }
    onSelectProduct(product);
  };

  return (
    <div className="w-full flex flex-col h-full animate-fade-in">
      {/* Busca e Categorias */}
      <div className="mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Barra de Busca Gigante */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar produto..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white border border-slate-200 text-slate-800 placeholder-slate-400 text-lg focus:outline-none focus:border-appBlue transition-all shadow-sm"
          />
        </div>

        {/* Chips de Categoria Gigantes (Scroll Horizontal) */}
        <div className="flex gap-2.5 w-full overflow-x-auto pb-2 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-6 py-3.5 rounded-2xl text-base font-bold border whitespace-nowrap transition-all active:scale-95 flex-shrink-0 ${
                selectedCategory === cat
                  ? 'bg-appBlue border-appBlue text-white shadow-md shadow-appBlue/20 scale-105'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid de Produtos */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 pr-2 custom-scrollbar">
        {filteredProducts.map((product) => {
          const qty = stockLevels[product.id] ?? 0;
          const belowMin = qty < product.estoque_minimo;
          const qtyNaSacola = sacola[product.id] || 0;

          return (
            <button
              key={product.id}
              onClick={() => handleProductTap(product)}
              className={`tactile-btn relative flex flex-col justify-between p-6 rounded-3xl bg-gradient-to-br ${getCategoryColor(
                product.categoria
              )} border shadow-sm text-left overflow-hidden min-h-[170px] transition-all duration-300 ${
                qtyNaSacola > 0 ? 'ring-2 ring-appOrange border-appOrange/50 shadow-md' : 'hover:shadow-md'
              }`}
            >
              {/* Efeito Glow para estoque abaixo do minimo */}
              {belowMin && (
                <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-full blur-2xl -mr-8 -mt-8 animate-pulse pointer-events-none" />
              )}

              {/* Badge de quantidade na Sacola */}
              {qtyNaSacola > 0 && (
                <div className="absolute top-3 right-3 bg-appOrange text-slate-950 font-black text-xs px-2.5 py-1 rounded-xl flex items-center gap-1 shadow-md animate-scale-up">
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>+{qtyNaSacola}</span>
                </div>
              )}

              {/* Cabecalho do Card */}
              <div className={qtyNaSacola > 0 ? "pr-10" : "pr-1"}>
                <div className="flex justify-between items-start mb-2">
                  <span className="text-[10px] uppercase tracking-widest font-black opacity-60 text-slate-500">
                    {product.categoria}
                  </span>
                </div>
                <h3 className="text-[15px] font-extrabold text-slate-800 line-clamp-2 leading-tight break-words">
                  {product.nome}
                </h3>
              </div>

              {/* Status do Estoque Local */}
              <div className="mt-4 flex items-end justify-between">
                <div>
                  <div className="text-[10px] uppercase font-bold opacity-60 text-slate-500">Saldo local</div>
                  <div className="flex items-baseline gap-1">
                    <span className={`text-2xl font-black ${belowMin ? 'text-rose-500' : 'text-slate-855'}`}>
                      {qty}
                    </span>
                    <span className="text-xs opacity-60 font-semibold text-slate-500">{product.unidade_medida}</span>
                  </div>
                </div>

                {qty === 0 ? (
                  <span className="text-[9px] uppercase font-black px-2.5 py-1 bg-rose-50 text-rose-600 rounded-full border border-rose-250 animate-pulse">
                    Esgotado
                  </span>
                ) : belowMin ? (
                  <span className="text-[9px] uppercase font-black px-2.5 py-1 bg-amber-50 text-amber-600 rounded-full border border-amber-250 animate-pulse">
                    Repor
                  </span>
                ) : null}
              </div>
            </button>
          );
        })}

        {filteredProducts.length === 0 && (
          <div className="col-span-full py-16 flex flex-col items-center justify-center text-slate-400 border border-dashed border-slate-200 rounded-3xl bg-white shadow-sm">
            <Sparkles className="w-16 h-16 mb-4 text-slate-300 animate-pulse" />
            <span className="text-lg font-semibold text-slate-500">Nenhum produto encontrado</span>
            <span className="text-sm text-slate-400">Altere o filtro de busca ou a categoria</span>
          </div>
        )}
      </div>
    </div>
  );
}
