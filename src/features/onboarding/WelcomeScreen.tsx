import React, { useEffect, useState } from 'react';
import { useVaultStore } from '../../store/useVaultStore';
import { MobileContainer } from '../../components/layout/MobileContainer';
import { ensureRoleSession } from '../../services/supabaseClient';
import {
  Shield,
  IdCard,
  ArrowRight,
  Lock,
  LogOut,
  Calculator,
  KeyRound,
  ChevronDown,
} from 'lucide-react';
import smile from '../../assets/smile.png';

const GREETINGS = [
  'Nggak perlu buru-buru ya.',
  'Ambil napas dulu, pelan aja.',
  'Ceritamu aman di sini.',
  'Kamu sudah berani sampai sini.',
];

/** Siklus napas 6 detik: 3 detik tarik, 3 detik hembus (sinkron dengan animasi CSS di bawah). */
const BREATH_MS = 3000;

const SAFETY_POINTS = [
  { icon: KeyRound, text: 'Cukup PIN 4 angka, tanpa daftar akun' },
  { icon: Calculator, text: 'Setelah dikunci, aplikasi tampil seperti kalkulator' },
  { icon: LogOut, text: 'Tombol Keluar Cepat selalu ada di pojok kanan atas' },
];

const QUICK_EXIT_URL = 'https://www.google.com';

export const WelcomeScreen: React.FC = () => {
  const { setRole, setScreen } = useVaultStore();
  const [showSafety, setShowSafety] = useState(false);
  const [tapCount, setTapCount] = useState(0);
  const [inhale, setInhale] = useState(true);

  const currentNote = GREETINGS[tapCount % GREETINGS.length];

  useEffect(() => {
    const t = setInterval(() => setInhale((v) => !v), BREATH_MS);
    return () => clearInterval(t);
  }, []);

  const handleQuickExit = () => {
    // replace() supaya halaman ini tidak tersisa di riwayat tombol "back"
    window.location.replace(QUICK_EXIT_URL);
  };

  const handleEnterRole = (targetRole: 'survivor' | 'responder') => {
    void ensureRoleSession(targetRole === 'survivor' ? 'victim' : 'responder');
    setRole(targetRole);
    if (targetRole === 'survivor') {
      setScreen('s02-setup-pin');
    }
  };

  return (
    <MobileContainer className="relative bg-gradient-to-b from-[#FAF8FF] via-[#F4F7FF] to-[#FFF5F8] text-slate-800 px-5 pt-4 pb-5 flex flex-col overflow-hidden font-sans min-h-screen select-none">
      <style>{`
        @keyframes ja-breathe {
          0%, 100% { transform: scale(0.88); opacity: .55; }
          50% { transform: scale(1.18); opacity: 1; }
        }
        @keyframes ja-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
        .ja-breathe { animation: ja-breathe 6s ease-in-out infinite; }
        .ja-float { animation: ja-float 4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .ja-breathe, .ja-float { animation: none; }
        }
      `}</style>

      {/* Dekorasi latar */}
      <div className="absolute -top-16 -right-16 w-80 h-80 bg-[#D1FADF]/45 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 -left-24 w-[22rem] h-[22rem] bg-[#F3E8FF]/45 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-16 -right-16 w-80 h-80 bg-[#FEF3C7]/40 rounded-full blur-3xl pointer-events-none" />

      {/* Header: logo + Keluar Cepat */}
      <header className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#7E22CE] flex items-center justify-center shadow-sm">
            <span className="text-xs font-black text-white tracking-tight">JA</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-400">Ruang Aman & Rahasia</span>
            <span className="text-sm font-extrabold text-slate-900 leading-tight tracking-tight">
              Jejak Aman
            </span>
          </div>
        </div>

        
      </header>

      {/* Konten utama */}
      <main className="relative z-10 my-auto flex flex-col items-center gap-5 w-full py-4">
        {/* Kartu sapaan + lingkaran napas */}
        <section className="w-full bg-white/85 backdrop-blur-md rounded-[32px] px-6 pt-7 pb-5 text-center shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-white">
          <div className="relative mx-auto w-28 h-28 flex items-center justify-center">
            <span
              aria-hidden
              className="ja-breathe absolute inset-0 rounded-full bg-gradient-to-tr from-emerald-200 to-purple-200 blur-[2px]"
            />
            <button
              type="button"
              onClick={() => setTapCount((c) => c + 1)}
              aria-label="Sapa maskot"
              className="ja-float relative w-20 h-20 rounded-full bg-gradient-to-tr from-[#A7F3D0] to-[#6EE7B7] flex items-center justify-center shadow-sm p-1.5 border-2 border-white active:scale-95 transition-transform cursor-pointer"
            >
              <img src={smile} alt="Maskot Jejak Aman" className="w-full h-full object-contain" />
            </button>
          </div>

          <p
            aria-live="polite"
            className="mt-1 text-[11px] font-semibold text-purple-600/80 h-4 transition-opacity"
          >
            {inhale ? 'Tarik napas pelan…' : 'Hembuskan…'}
          </p>

          <h1 className="mt-3 text-[22px] font-black text-slate-900 leading-tight tracking-tight">
            Selamat datang,
            <br />
            kamu aman di sini
          </h1>
          <p className="mt-2 text-[13px] text-slate-500 max-w-[250px] mx-auto leading-relaxed">
            Pilih tujuanmu hari ini. Semua langkah bisa dilakukan pelan-pelan.
          </p>

          <p className="mt-3 text-[12px] font-bold text-emerald-700/90 min-h-[18px]">
            {currentNote}
          </p>
          <p className="text-[10px] text-slate-300">Ketuk maskot untuk sapaan lain</p>
        </section>

        {/* Pilihan peran */}
        <div className="w-full space-y-3">
          <button
            type="button"
            onClick={() => handleEnterRole('survivor')}
            className="w-full p-4 rounded-[26px] bg-[#ECFDF5] hover:bg-[#D1FADF] flex items-center justify-between border border-emerald-200/70 border-b-[3px] border-b-emerald-300/70 shadow-xs active:border-b active:translate-y-[2px] transition-all duration-150 group cursor-pointer"
          >
            <div className="flex items-center gap-3.5 text-left">
              <div className="w-11 h-11 rounded-2xl bg-white flex items-center justify-center shadow-xs shrink-0 group-hover:rotate-3 transition-transform">
                <Shield className="text-[#10B981]" size={22} />
              </div>
              <div>
                <p className="text-[13px] font-extrabold text-slate-900 leading-tight">
                  Masuk Ruang Aman
                </p>
                <p className="text-[11px] text-slate-500 font-medium leading-tight mt-0.5">
                  Untuk kamu yang ingin menyimpan bukti & cerita
                </p>
              </div>
            </div>
            <ArrowRight
              className="text-emerald-600 mr-1 group-hover:translate-x-1 transition-transform shrink-0"
              size={18}
            />
          </button>

          <button
            type="button"
            onClick={() => handleEnterRole('responder')}
            className="w-full p-4 rounded-[26px] bg-[#F5F3FF] hover:bg-[#E9D5FF] flex items-center justify-between border border-purple-200/70 border-b-[3px] border-b-purple-300/70 shadow-xs active:border-b active:translate-y-[2px] transition-all duration-150 group cursor-pointer"
          >
            <div className="flex items-center gap-3.5 text-left">
              <div className="w-11 h-11 rounded-2xl bg-white flex items-center justify-center shadow-xs shrink-0 group-hover:-rotate-3 transition-transform">
                <IdCard className="text-[#A855F7]" size={22} />
              </div>
              <div>
                <p className="text-[13px] font-extrabold text-slate-900 leading-tight">
                  Saya Pendamping
                </p>
                <p className="text-[11px] text-slate-500 font-medium leading-tight mt-0.5">
                  Untuk petugas resmi: verifikasi e-KTP & bantu kasus
                </p>
              </div>
            </div>
            <ArrowRight
              className="text-purple-600 mr-1 group-hover:translate-x-1 transition-transform shrink-0"
              size={18}
            />
          </button>
        </div>
      </main>

      {/* Footer: cara kerja keamanan */}
      <footer className="relative z-10 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setShowSafety((v) => !v)}
          aria-expanded={showSafety}
          className="flex items-center gap-1.5 text-[12px] text-slate-500 hover:text-emerald-700 font-bold active:scale-95 transition-all cursor-pointer"
        >
          <Lock size={13} className="text-emerald-600" />
          <span>Bagaimana kamu dilindungi?</span>
          <ChevronDown
            size={14}
            className={`text-slate-400 transition-transform duration-200 ${showSafety ? 'rotate-180' : ''}`}
          />
        </button>

        <div
          className={`overflow-hidden transition-all duration-300 ease-in-out w-full ${
            showSafety ? 'max-h-48 opacity-100 mt-2.5' : 'max-h-0 opacity-0'
          }`}
        >
          <ul className="bg-white/95 backdrop-blur-md p-3 rounded-2xl border border-emerald-100 shadow-md space-y-2">
            {SAFETY_POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2.5 text-[12px] text-slate-600 leading-snug">
                <span className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <Icon size={14} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </MobileContainer>
  );
};