import { WifiOff, RefreshCw, Cloud } from 'lucide-react';
import type { SyncState } from '../../types';
import { cn } from '../../lib/utils';

export function SyncBadge({ state }: { state: SyncState }) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
        state === 'live' && 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
        state === 'syncing' && 'border-cyan-500/25 bg-cyan-500/10 text-cyan-300',
        state === 'offline' && 'border-amber-500/25 bg-amber-500/10 text-amber-300'
      )}
      title={
        state === 'live'
          ? 'Real-time sync connected'
          : state === 'syncing'
            ? 'Syncing changes with Firestore'
            : 'Offline mode — changes will sync when back online'
      }
    >
      {state === 'live' && <Cloud className="h-3.5 w-3.5" />}
      {state === 'syncing' && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
      {state === 'offline' && <WifiOff className="h-3.5 w-3.5" />}
      <span>{state === 'live' ? 'Live' : state === 'syncing' ? 'Syncing' : 'Offline'}</span>
    </div>
  );
}
