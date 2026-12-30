import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Download,
  LogOut,
  ShieldCheck,
  Smartphone,
  FileJson,
  Heart,
  ArrowUpRight,
  Lock,
  Check,
  Palette,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import {
  addDoc,
  collection,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { THEMES } from '../lib/themes';
import { useTheme } from '../context/ThemeContext';
import { cn, getLocalTimezone } from '../lib/utils';
import { Modal } from '../components/ui/Modal';
import type { Goal, Habit, Routine, SupporterRequest, ThemeId, UserProfile } from '../types';

const SUPPORT_AMOUNTS = [29, 49, 99] as const;

function buildUpiUrl(amount: number): string {
  const safeAmount = Math.max(1, Math.round(amount * 100) / 100);
  return `upi://pay?pa=9409678162@ptsbi&pn=TEAM%20NEXUS&am=${safeAmount}&cu=INR&tn=Support%20NEXUS%20OS`;
}

interface SettingsPageProps {
  profile: UserProfile | null;
  email: string;
  uid: string;
  canInstall: boolean;
  isInstalled: boolean;
  onInstall: () => void;
  onSignOut: () => void;
  routines: Routine[];
  habits: Habit[];
  goals: Goal[];
}

export function SettingsPage({
  profile,
  email,
  uid,
  canInstall,
  isInstalled,
  onInstall,
  onSignOut,
  routines,
  habits,
  goals,
}: SettingsPageProps) {
  const isSupporter = Boolean(profile?.isSupporter);
  const { theme, setTheme } = useTheme();

  const [amountInput, setAmountInput] = useState<string>('49');
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);
  const [utrInput, setUtrInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimSuccess, setClaimSuccess] = useState<string | null>(null);
  const [requests, setRequests] = useState<SupporterRequest[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const supportCardRef = useRef<HTMLElement | null>(null);

  const isMobile =
    typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  const parsedAmount = Number(amountInput);
  const validAmount = Number.isFinite(parsedAmount) && parsedAmount >= 1 ? Math.round(parsedAmount) : 49;
  const upiUrl = buildUpiUrl(validAmount);
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiUrl)}`;

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Load user's own supporter verification requests
  useEffect(() => {
    if (!db || !uid) {
      setRequests([]);
      return;
    }
    const q = query(collection(db, 'supporter_requests'), where('uid', '==', uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<SupporterRequest, 'id'>) }))
          .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
        setRequests(list);
      },
      (err) => {
        console.error('Failed to load supporter requests:', err);
      }
    );
    return () => unsub();
  }, [uid]);

  const handleSelectTheme = (id: ThemeId, locked: boolean, name: string) => {
    if (locked) {
      showToast(`Support NEXUS OS to unlock the ${name} theme!`);
      supportCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setTheme(id);
  };

  const handlePayClick = () => {
    if (!Number.isFinite(parsedAmount) || parsedAmount < 1) {
      showToast('Please enter an amount of at least ₹1.');
      return;
    }
    if (isMobile) {
      window.location.href = upiUrl;
    } else {
      setClaimError(null);
      setClaimSuccess(null);
      setQrModalOpen(true);
    }
  };

  const handleSubmitClaim = async (e: FormEvent) => {
    e.preventDefault();
    setClaimError(null);
    setClaimSuccess(null);

    const cleanedUtr = utrInput.trim();
    if (cleanedUtr.length < 10 || cleanedUtr.length > 20) {
      setClaimError('Please enter a valid UTR / Transaction ID (10–20 characters).');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount < 1) {
      setClaimError('Amount must be at least ₹1.');
      return;
    }
    if (!db) {
      setClaimError('Database is not connected.');
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'supporter_requests'), {
        uid,
        email: (email || '').slice(0, 254),
        amount: validAmount,
        utr: cleanedUtr,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      setUtrInput('');
      setClaimSuccess('Submitted! Your Supporter badge will unlock after verification.');
    } catch (err) {
      console.error('Failed to submit supporter request:', err);
      setClaimError('Could not submit your request. Please check your UTR and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'NEXUS OS',
      user: { uid, email, displayName: profile?.displayName ?? '' },
      routines,
      habits,
      goals,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pendingRequest = requests.find((r) => r.status === 'pending');

  const renderClaimForm = () => (
    <form onSubmit={handleSubmitClaim} className="mt-3 space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
      <p className="text-[11px] text-zinc-400">
        Enter the 12-digit <strong className="text-zinc-200">UTR / Transaction ID</strong> from your UPI app receipt for{' '}
        <strong className="text-zinc-200">₹{validAmount}</strong>.
      </p>

      {claimError && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-[11px] text-rose-200">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{claimError}</span>
        </div>
      )}

      {claimSuccess && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{claimSuccess}</span>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          required
          minLength={10}
          maxLength={20}
          value={utrInput}
          onChange={(e) => setUtrInput(e.target.value)}
          placeholder="e.g. 435912345678"
          className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-emerald-500/60"
        />
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
        >
          {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Submit for Verification
        </button>
      </div>
    </form>
  );

  return (
    <div className="space-y-5">
      {/* Smooth Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-xl border border-emerald-500/35 bg-zinc-900/95 px-4 py-3 text-center text-xs font-medium text-zinc-100 shadow-2xl backdrop-blur-md md:bottom-6">
          <div className="flex items-center justify-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
            <span>{toast}</span>
          </div>
        </div>
      )}

      <div>
        <h1 className="text-xl font-bold tracking-tight text-zinc-50 sm:text-2xl">Settings</h1>
        <p className="text-sm text-zinc-400">Account, themes, support, and data backup.</p>
      </div>

      {/* Account */}
      <section className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5">
        <h2 className="text-sm font-semibold text-zinc-100">Account</h2>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {profile?.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                className="h-12 w-12 rounded-xl object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800 text-base font-bold text-zinc-200">
                {(profile?.displayName || email).slice(0, 1).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-zinc-100">
                  {profile?.displayName || 'Nexus User'}
                </span>
                {isSupporter && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                    <Sparkles className="h-2.5 w-2.5" />
                    Supporter
                  </span>
                )}
              </div>
              <div className="text-xs text-zinc-400">{email}</div>
              <div className="mt-0.5 text-[11px] text-zinc-500">
                Timezone: {profile?.timezone || getLocalTimezone()}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </section>

      {/* Appearance & Themes */}
      <section className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette className="h-4.5 w-4.5 text-emerald-400" />
            <h2 className="text-sm font-semibold text-zinc-100">Appearance &amp; Themes</h2>
          </div>
          {!isSupporter && (
            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800/80 px-2.5 py-0.5 text-[10px] font-medium text-zinc-400">
              <Lock className="h-2.5 w-2.5" />
              3 locked
            </span>
          )}
        </div>
        <p className="mt-1.5 text-xs text-zinc-400">
          Customize your workspace palette. Supporter themes unlock automatically once verified.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {THEMES.map((t) => {
            const locked = t.supporterOnly && !isSupporter;
            const active = theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTheme(t.id, locked, t.name)}
                className={cn(
                  'group relative flex items-center gap-3.5 rounded-xl border p-3.5 text-left transition',
                  active
                    ? 'border-emerald-500/60 bg-emerald-500/10 ring-1 ring-emerald-500/30'
                    : 'border-zinc-800 bg-zinc-950/60 hover:border-zinc-700',
                  locked && 'opacity-75 hover:opacity-100'
                )}
              >
                {/* Live Color Swatch Preview */}
                <div
                  className="relative flex h-11 w-14 shrink-0 flex-col justify-between overflow-hidden rounded-lg border border-white/10 p-1.5"
                  style={{ backgroundColor: t.swatch.bg }}
                >
                  <div
                    className="h-2 w-full rounded-sm"
                    style={{ backgroundColor: t.swatch.card }}
                  />
                  <div className="flex items-center gap-1">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: t.swatch.accent }}
                    />
                    <span
                      className="h-2 w-5 rounded-full"
                      style={{ backgroundColor: t.swatch.accentSecondary, opacity: 0.7 }}
                    />
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-semibold text-zinc-100">{t.name}</span>
                    {t.supporterOnly && (
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-zinc-400">
                        Pro
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-zinc-500">{t.description}</p>
                </div>

                <div className="shrink-0">
                  {active ? (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-zinc-950">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  ) : locked ? (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-800 text-zinc-400">
                      <Lock className="h-3 w-3" />
                    </span>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Support NEXUS OS */}
      <section
        ref={supportCardRef}
        className="rounded-2xl border border-zinc-800/80 bg-gradient-to-br from-zinc-900/90 via-zinc-900/50 to-zinc-950 p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Heart className="h-4.5 w-4.5 text-emerald-400" />
            <h2 className="text-sm font-semibold text-zinc-100">Support NEXUS OS</h2>
          </div>
          {isSupporter && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
              <Sparkles className="h-2.5 w-2.5" />
              Active Supporter
            </span>
          )}
        </div>
        <p className="mt-1.5 text-xs text-zinc-400">
          {isSupporter
            ? 'Thank you for supporting NEXUS OS! All exclusive themes are unlocked on your account.'
            : 'Leave any contribution to support development and unlock Obsidian OLED, Nordic Frost, and Royal Amethyst themes.'}
        </p>

        {/* Quick-Fill Pills + Custom Amount Input */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {SUPPORT_AMOUNTS.map((amount) => {
            const active = validAmount === amount && amountInput === String(amount);
            return (
              <button
                key={amount}
                type="button"
                onClick={() => setAmountInput(String(amount))}
                className={cn(
                  'rounded-full border px-4 py-1.5 text-xs font-semibold transition',
                  active
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                    : 'border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700 hover:text-zinc-100'
                )}
              >
                ₹{amount}
              </button>
            );
          })}

          <div className="relative flex items-center">
            <span className="pointer-events-none absolute left-3 text-xs font-semibold text-zinc-400">
              ₹
            </span>
            <input
              type="number"
              min={1}
              step={1}
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              aria-label="Custom support amount in INR"
              placeholder="Custom"
              className="w-24 rounded-full border border-zinc-800 bg-zinc-950/80 py-1.5 pl-6 pr-3 text-xs font-semibold text-zinc-100 outline-none transition focus:border-emerald-500/60"
            />
          </div>
        </div>

        {/* Single Primary Button */}
        <button
          type="button"
          onClick={handlePayClick}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-emerald-500/15 transition hover:brightness-110 sm:w-auto"
        >
          Pay ₹{validAmount} via UPI
          <ArrowUpRight className="h-4 w-4" />
        </button>

        {/* Pending Verification Banner */}
        {pendingRequest && !isSupporter && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-cyan-500/25 bg-cyan-500/10 px-3 py-2 text-[11px] text-cyan-200">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>
              Verification pending for <strong>₹{pendingRequest.amount}</strong> (UTR ending in{' '}
              <strong>…{pendingRequest.utr.slice(-4)}</strong>).
            </span>
          </div>
        )}

        {/* Claim Supporter Badge Toggle */}
        <div className="mt-3">
          <button
            type="button"
            onClick={() => {
              setClaimOpen((v) => !v);
              setClaimError(null);
              setClaimSuccess(null);
            }}
            className="text-xs font-medium text-zinc-400 underline-offset-4 transition hover:text-emerald-300 hover:underline"
          >
            {claimOpen ? 'Hide claim form' : "I've Paid — Claim Supporter Badge"}
          </button>

          {claimOpen && renderClaimForm()}
        </div>
      </section>

      {/* PWA Install */}
      <section className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5">
        <div className="flex items-center gap-2">
          <Smartphone className="h-4.5 w-4.5 text-cyan-400" />
          <h2 className="text-sm font-semibold text-zinc-100">Cross-Device App</h2>
        </div>
        <p className="mt-1.5 text-xs text-zinc-400">
          {isInstalled
            ? 'NEXUS OS is installed on this device and ready for offline use.'
            : 'Install NEXUS OS to your home screen for instant launch and full-screen mode.'}
        </p>
        {canInstall && (
          <button
            type="button"
            onClick={onInstall}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            <Download className="h-3.5 w-3.5" />
            Install to Home Screen
          </button>
        )}
      </section>

      {/* Data & Security */}
      <section className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4.5 w-4.5 text-emerald-400" />
          <h2 className="text-sm font-semibold text-zinc-100">Privacy &amp; Data Export</h2>
        </div>
        <p className="mt-1.5 text-xs text-zinc-400">
          All data is stored under your private path (<code className="text-zinc-300">users/{uid.slice(0, 8)}…</code>)
          and protected by strict Firestore Security Rules.
        </p>
        <button
          type="button"
          onClick={handleExport}
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
        >
          <FileJson className="h-3.5 w-3.5" />
          Export JSON Backup
        </button>
      </section>

      {/* Desktop UPI QR Modal */}
      <Modal
        open={qrModalOpen}
        title={`Pay ₹${validAmount} via UPI`}
        onClose={() => setQrModalOpen(false)}
      >
        <div className="flex flex-col items-center text-center">
          <p className="max-w-sm text-xs leading-relaxed text-zinc-400">
            One-tap UPI works on Android &amp; iOS. On desktop, scan this QR code with any UPI app
            to pay <strong className="text-zinc-100">₹{validAmount}</strong>.
          </p>

          <div className="mt-5 rounded-2xl bg-white p-4 shadow-xl">
            <img
              src={qrImageUrl}
              alt={`Scan to pay ₹${validAmount} via UPI`}
              width={220}
              height={220}
              className="h-[220px] w-[220px] rounded-lg"
            />
          </div>

          <div className="mt-5 w-full text-left">
            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setClaimOpen((v) => !v);
                  setClaimError(null);
                  setClaimSuccess(null);
                }}
                className="text-xs font-medium text-emerald-400 underline-offset-4 transition hover:underline"
              >
                {claimOpen ? 'Hide claim form' : "I've Paid — Claim Supporter Badge"}
              </button>
            </div>
            {claimOpen && renderClaimForm()}
          </div>
        </div>
      </Modal>
    </div>
  );
}
