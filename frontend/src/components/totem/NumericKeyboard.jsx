import React from 'react';
import { Delete, Check } from 'lucide-react';

export default function NumericKeyboard({ value, onChange, onConfirm, maxLength = 4 }) {
  
  const handleKeyPress = (num) => {
    // Feedback vibratorio para tablets (micro-animacao tactile)
    if (navigator.vibrate) {
      navigator.vibrate(15);
    }
    
    if (value.length < maxLength) {
      onChange(value + num);
    }
  };

  const handleBackspace = () => {
    if (navigator.vibrate) {
      navigator.vibrate(10);
    }
    onChange(value.slice(0, -1));
  };

  const handleClear = () => {
    if (navigator.vibrate) {
      navigator.vibrate(10);
    }
    onChange('');
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'backspace'];

  return (
    <div className="w-full max-w-sm mx-auto animate-fade-in">
      {/* Indicador de PIN */}
      <div className="flex justify-center gap-4 mb-8">
        {Array.from({ length: maxLength }).map((_, idx) => (
          <div
            key={idx}
            className={`w-5 h-5 rounded-full border-2 transition-all duration-200 ${
              idx < value.length
                ? 'bg-appGreen border-appGreen scale-125 shadow-[0_0_12px_rgba(0,150,57,0.4)]'
                : 'border-slate-300 bg-slate-150'
            }`}
          />
        ))}
      </div>

      {/* Grid do Teclado */}
      <div className="grid grid-cols-3 gap-4">
        {keys.map((key) => {
          if (key === 'C') {
            return (
              <button
                key={key}
                onClick={handleClear}
                className="tactile-btn h-20 text-lg font-black rounded-3xl bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-600 border border-rose-200 shadow-sm flex items-center justify-center transition-all"
              >
                Limpar
              </button>
            );
          }
          if (key === 'backspace') {
            return (
              <button
                key={key}
                onClick={handleBackspace}
                className="tactile-btn h-20 rounded-3xl bg-slate-100 hover:bg-slate-200 active:bg-slate-350 text-slate-600 border border-slate-200 shadow-sm flex items-center justify-center transition-all"
              >
                <Delete className="w-7 h-7" />
              </button>
            );
          }
          return (
            <button
              key={key}
              onClick={() => handleKeyPress(key)}
              className="tactile-btn h-20 text-3xl font-black rounded-3xl bg-white hover:bg-slate-50 active:bg-slate-200 text-slate-800 border border-slate-200 shadow-sm flex items-center justify-center transition-all"
            >
              {key}
            </button>
          );
        })}
      </div>
    </div>
  );
}
