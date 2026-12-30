import { type ReactNode } from 'react';
import {
  LayoutDashboard,
  Clock,
  Flame,
  Target,
  Settings,
  Download,
} from 'lucide-react';
import type { NavTab, SyncState, UserProfile } from '../../types';
import { SyncBadge } from './SyncBadge';
import { cn } from '../../lib/utils';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  syncState: SyncState;
  profile: UserProfile | null;
  email: string;
  canInstall: boolean;
  onInstall: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Today', icon: LayoutDashboard },
  { id: 'routines', label: 'Routines', icon: Clock },
  { id: 'habits', label: 'Habits', icon: Flame },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AppShell({
  activeTab,
  onSelectTab,
  syncState,
  profile,
  email,
  canInstall,
  onInstall,
  children,
}: AppShellProps) {
  const displayName = profile?.displayName || email.split('@')[0] || 'User';
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="flex min-h-screen bg-zinc-950 text-zinc-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-800/80 bg-zinc-950/90 md:flex">
        <div className="flex h-16 items-center gap-3 border-b border-zinc-800/60 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-sm font-black text-zinc-950 shadow-lg shadow-emerald-500/20">
            N
          </div>
          <div>
            <div className="text-sm font-bold tracking-wider text-zinc-100">NEXUS OS</div>
            <div className="text-[11px] text-zinc-500">Personal Operating System</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all',
                  active
                    ? 'bg-emerald-500/12 text-emerald-300 ring-1 ring-emerald-500/25'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
                )}
              >
                <Icon className="h-4.5 w-4.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-zinc-800/60 p-4">
          {canInstall && (
            <button
              type="button"
              onClick={onInstall}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <Download className="h-3.5 w-3.5" />
              Install App
            </button>
          )}
          <div className="flex items-center gap-3 rounded-xl bg-zinc-900/70 p-2.5">
            {profile?.photoURL ? (
              <img
                src={profile.photoURL}
                alt={displayName}
                className="h-8 w-8 rounded-lg object-cover"
              />
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-xs font-semibold text-zinc-200">
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-zinc-100">{displayName}</div>
              <div className="truncate text-[11px] text-zinc-500">{email}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Mobile/Desktop Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-800/70 bg-zinc-950/85 px-4 backdrop-blur-md md:h-16 md:px-8">
          <div className="flex items-center gap-2.5 md:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-500 text-xs font-black text-zinc-950">
              N
            </div>
            <span className="text-sm font-bold tracking-wider">NEXUS OS</span>
          </div>
          <div className="hidden text-sm font-medium capitalize text-zinc-400 md:block">
            {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
          </div>
          <div className="flex items-center gap-2.5">
            {canInstall && (
              <button
                type="button"
                onClick={onInstall}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 md:hidden"
              >
                <Download className="h-3 w-3" />
                Install
              </button>
            )}
            <SyncBadge state={syncState} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-5 md:px-8 md:pb-10 md:pt-7">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-zinc-800/80 bg-zinc-950/92 backdrop-blur-lg md:hidden">
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-medium transition-colors',
                  active ? 'text-emerald-400' : 'text-zinc-500'
                )}
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
