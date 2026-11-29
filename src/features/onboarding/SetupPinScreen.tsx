import React, { useEffect, useRef, useState } from 'react';
import { useVaultStore } from '../../store/useVaultStore';
import { MobileContainer } from '../../components/layout/MobileContainer';
import { ArrowLeft, Delete, Check, Lock } from 'lucide-react';
import smile from '../../assets/smile.png';

const PIN_LENGTH = 4;
const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const CONFETTI = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  const dist = 70 + (i % 3) * 22;
  return {
    dx: Math.round(Math.cos(angle) * dist),
    dy: Math.round(Math.sin(angle) * dist),
    color: ['#FF7A59', '#A78BFA', '#34D399', '#FBBF24'][i % 4],
  };
});

const keyBase =
  'h-14 rounded-2xl flex items-center justify-center select-none transition-all duration-100 ' +
  'border border-b-[3px] active:border-b active:translate-y-[2px] cursor-pointer';
const keyDigit =
  keyBase + ' bg-white border-purple-100 border-b-purple-200 text-slate-800 font-bold text-xl hover:bg-purple-50';
const keyAction =
  keyBase + ' bg-purple-100/70 border-purple-100 border-b-purple-200 text-purple-700 font-bold text-base hover:bg-purple-100';

export const SetupPinScreen: React.FC = () => {
  const [pin, setPin] = useState('');
  const [revealIdx, setRevealIdx] = useState<number | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [shake, setShake] = useState(false);
  const saveTimer = useRef<number | undefined>(undefined);

  const { setupNewPin, setScreen } = useVaultStore();
  const isComplete = pin.length === PIN_LENGTH;

  useEffect(() => {
    if (revealIdx === null) return;
    const t = setTimeout(() => setRevealIdx(null), 600);
    return () => clearTimeout(t);
  }, [revealIdx]);

  useEffect(() => () => window.clearTimeout(saveTimer.current), []);

  const handleKeyPress = (digit: string) => {
    if (isSaved || pin.length >= PIN_LENGTH) return;
    setRevealIdx(pin.length);
    setPin((prev) => prev + digit);
  };

  const handleDelete = () => {
    if (isSaved) return;
    setRevealIdx(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (isSaved) return;
    setRevealIdx(null);
    setPin('');
  };

  const handleEquals = () => {
    if (isSaved) return;
    if (!isComplete) {
      // Belum lengkap: goyang pelan sebagai isyarat, tanpa pesan error
      setShake(true);
      window.setTimeout(() => setShake(false), 400);
      return;
    }
    setupNewPin(pin);
    setIsSaved(true);
    saveTimer.current = window.setTimeout(() => setScreen('s04-vault-home'), 1500);
  };

  const bubble = isSaved
    ? 'Yeay! Ruang amanmu sudah siap.'
    : isComplete
      ? 'Sip! Tekan tombol = untuk menyimpan.'
      : pin.length === 0
        ? 'Pilih 4 angka yang gampang kamu ingat ya.'
        : pin.length === 1
          ? 'Bagus, lanjut pelan-pelan.'
          : pin.length === 2
            ? 'Setengah jalan!'
            : 'Tinggal satu angka lagi.';

  return (
    <MobileContainer className="relative bg-gradient-to-b from-[#FAF8FF] via-[#F4F0FF] to-[#FFF5F8] text-slate-800 px-5 pt-4 pb-6 flex flex-col font-sans min-h-screen overflow-hidden">
      <style>{`
        @keyframes sp-pop { 0% { transform: scale(.5); } 60% { transform: scale(1.25); } 100% { transform: scale(1); } }
        @keyframes sp-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
        @keyframes sp-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
        @keyframes sp-burst { 0% { transform: translate(0,0) scale(1); opacity: 1; } 100% { transform: translate(var(--dx),var(--dy)) scale(.3); opacity: 0; } }
        .sp-pop { animation: sp-pop .22s ease-out; }
        .sp-shake { animation: sp-shake .35s ease-in-out; }
        .sp-float { animation: sp-float 3.5s ease-in-out infinite; }
        .sp-burst { animation: sp-burst .9s ease-out forwards; }
        @media (prefers-reduced-motion: reduce) { .sp-pop, .sp-shake, .sp-float, .sp-burst { animation: none; } }
      `}</style>

      {/* Dekorasi lembut */}
      <div className="absolute -top-20 -right-20 w-64 h-64 bg-[#D1FADF]/50 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-24 -left-24 w-64 h-64 bg-[#E9D5FF]/50 rounded-full blur-3xl pointer-events-none" />

      <button
        type="button"
        onClick={() => setScreen('s01-welcome')}
        aria-label="Kembali"
        className="relative z-10 h-10 w-10 rounded-xl bg-white border border-b-[3px] border-purple-100 border-b-purple-200 flex items-center justify-center text-slate-700 active:border-b active:translate-y-[2px] transition-all cursor-pointer"
      >
        <ArrowLeft size={18} strokeWidth={2.4} />
      </button>

      {/* Maskot + gelembung bicara */}
      <div className="relative z-10 mt-4 flex items-center gap-3">
        <div className="sp-float shrink-0 w-16 h-16 rounded-full bg-gradient-to-tr from-[#A7F3D0] to-[#6EE7B7] border-2 border-white shadow-sm p-1.5">
          <img src={smile} alt="" className="w-full h-full object-contain" />
        </div>
        <div className="relative flex-1 rounded-2xl rounded-bl-md bg-white border border-purple-100 px-3.5 py-2.5 shadow-sm">
          <p aria-live="polite" className="text-[13px] font-semibold text-slate-700 leading-snug">
            {bubble}
          </p>
        </div>
      </div>

      <h1 className="relative z-10 mt-5 px-1 text-[26px] font-extrabold text-slate-900 tracking-tight leading-tight">
        Buat Kunci Rahasia
      </h1>
      <p className="relative z-10 mt-1 px-1 text-[13px] text-slate-500 leading-relaxed">
        Aplikasi ini akan tampil seperti kalkulator. Untuk masuk, ketik PIN lalu tekan{' '}
        <strong className="text-purple-700">=</strong>.
      </p>

      {/* Layar kalkulator */}
      <div className="relative z-10 mt-5">
        <div
          className={`rounded-3xl bg-[#1E1B4B] p-3 shadow-[0_12px_30px_rgba(30,27,75,0.25)] flex items-center justify-between gap-3 ${
            shake ? 'sp-shake' : ''
          }`}
        >
          <div
            className="flex items-center gap-2 pl-1"
            role="img"
            aria-label={`${pin.length} dari ${PIN_LENGTH} angka terisi`}
          >
            {Array.from({ length: PIN_LENGTH }).map((_, idx) => {
              const filled = idx < pin.length;
              return (
                <span
                  key={`${idx}-${filled}`}
                  className={`h-12 w-11 rounded-xl flex items-center justify-center font-mono text-[28px] transition-colors ${
                    filled
                      ? 'bg-gradient-to-b from-[#8B5CF6] to-[#6D28D9] text-white sp-pop'
                      : 'bg-white/10 text-indigo-300/40'
                  }`}
                >
                  {filled ? (revealIdx === idx ? pin[idx] : '•') : ''}
                </span>
              );
            })}
          </div>

          <div className="relative">
            {isSaved &&
              CONFETTI.map((c, i) => (
                <span
                  key={i}
                  aria-hidden
                  className="sp-burst absolute left-1/2 top-1/2 h-2 w-2 rounded-full"
                  style={{ background: c.color, ['--dx' as string]: `${c.dx}px`, ['--dy' as string]: `${c.dy}px` }}
                />
              ))}
            <button
              type="button"
              onClick={handleEquals}
              aria-label="Simpan PIN dan masuk"
              className={`relative h-14 w-14 rounded-2xl flex items-center justify-center text-3xl font-bold transition-all duration-150 cursor-pointer ${
                isSaved
                  ? 'bg-emerald-500 text-white'
                  : isComplete
                    ? 'bg-[#FF7A59] text-white shadow-[0_0_0_4px_rgba(255,122,89,0.25)] animate-pulse active:scale-95'
                    : 'bg-white/10 text-indigo-300/50'
              }`}
            >
              {isSaved ? <Check size={26} strokeWidth={3} /> : '='}
            </button>
          </div>
        </div>

        <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <Lock size={12} />
          Hanya kamu yang tahu kode ini
        </p>
      </div>

      <div className="flex-1 min-h-3" />

      {/* Keypad */}
      <div className="relative z-10 grid grid-cols-3 gap-2.5">
        {DIGITS.map((num) => (
          <button key={num} type="button" onClick={() => handleKeyPress(num)} className={keyDigit}>
            {num}
          </button>
        ))}
        <button type="button" onClick={handleClear} aria-label="Hapus semua" className={keyAction}>
          C
        </button>
        <button type="button" onClick={() => handleKeyPress('0')} className={keyDigit}>
          0
        </button>
        <button type="button" onClick={handleDelete} aria-label="Hapus satu angka" className={keyAction}>
          <Delete size={20} />
        </button>
      </div>
    </MobileContainer>
  );
};