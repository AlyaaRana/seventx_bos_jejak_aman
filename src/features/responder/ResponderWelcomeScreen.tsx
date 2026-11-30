import React from 'react';
import {
  BadgeCheck,
  ChevronLeft,
  CreditCard,
  FileCheck2,
  KeyRound,
  LockKeyhole,
  Mail,
  ScanLine,
  ShieldCheck,
  Smartphone,
  type LucideIcon,
} from 'lucide-react';
import aimImg from '../../assets/smile.png';
import { useVaultStore } from '../../store/useVaultStore';
import { ACCESS_GRANT, EVIDENCE_ITEMS, RESPONDER, ROUTES } from './responderData';
import { Button, Card, Pill, ResponderScreen } from './ResponderUi';

interface PrepItem {
  icon: LucideIcon;
  title: string;
  hint: string;
}

interface StepItem {
  icon: LucideIcon;
  title: string;
  hint: string;
}

const PREP_ITEMS: readonly PrepItem[] = [
  {
    icon: CreditCard,
    title: 'e-KTP asli milikmu',
    hint: 'Bukan fotokopi atau foto. Chip kartu dibaca lewat NFC.',
  },
  {
    icon: Smartphone,
    title: 'NFC di HP menyala',
    hint: 'Cek di Pengaturan > Koneksi jika belum aktif.',
  },
  {
    icon: Mail,
    title: 'Akses ke email pemulihan',
    hint: 'Kode 6 digit dikirim ke sana untuk konfirmasi akhir.',
  },
];

const STEPS: readonly StepItem[] = [
  {
    icon: ScanLine,
    title: 'Pindai e-KTP',
    hint: 'Tempelkan kartu ke belakang HP.',
  },
  {
    icon: KeyRound,
    title: 'Masukkan kode email',
    hint: '6 digit, berlaku singkat.',
  },
  {
    icon: FileCheck2,
    title: 'Buka bukti penyintas',
    hint: 'Sesuai izin yang diberikan.',
  },
];

export const ResponderWelcomeScreen: React.FC = () => {
  const { setRole, setScreen } = useVaultStore();
  const grantSummary = [
    ACCESS_GRANT.durationLabel,
    ACCESS_GRANT.modeLabel,
    `${EVIDENCE_ITEMS.length} bukti`,
  ].join(' · ');

  return (
    <ResponderScreen
      scrollable
      header={
        <header className="flex items-center justify-between">
          <button
            type="button"
            aria-label="Kembali"
            onClick={() => setRole('survivor')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[14px] border border-purple-100 border-b-[3px] border-b-purple-200 bg-white text-slate-700 shadow-sm transition-transform active:translate-y-0.5"
          >
            <ChevronLeft size={20} strokeWidth={2.5} />
          </button>
          <Pill tone="neutral" icon={BadgeCheck}>
            Pendamping
          </Pill>
        </header>
      }
      footerClassName="!space-y-0 !border-0 !pt-1"
      footer={
        <Button size="md" icon={ShieldCheck} onClick={() => setScreen(ROUTES.nfc)}>
          Saya siap, mulai verifikasi
        </Button>
      }
    >
      <section className="rp-reveal flex shrink-0 flex-col items-center gap-3 rounded-[28px] border border-purple-100 bg-gradient-to-br from-[#F4F0FF] via-white to-[#ECFDF5] px-5 pb-5 pt-6 text-center shadow-[0_12px_36px_rgba(124,58,237,0.08)]">
        <div className="relative flex h-28 w-28 items-center justify-center">
          <span
            aria-hidden="true"
            className="rp-ring absolute inset-0 rounded-full border-[3px] border-emerald-100"
          />
          <span
            aria-hidden="true"
            className="absolute inset-2 rounded-full border-2 border-purple-100"
          />
          <div className="ja-float relative flex h-[68px] w-[68px] items-center justify-center rounded-[22px] border border-white bg-gradient-to-br from-emerald-100 to-emerald-200/80 p-2 shadow-[0_10px_26px_rgba(16,185,129,0.22)]">
            <img src={aimImg} alt="" className="h-full w-full object-contain" />
          </div>
        </div>

        <div className="space-y-1">
          <h1 className="text-[20px] font-black leading-tight tracking-tight text-slate-900">
            Hai, Kak Pendamping!
          </h1>
          <p className="mx-auto max-w-[300px] text-[13px] leading-[1.55] text-slate-600">
            Terima kasih sudah mendampingi. Sebelum membuka bukti, kami perlu
            memastikan ini benar-benar kamu.
          </p>
        </div>

        <Pill tone="success" icon={BadgeCheck}>
          {RESPONDER.institution}
        </Pill>
      </section>

      <Card className="shrink-0 space-y-2 rounded-[22px] p-3.5">
        <h2 className="text-[14px] font-black tracking-tight text-slate-800">
          Siapkan dulu ya
        </h2>
        <ul className="divide-y divide-[#F1ECE3]">
          {PREP_ITEMS.map(({ icon: Icon, title, hint }) => (
            <li
              key={title}
              className="flex items-center gap-2.5 py-2 first:pt-1 last:pb-1"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF1E6] text-[#D9552F]">
                <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-extrabold leading-tight text-slate-900">
                  {title}
                </span>
                <span className="block text-[11px] leading-snug text-slate-500">
                  {hint}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="shrink-0 space-y-2.5 rounded-[22px] p-3.5">
        <h2 className="text-[13px] font-black tracking-tight text-slate-800">
          Yang akan terjadi{' '}
          <span className="font-semibold text-slate-500">· sekitar 2 menit</span>
        </h2>
        <ol className="grid grid-cols-3 gap-1.5">
          {STEPS.map(({ icon: Icon, title, hint }) => (
            <li
              key={title}
              className="flex min-h-[112px] flex-col items-center rounded-2xl bg-emerald-50/80 px-1.5 py-2 text-center"
            >
              <span className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-white text-emerald-700 shadow-sm">
                <Icon size={17} strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="text-[11px] font-extrabold leading-tight text-slate-900">
                {title}
              </span>
              <span className="mt-1 text-[10px] leading-snug text-slate-500">
                {hint}
              </span>
            </li>
          ))}
        </ol>
      </Card>

      <section className="mb-1 flex shrink-0 items-center gap-2.5 rounded-2xl border border-emerald-100 bg-[#F0FBF5] px-3 py-2.5 text-emerald-900 shadow-[0_4px_12px_-8px_rgba(42,36,56,0.25)]">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D8F3E4]">
          <LockKeyhole size={15} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[12px] font-extrabold">
            Izin yang diberikan penyintas
          </h2>
          <p className="truncate text-[12px] font-black text-[#2A2438]">
            {grantSummary}
          </p>
        </div>
      </section>
    </ResponderScreen>
  );
};
