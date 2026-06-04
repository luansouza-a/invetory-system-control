import React from 'react';
import { X, Printer } from 'lucide-react';

export default function BadgeModal({
  selectedBadgeUser,
  setSelectedBadgeUser
}) {
  if (!selectedBadgeUser) return null;

  return (
    <div 
      onClick={() => setSelectedBadgeUser(null)} 
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-6 animate-fade-in text-center print:bg-white print:p-0 cursor-pointer"
    >
      <div 
        onClick={(e) => e.stopPropagation()} 
        className="w-full max-w-[310px] bg-white rounded-[2.5rem] border border-slate-200 p-6 shadow-2xl relative flex flex-col items-center print:border-none print:shadow-none print:p-0 print:w-auto print:max-w-none print:rounded-none cursor-default"
      >
        
        <button 
          onClick={() => setSelectedBadgeUser(null)} 
          className="absolute right-4 top-4 p-1.5 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 border border-slate-200 active:scale-95 transition-all print:hidden z-10"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-3 print:hidden">
          <h2 className="text-lg font-black text-slate-800">Visualização do Crachá</h2>
          <p className="text-[10px] text-slate-500 font-bold">Imprima em papel fotográfico ou PVC.</p>
        </div>

        {/* Área imprimível do Crachá */}
        <div 
          id="print-badge-area"
          className="flex flex-col items-center w-full font-sans text-slate-800 select-none overflow-hidden bg-white border border-slate-200 shadow-sm rounded-xl relative
                     print:w-[54mm] print:h-[86mm] print:border-2 print:border-slate-100 print:rounded-xl print:m-0 print:shadow-none"
          style={{
            width: '260px', 
            height: '410px', 
            WebkitPrintColorAdjust: 'exact',
            printColorAdjust: 'exact',
          }}
        >
          {/* Elemento decorativo de fundo (Marca d'água sutil) */}
          <div className="absolute top-1/4 -right-10 opacity-[0.03] rotate-12 pointer-events-none">
             <svg viewBox="0 0 100 100" className="w-48 h-48">
                <path d="M 50 15 C 45 30, 45 45, 50 48 C 55 45, 55 30, 50 15 Z" fill="#000" />
                <path d="M 50 85 C 45 70, 45 55, 50 52 C 55 55, 70 55, 85 50 Z" fill="#000" />
                <path d="M 85 50 C 70 45, 55 45, 52 50 C 55 55, 70 55, 85 50 Z" fill="#000" />
                <path d="M 15 50 C 30 45, 45 45, 48 50 C 45 55, 30 55, 15 50 Z" fill="#000" />
              </svg>
          </div>

          {/* Faixa superior do crachá */}
          <div className="w-full bg-[#0082c9] h-10 flex-shrink-0 relative">
            <div className="absolute bottom-0 w-full h-1 bg-[#f2a100]"></div>
          </div>

          {/* Logo do sistema sobrepondo a faixa */}
          <div className="mt-[-20px] mb-3 flex flex-col items-center relative z-10">
             <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-md p-1.5">
                <svg viewBox="0 0 100 100" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect x="15" y="12" width="70" height="28" rx="6" fill="#0082c9" />
                  <rect x="38" y="12" width="24" height="8" rx="3" fill="#006196" />
                  <rect x="8" y="44" width="84" height="5" rx="2.5" fill="#339bcf" />
                  <rect x="12" y="52" width="32" height="24" rx="5" fill="#009639" />
                  <rect x="56" y="52" width="32" height="24" rx="5" fill="#f2a100" />
                  <rect x="8" y="79" width="84" height="5" rx="2.5" fill="#339bcf" />
                  <rect x="18" y="84" width="8" height="8" rx="2" fill="#006196" />
                  <rect x="74" y="84" width="8" height="8" rx="2" fill="#006196" />
                </svg>
              </div>
              <span className="text-[10px] font-black tracking-[0.2em] text-[#0082c9] uppercase mt-1.5">Controle de Estoque</span>
          </div>

          {/* Informações do Colaborador */}
          <div className="text-center px-3 w-full mt-1 relative z-10 flex-grow">
            <h3 className="text-xl font-black text-slate-900 leading-tight uppercase px-1 line-clamp-2">
              {selectedBadgeUser.nome}
            </h3>
            <div className="mt-2 inline-block">
              <span className="text-[9px] font-black text-white uppercase tracking-widest bg-[#0ea5e9] py-1 px-3 rounded-full shadow-sm">
                {selectedBadgeUser.cargo}
              </span>
            </div>
          </div>

          {/* QR Code */}
          <div className="w-full flex items-center justify-center pb-6 pt-3 relative z-10">
            <div className="w-32 h-32 bg-white p-2 rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.1)] border border-slate-100 flex items-center justify-center">
              {selectedBadgeUser.qr_token ? (
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(selectedBadgeUser.qr_token)}`} 
                  alt="QR Code" 
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-[10px] text-slate-400 font-semibold text-center">QR Code<br/>Indisponível</div>
              )}
            </div>
          </div>
        </div>

        {/* Estilo CSS customizado para a impressão física */}
        <style dangerouslySetInnerHTML={{__html: `
          @media print {
            @page {
              size: 54mm 86mm;
              margin: 0;
            }
            html, body {
              width: 54mm;
              height: 86mm;
              margin: 0 !important;
              padding: 0 !important;
              overflow: hidden;
              background: white;
            }
            body * {
              visibility: hidden;
            }
            #print-badge-area, #print-badge-area * {
              visibility: visible;
            }
            #print-badge-area {
              position: fixed !important;
              left: 0 !important;
              top: 0 !important;
              width: 54mm !important;
              height: 86mm !important;
              margin: 0 !important;
              padding: 0 !important;
              box-shadow: none !important;
              border: none !important;
              transform: none !important;
              z-index: 9999999 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
          }
        `}} />

        {/* Botão de Impressão */}
        <button
          onClick={() => window.print()}
          className="w-full py-3.5 bg-appBlue hover:bg-appBlue/90 text-white font-black rounded-2xl shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all text-xs uppercase tracking-wider mt-5 print:hidden"
        >
          <Printer className="w-4 h-4" />
          Imprimir Crachá
        </button>
      </div>
    </div>
  );
}

