import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Clock3,
  FileText,
  Link2,
  MapPin,
  Pencil,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import aimImg from '../../assets/smile.png';
import { useVaultStore } from '../../store/useVaultStore';
import { ROUTES } from './responderData';
import { Button, Card, Pill, ResponderHeader, ResponderScreen } from './ResponderUi';

type SummaryFields = { time: string; place: string; core: string };
type Status = 'draft' | 'saved' | 'deleted';

const DEMO_SUMMARY = {
  time: '19 Nov 2026 · sekitar 21.10',
  place: 'Di rumah, ruang tamu',
  core: 'Pelaku membentak dan mendorong saya sampai jatuh. Lengan kiri saya memar dan sakit.',
  source: 'Catatan Cerita #02 · 19 Nov, 21.30',
  originalNote:
    'Malam itu dia marah banget, bentak-bentak terus dorong aku sampai jatuh di ruang tamu. Lenganku sakit dan biru...',
} as const;

const INITIAL_FIELDS: SummaryFields = {
  time: DEMO_SUMMARY.time,
  place: DEMO_SUMMARY.place,
  core: DEMO_SUMMARY.core,
};

/* ---------- Mascot & Animation ---------- */

const MASCOT_CSS = `
@keyframes ms-float {
  0%, 100% { transform: translateY(0) rotate(-2deg); }
  50%      { transform: translateY(-4px) rotate(2deg); }
}
@keyframes ms-hop {
  0%   { transform: translateY(0) scale(1, 1); }
  20%  { transform: translateY(0) scale(1.1, .9); }
  45%  { transform: translateY(-12px) scale(.95, 1.05); }
  70%  { transform: translateY(0) scale(1.05, .95); }
  100% { transform: translateY(0) scale(1, 1); }
}
.ms-float { animation: ms-float 3.4s ease-in-out infinite; }
.ms-hop   { animation: ms-hop .85s cubic-bezier(.3, .7, .4, 1) 1, ms-float 3.4s ease-in-out .85s infinite; }
@media (prefers-reduced-motion: reduce) {
  .ms-float, .ms-hop { animation: none !important; }
}
`;

type Mood = 'idle' | 'happy';

const MascotBubble: React.FC<{ mood?: Mood; message: string }> = ({ mood = 'idle', message }) => (
  <div className="flex items-center gap-3">
    <style>{MASCOT_CSS}</style>
    <div aria-hidden="true" className="relative h-11 w-11 shrink-0">
      <img
        src={aimImg}
        alt=""
        draggable={false}
        className={`h-11 w-11 select-none object-contain drop-shadow-sm ${
          mood === 'happy' ? 'ms-hop' : 'ms-float'
        }`}
      />
    </div>
    <p className="flex-1 rounded-2xl bg-white px-3.5 py-2.5 text-[13px] font-semibold text-[#1E1B4B] shadow-xs border border-slate-100">
      {message}
    </p>
  </div>
);

type RowProps = {
  label: string;
  icon: React.ReactNode;
  iconClass: string;
  value: string;
  editing: boolean;
  multiline?: boolean;
  onChange: (value: string) => void;
};

const SummaryRow: React.FC<RowProps> = ({ label, icon, iconClass, value, editing, multiline, onChange }) => {
  const inputClass =
    'mt-1 block w-full resize-none rounded-xl bg-orange-50/70 px-3 py-1.5 text-[13.5px] text-[#1E1B4B] ring-1 ring-orange-300 focus:outline-none focus:ring-2 focus:ring-[#FF6047]';

  return (
    <div className="flex items-start gap-3">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconClass}`}>{icon}</span>
      <div className="min-w-0 flex-1">
        <dt className="text-[10px] font-extrabold uppercase tracking-wider text-[#918AA7]">{label}</dt>
        <dd>
          {editing ? (
            multiline ? (
              <textarea
                className={`${inputClass} font-medium leading-relaxed`}
                rows={3}
                value={value}
                aria-label={label}
                onChange={(e) => onChange(e.target.value)}
              />
            ) : (
              <input
                className={`${inputClass} font-bold`}
                value={value}
                aria-label={label}
                onChange={(e) => onChange(e.target.value)}
              />
            )
          ) : (
            <span
              className={`mt-0.5 block text-[13.5px] text-[#1E1B4B] ${
                multiline ? 'font-medium leading-relaxed text-[#2A2438]' : 'font-bold'
              }`}
            >
              {value}
            </span>
          )}
        </dd>
      </div>
    </div>
  );
};

/* ---------- Screen Component ---------- */

export const ResponderCaseSummaryScreen: React.FC = () => {
  const { setScreen } = useVaultStore();
  const [fields, setFields] = useState<SummaryFields>(INITIAL_FIELDS);
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState<Status>('draft');
  const [showOriginal, setShowOriginal] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const update = (key: keyof SummaryFields) => (value: string) =>
    setFields((current) => ({ ...current, [key]: value }));

  const goBack = () => setScreen(ROUTES.dashboard);

  const mascotMessage =
    status === 'saved'
      ? 'Beres! Ringkasan disetujui.'
      : status === 'deleted'
        ? 'Ringkasan dihapus. Catatan asli tetap aman.'
        : editing
          ? 'Sesuaikan bagian yang kurang tepat.'
          : 'Hasil rangkuman catatanmu. Kamu yang pegang kendali.';

  const approve = () => {
    setEditing(false);
    setStatus('saved');
  };

  const remove = () => {
    setConfirmingDelete(false);
    setEditing(false);
    setStatus('deleted');
  };

  return (
    <ResponderScreen
      scrollable
      header={
        <ResponderHeader
          title="Periksa Ringkasan"
          eyebrow="DRAF DARI CERITAMU"
          onBack={goBack}
          right={<Pill tone="neutral">Demo</Pill>}
        />
      }
    >
      <MascotBubble mood={status === 'saved' ? 'happy' : 'idle'} message={mascotMessage} />

      {status === 'deleted' ? (
        <Card tone="soft" className="py-8 text-center">
          <p className="text-base font-extrabold text-[#1E1B4B]">Ringkasan dihapus</p>
          <p className="mt-0.5 text-xs text-[#7B7389]">Catatan aslimu tetap tersimpan aman di brankas.</p>
        </Card>
      ) : (
        <>
          <Card className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <Pill tone="info" icon={Sparkles}>AI Digest</Pill>
              <span
                aria-live="polite"
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  status === 'saved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {status === 'saved' ? 'Tersimpan' : 'Belum disimpan'}
              </span>
            </div>

            <div>
              <h2 className="text-base font-extrabold text-[#1E1B4B]">Ringkasan Kejadian</h2>
              <p className="text-[12px] text-[#7B7389]">Periksa dan ubah fakta sebelum disetujui.</p>
            </div>

            <dl className="space-y-3 pt-1">
              <SummaryRow
                label="Waktu"
                icon={<Clock3 size={17} />}
                iconClass="bg-orange-100 text-orange-600"
                value={fields.time}
                editing={editing}
                onChange={update('time')}
              />
              <SummaryRow
                label="Lokasi"
                icon={<MapPin size={17} />}
                iconClass="bg-emerald-100 text-emerald-700"
                value={fields.place}
                editing={editing}
                onChange={update('place')}
              />
              <SummaryRow
                label="Inti Kejadian"
                icon={<FileText size={17} />}
                iconClass="bg-purple-100 text-purple-700"
                value={fields.core}
                editing={editing}
                multiline
                onChange={update('core')}
              />
            </dl>

            <div className="flex items-center gap-1.5 border-t border-dashed border-[#EAE2D3] pt-2.5 text-[11.5px] text-[#8A849C]">
              <Link2 size={14} className="shrink-0" />
              <span>Sumber: {DEMO_SUMMARY.source}</span>
            </div>
          </Card>

          <Card tone="neutral" className="space-y-1.5 py-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-[13px] font-extrabold text-[#1E1B4B]">
                <BookOpen size={16} />
                Catatan Aslimu
              </h2>
              <button
                type="button"
                aria-expanded={showOriginal}
                onClick={() => setShowOriginal((visible) => !visible)}
                className="text-[12px] font-extrabold text-[#D9552F]"
              >
                {showOriginal ? 'Sembunyikan' : 'Lihat'}
              </button>
            </div>
            <blockquote
              className={`text-[12px] italic leading-relaxed text-[#6B6480] ${showOriginal ? '' : 'line-clamp-2'}`}
            >
              “{DEMO_SUMMARY.originalNote}”
            </blockquote>
          </Card>

          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2.5 text-[11.5px] font-bold text-emerald-900">
            <ShieldCheck size={18} className="shrink-0 text-emerald-600" />
            <span>Hanya merangkum catatanmu tanpa menambah fakta.</span>
          </div>
        </>
      )}

      {status === 'draft' ? (
        <div className="space-y-2 pt-1">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setEditing((value) => !value)}
              aria-pressed={editing}
              className={`flex h-11 items-center justify-center gap-2 rounded-2xl text-sm font-extrabold shadow-[0_2px_0_#E4DAC8] transition-transform active:translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#181340] ${
                editing ? 'bg-[#181340] text-white' : 'bg-white text-[#181340]'
              }`}
            >
              <Pencil size={17} strokeWidth={2.2} />
              {editing ? 'Selesai' : 'Edit'}
            </button>

            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#FFE4E8] text-sm font-extrabold text-[#E11D48] shadow-[0_2px_0_#FBCBD3] transition-transform active:translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
            >
              <Trash2 size={17} strokeWidth={2.2} />
              Hapus
            </button>
          </div>

          <button
            type="button"
            onClick={approve}
            className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[18px] bg-gradient-to-r from-[#FF8062] to-[#FF6047] text-[15px] font-extrabold text-white shadow-[0_3px_0_#D84328] transition-transform active:translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5035]"
          >
            <Check size={19} strokeWidth={2.8} />
            Setujui &amp; simpan
          </button>
        </div>
      ) : (
        <Button icon={ArrowLeft} variant="secondary" onClick={goBack}>
          Kembali ke dashboard
        </Button>
      )}

      {confirmingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1B4B]/40 p-6 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-summary-title"
          onKeyDown={(e) => e.key === 'Escape' && setConfirmingDelete(false)}
        >
          <div className="w-full max-w-[320px] rounded-[24px] bg-white p-5 shadow-2xl">
            <h3 id="delete-summary-title" className="text-base font-extrabold text-[#1E1B4B]">
              Hapus ringkasan?
            </h3>
            <p className="mb-4 mt-1.5 text-[12.5px] leading-relaxed text-[#7A7595]">
              Hanya ringkasan AI yang dihapus. Catatan asli tetap aman di brankas.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                autoFocus
                onClick={() => setConfirmingDelete(false)}
                className="h-10 rounded-xl bg-[#F3EFE7] text-[13px] font-extrabold text-[#1E1B4B]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={remove}
                className="h-10 rounded-xl bg-rose-600 text-[13px] font-extrabold text-white"
              >
                Ya, hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </ResponderScreen>
  );
};