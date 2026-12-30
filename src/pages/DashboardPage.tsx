import { Check, Flame, Clock, Target, ArrowRight, Plus } from 'lucide-react';
import { CompletionRing } from '../components/dashboard/CompletionRing';
import { formatLongDate, formatTime12h, getGreeting } from '../lib/dates';
import { cn, pct } from '../lib/utils';
import type { Goal, Habit, NavTab, Routine } from '../types';

interface DashboardPageProps {
  displayName: string;
  todayRoutines: Routine[];
  routineCompletedIds: string[];
  onToggleRoutine: (routineId: string) => void;
  todayHabits: Habit[];
  habitCompletedIds: string[];
  onToggleHabit: (habit: Habit) => void;
  activeGoals: Goal[];
  onNavigate: (tab: NavTab) => void;
}

export function DashboardPage({
  displayName,
  todayRoutines,
  routineCompletedIds,
  onToggleRoutine,
  todayHabits,
  habitCompletedIds,
  onToggleHabit,
  activeGoals,
  onNavigate,
}: DashboardPageProps) {
  const routinesDone = todayRoutines.filter((r) => routineCompletedIds.includes(r.id)).length;
  const habitsDone = todayHabits.filter((h) => habitCompletedIds.includes(h.id)).length;
  const totalItems = todayRoutines.length + todayHabits.length;
  const totalDone = routinesDone + habitsDone;
  const overallPct = pct(totalDone, totalItems);
  const topStreak = todayHabits.reduce((max, h) => Math.max(max, h.currentStreak), 0);

  return (
    <div className="space-y-6">
      {/* Greeting & Hero Completion Card */}
      <section className="rounded-2xl border border-zinc-800/80 bg-gradient-to-br from-zinc-900/90 via-zinc-900/60 to-zinc-950 p-5 sm:p-6">
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="w-full space-y-4 text-center sm:w-auto sm:text-left">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-emerald-400">
                {formatLongDate()}
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
                {getGreeting()}, {displayName.split(' ')[0]}
              </h1>
              <p className="mt-1 text-sm text-zinc-400">
                {totalItems === 0
                  ? 'Add your first routine or habit to start tracking today.'
                  : `${totalDone} of ${totalItems} daily items completed.`}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 px-3 py-2.5">
                <div className="text-[11px] text-zinc-500">Routines</div>
                <div className="mt-0.5 text-base font-semibold text-zinc-100">
                  {routinesDone}/{todayRoutines.length}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 px-3 py-2.5">
                <div className="text-[11px] text-zinc-500">Habits</div>
                <div className="mt-0.5 text-base font-semibold text-zinc-100">
                  {habitsDone}/{todayHabits.length}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 px-3 py-2.5">
                <div className="text-[11px] text-zinc-500">Best Streak</div>
                <div className="mt-0.5 flex items-center justify-center gap-1 text-base font-semibold text-amber-400 sm:justify-start">
                  <Flame className="h-4 w-4" />
                  <span>{topStreak}d</span>
                </div>
              </div>
            </div>
          </div>

          <CompletionRing percentage={overallPct} label="Today" />
        </div>
      </section>

      {/* Routines & Habits Two-Column Grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Today's Routines */}
        <section className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4.5 w-4.5 text-cyan-400" />
              <h2 className="text-sm font-semibold text-zinc-100">Today&apos;s Routine</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('routines')}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 transition hover:text-zinc-100"
            >
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {todayRoutines.length === 0 ? (
            <button
              type="button"
              onClick={() => onNavigate('routines')}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-800 py-8 text-center text-xs text-zinc-500 transition hover:border-zinc-700 hover:text-zinc-300"
            >
              <Plus className="h-5 w-5" />
              <span>Schedule your first daily routine block</span>
            </button>
          ) : (
            <ul className="space-y-2">
              {todayRoutines.map((r) => {
                const done = routineCompletedIds.includes(r.id);
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => onToggleRoutine(r.id)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition',
                        done
                          ? 'border-emerald-500/20 bg-emerald-500/8 text-zinc-400'
                          : 'border-zinc-800/80 bg-zinc-950/60 text-zinc-100 hover:border-zinc-700'
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition',
                          done
                            ? 'border-emerald-500 bg-emerald-500 text-zinc-950'
                            : 'border-zinc-700 bg-zinc-900'
                        )}
                      >
                        {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className={cn('truncate text-sm font-medium', done && 'line-through')}>
                          {r.title}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {formatTime12h(r.startTime)} – {formatTime12h(r.endTime)} · {r.category}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Today's Habits */}
        <section className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="h-4.5 w-4.5 text-amber-400" />
              <h2 className="text-sm font-semibold text-zinc-100">Daily Habits</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('habits')}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 transition hover:text-zinc-100"
            >
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {todayHabits.length === 0 ? (
            <button
              type="button"
              onClick={() => onNavigate('habits')}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-800 py-8 text-center text-xs text-zinc-500 transition hover:border-zinc-700 hover:text-zinc-300"
            >
              <Plus className="h-5 w-5" />
              <span>Create a daily habit to build streaks</span>
            </button>
          ) : (
            <ul className="space-y-2">
              {todayHabits.map((h) => {
                const done = habitCompletedIds.includes(h.id);
                return (
                  <li key={h.id}>
                    <button
                      type="button"
                      onClick={() => onToggleHabit(h)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition',
                        done
                          ? 'border-emerald-500/20 bg-emerald-500/8 text-zinc-400'
                          : 'border-zinc-800/80 bg-zinc-950/60 text-zinc-100 hover:border-zinc-700'
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition',
                          done ? 'text-zinc-950' : 'border-zinc-700 bg-zinc-900'
                        )}
                        style={
                          done
                            ? { backgroundColor: h.color, borderColor: h.color }
                            : undefined
                        }
                      >
                        {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                      <span className={cn('min-w-0 flex-1 truncate text-sm font-medium', done && 'line-through')}>
                        {h.title}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-amber-400">
                        <Flame className="h-3 w-3" />
                        {h.currentStreak}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Active Goals Preview */}
      <section className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-4.5 w-4.5 text-emerald-400" />
            <h2 className="text-sm font-semibold text-zinc-100">Active Goals</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('goals')}
            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 transition hover:text-zinc-100"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {activeGoals.length === 0 ? (
          <button
            type="button"
            onClick={() => onNavigate('goals')}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-800 py-7 text-center text-xs text-zinc-500 transition hover:border-zinc-700 hover:text-zinc-300"
          >
            <Plus className="h-5 w-5" />
            <span>Set a weekly or long-term goal</span>
          </button>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeGoals.slice(0, 3).map((g) => {
              const progress = pct(g.currentValue, g.targetValue);
              return (
                <div
                  key={g.id}
                  onClick={() => onNavigate('goals')}
                  className="cursor-pointer rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4 transition hover:border-zinc-700"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-zinc-800/80 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-zinc-300">
                      {g.horizon === 'weekly' ? 'Weekly' : 'Long-term'}
                    </span>
                    <span className="text-xs font-semibold text-emerald-400">{progress}%</span>
                  </div>
                  <div className="mt-2 truncate text-sm font-medium text-zinc-100">{g.title}</div>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="mt-1.5 text-[11px] text-zinc-500">
                    {g.currentValue} / {g.targetValue} {g.unit}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
