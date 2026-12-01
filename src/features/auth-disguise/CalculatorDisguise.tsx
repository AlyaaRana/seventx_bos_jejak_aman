
import React, { useState } from 'react';
import { useVaultStore } from '../../store/useVaultStore';
import { MobileContainer } from '../../components/layout/MobileContainer';

export const CalculatorDisguise: React.FC = () => {
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const { unlockVaultWithPIN } = useVaultStore();

  const handleInput = (val: string) => {
    if (val === 'AC') {
      setDisplay('0');
      setExpression('');
      return;
    }

    if (val === '=') {
      
      const isUnlocked = unlockVaultWithPIN(expression);
      if (isUnlocked) {
        setDisplay('0');
        setExpression('');
        return;
      }

      
      try {
        const evalResult = Function(`'use strict'; return (${expression})`)();
        setDisplay(String(evalResult));
        setExpression(String(evalResult));
      } catch {
        setDisplay('0');
        setExpression('');
      }
      return;
    }

    const nextExpr = expression + val;
    setExpression(nextExpr);
    setDisplay(nextExpr);
  };

  const padKeys = [
    ['AC', '+/-', '%', '÷'],
    ['7', '8', '9', '×'],
    ['4', '5', '6', '-'],
    ['1', '2', '3', '+'],
    ['0', '.', '=']
  ];

  return (
    <MobileContainer className="bg-[#0F172A] text-white p-6 justify-end">
      
      <div className="flex justify-between items-center text-xs text-slate-500 mb-auto pt-2">
        <span>Kalkulator</span>
        
      </div>

      
      <div className="text-right mb-6">
        <div className="text-sm text-slate-400 h-6 truncate">{expression}</div>
        <div className="text-5xl font-light tracking-tight text-white mt-1 break-all">{display}</div>
      </div>

      
      <div className="grid grid-cols-4 gap-3">
        {padKeys.flat().map((btn) => {
          const isOp = ['÷', '×', '-', '+', '='].includes(btn);
          const isAC = btn === 'AC';
          const isZero = btn === '0';

          return (
            <button
              key={btn}
              type="button"
              onClick={() => handleInput(btn === '÷' ? '/' : btn === '×' ? '*' : btn)}
              className={`min-h-[64px] touch-manipulation cursor-pointer rounded-2xl text-2xl font-semibold transition-all active:scale-95 ${
                isZero ? 'col-span-2 text-left pl-7' : ''
              } ${
                isOp
                  ? 'bg-[#F97316] text-slate-950'
                  : isAC
                  ? 'bg-slate-700 text-emerald-400'
                  : 'bg-[#334155] text-slate-100 hover:bg-slate-600'
              }`}
            >
              {btn}
            </button>
          );
        })}
      </div>
    </MobileContainer>
  );
};