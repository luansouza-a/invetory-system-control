import React from 'react';

/**
 * AppLogo — Logo genérico do sistema de controle de estoque.
 * Exibe ícone SVG de prateleira/caixa + nome do sistema.
 */
export default function AppLogo({ className = "w-12 h-12" }) {
  return (
    <div className="flex items-center gap-3">
      <div className={`${className} flex-shrink-0`}>
        <svg viewBox="0 0 100 100" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Caixa superior */}
          <rect x="15" y="12" width="70" height="28" rx="6" fill="#0082c9" />
          <rect x="38" y="12" width="24" height="8" rx="3" fill="#006196" />
          {/* Prateleira do meio */}
          <rect x="8" y="44" width="84" height="5" rx="2.5" fill="#339bcf" />
          {/* Caixa inferior esquerda */}
          <rect x="12" y="52" width="32" height="24" rx="5" fill="#009639" />
          {/* Caixa inferior direita */}
          <rect x="56" y="52" width="32" height="24" rx="5" fill="#f2a100" />
          {/* Prateleira inferior */}
          <rect x="8" y="79" width="84" height="5" rx="2.5" fill="#339bcf" />
          {/* Pézinhos */}
          <rect x="18" y="84" width="8" height="8" rx="2" fill="#006196" />
          <rect x="74" y="84" width="8" height="8" rx="2" fill="#006196" />
        </svg>
      </div>
      <div className="flex flex-col text-left">
        <span className="text-sm font-black tracking-wider leading-none text-appBlue">CONTROLE DE</span>
        <span className="text-[9px] font-bold text-appBlue-light tracking-widest leading-none mt-0.5">ESTOQUE</span>
      </div>
    </div>
  );
}
