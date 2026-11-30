import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Clock,
  Heart,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserX,
  type LucideIcon,
} from 'lucide-react';
import { useVaultStore } from '../../store/useVaultStore';
import { ScreenLayout } from '../../components/shared/ScreenLayout';
import { FriendlyNote } from '../../components/shared/FriendlyNote';
import { StatusChip } from '../../components/shared/StatusChip';
import {
  fetchConsentHistory,
  revokeConsentGrant,
  type ConsentActivityLog,
  type ConsentGrantRecord,
} from '../../services/consentService';
import mascotImg from '../../assets/smile.png';

const TOAST_DURATION_MS = 3000;

const DOT_TONES = {
  green: 'bg-emerald-100 text-emerald-700',
  peach: 'bg-[#FFE9DD] text-[#D9552F]',
  indigo: 'bg-indigo-100 text-indigo-700',
} as const;

interface ActivityEntry {
  id: string;
  icon: LucideIcon;
  tone: keyof typeof DOT_TONES;
  lead?: string;
  highlight: string;
  tail?: string;
  time: string;
}

function mapAuditToActivity(log: ConsentActivityLog): ActivityEntry {
  const time = new Date(log.created_at).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  if (log.action === 'CONSENT_GRANTED') {
    return {
      id: String(log.id),
      icon: UserCheck,
      tone: 'peach',
      lead: 'Kamu memberi akses kepada',
      highlight: 'Pendamping Terverifikasi',
      time,
    };
  }

  if (log.action === 'CONSENT_REVOKED') {
    return {
      id: String(log.id),
      icon: Clock,
      tone: 'indigo',
      lead: 'Kamu mencabut',
      highlight: 'izin akses pendamping',
      time,
    };
  }

  return {
    id: String(log.id),
    icon: ShieldCheck,
    tone: 'green',
    lead: 'Aktivitas brankas:',
    highlight: log.action.replaceAll('_', ' '),
    time,
  };
}

export const AccessHistoryScreen: React.FC = () => {
  const { setScreen } = useVaultStore();
  const [grants, setGrants] = useState<ConsentGrantRecord[]>([]);
  const [activities, setActivities] = useState<ActivityEntry[]>([]);
  const [showRevokeToast, setShowRevokeToast] = useState(false);
  const [now, setNow] = useState<number | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetchConsentHistory();
      setGrants(res.grants);
      setActivities(res.activities.map(mapAuditToActivity));
    } catch {
      setGrants([]);
      setActivities([]);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchConsentHistory()
      .then((res) => {
        if (!active) return;
        setGrants(res.grants);
        setActivities(res.activities.map(mapAuditToActivity));
      })
      .catch(() => {
        if (!active) return;
        setGrants([]);
        setActivities([]);
      });
    const initialTimer = window.setTimeout(() => setNow(Date.now()), 0);
    const intervalTimer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      active = false;
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalTimer);
    };
  }, []);

  useEffect(() => {
    if (!showRevokeToast) return;
    const timer = window.setTimeout(() => setShowRevokeToast(false), TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [showRevokeToast]);

  const activeGrant = grants.find((g) => g.status === 'active') || grants[0] || null;

  const handleRevokeActive = async () => {
    if (!activeGrant || activeGrant.status !== 'active') return;
    await revokeConsentGrant(activeGrant.id);
    setShowRevokeToast(true);
    await loadHistory();
  };

  const totalHours = activeGrant?.duration_hours ?? 168;
  const remainingMs = activeGrant?.expires_at
    ? Math.max(0, new Date(activeGrant.expires_at).getTime() - (now ?? 0))
    : 0;
  const remainingHours = Math.ceil(remainingMs / (1000 * 3600));
  const progressPercent =
    activeGrant?.status === 'active'
      ? Math.min(100, Math.max(5, Math.round((remainingHours / totalHours) * 100)))
      : 0;

  const revokeToast = showRevokeToast && (
    <div
      role="status"
      className="absolute left-5 right-5 top-4 z-50 flex items-center justify-between gap-3 rounded-2xl bg-[#2A2438] p-3.5 text-xs font-bold text-white shadow-lg"
    >
      <span className="flex items-center gap-2">
        <ShieldAlert size={18} className="shrink-0 text-[#FF9B7A]" />
        Izin akses pendamping telah dicabut!
      </span>
    </div>
  );

  return (
    <ScreenLayout
      title="Riwayat akses"
      subtitle="Pendamping"
      onBack={() => setScreen('s04-vault-home')}
      overlay={revokeToast}
    >
      <FriendlyNote
        mascot={<img src={mascotImg} alt="" className="h-full w-full object-contain" />}
        title="Kendali penuh ada di tanganmu"
      >
        Semua lembaga atau pendamping yang membuka datamu tercatat transparan di sini.
      </FriendlyNote>

      {activeGrant ? (
        <section className="space-y-3.5 rounded-[22px] border border-[#EAE2D3] bg-white p-3.5 shadow-[0_6px_18px_-10px_rgba(42,36,56,0.25)]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 -rotate-3 items-center justify-center rounded-2xl bg-[#1E1B4B] text-[#FF9B7A]">
              <Building2 size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-extrabold">
                {activeGrant.users?.full_name || 'Pendamping Terverifikasi'}
              </h2>
              <p className="mt-0.5 text-[11px] text-[#7B7389]">Foto & visum · Akses lihat saja</p>
            </div>
            <StatusChip tone={activeGrant.status === 'active' ? 'green' : 'gray'}>
  {activeGrant.status === 'active' ? 'Aktif' : 'Dicabut'}
</StatusChip>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold">
              <span className="text-[#6B6480]">Masa berlaku akses</span>
              <span className="text-emerald-700">
                {activeGrant.status === 'active'
                  ? `Sisa ${remainingHours} dari ${totalHours} jam`
                  : 'Tidak aktif'}
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={totalHours}
              aria-valuenow={remainingHours}
              className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFE9DD]"
            >
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setScreen('s12-share-consent')}
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-b-[3px] border-[#EAE2D3] border-b-[#D9CFBC] bg-white text-xs font-bold text-[#1E1B4B] transition-all duration-100 active:translate-y-[2px] active:border-b"
            >
              <RefreshCw size={14} />
              Beri / Perpanjang
            </button>
            <button
              type="button"
              disabled={activeGrant.status !== 'active'}
              onClick={() => void handleRevokeActive()}
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-b-[3px] border-rose-200 border-b-rose-300 bg-rose-50 text-xs font-bold text-rose-700 disabled:opacity-40 transition-all duration-100 active:translate-y-[2px] active:border-b"
            >
              <UserX size={14} />
              Cabut akses
            </button>
          </div>
        </section>
      ) : (
        <section className="space-y-3 rounded-[22px] border border-[#EAE2D3] bg-white p-4 text-center">
          <p className="text-xs font-bold text-[#1E1B4B]">Belum ada pendamping yang diberi akses</p>
          <button
            type="button"
            onClick={() => setScreen('s12-share-consent')}
            className="w-full h-10 rounded-xl bg-[#FF7A59] text-white text-xs font-bold"
          >
            Beri Akses ke Pendamping
          </button>
        </section>
      )}

      <section>
        <h2 className="mb-2.5 px-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#8A8197]">
          Catatan aktivitas
        </h2>

        {activities.length === 0 ? (
          <p className="rounded-2xl border border-[#EAE2D3] bg-white p-3 text-center text-xs text-[#7B7389]">
            Belum ada catatan aktivitas.
          </p>
        ) : (
          <ul className="relative space-y-2.5 pl-8">
            <span
              aria-hidden="true"
              className="absolute bottom-4 left-[11px] top-4 border-l-2 border-dashed border-[#DCD2BD]"
            />
            {activities.map(({ id, icon: Icon, tone, lead, highlight, tail, time }) => (
              <li key={id} className="relative">
                <span
                  className={`absolute -left-8 top-3 flex h-6 w-6 items-center justify-center rounded-full ${DOT_TONES[tone]}`}
                >
                  <Icon size={13} strokeWidth={2.4} />
                </span>
                <div className="rounded-2xl border border-[#EAE2D3] bg-white p-3">
                  <p className="text-xs font-bold leading-snug">
                    {lead && `${lead} `}
                    <strong className="text-[#D9552F]">{highlight}</strong>
                    {tail && ` ${tail}`}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-[10px] text-[#7B7389]">
                    <Clock size={11} />
                    {time}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="flex items-center justify-center gap-1.5 px-2 text-center text-[11px] leading-relaxed text-[#7B7389]">
        <Heart size={12} className="shrink-0 text-[#FF7A59]" />
        Kamu berhak mencabut atau menghentikan izin akses kapan pun kamu mau.
      </p>
    </ScreenLayout>
  );
};