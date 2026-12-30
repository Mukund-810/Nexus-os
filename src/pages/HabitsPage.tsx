import { useState, type FormEvent } from 'react';
import { Plus, Flame, Check, Pencil, Trash2, Trophy } from 'lucide-react';
import { Modal } from '../components/ui/Modal';
import { getDayShortLabel, WEEKDAYS } from '../lib/dates';
import { cn, HABIT_COLORS } from '../lib/utils';
import type { Habit, HabitFrequency, HabitInput } from '../types';

interface HabitsPageProps {
  habits: Habit[];
  completedIds: string[];
  logsByDate: Record<string, string[]>;
  last7Keys: string[];
  onToggleComplete: (habit: Habit, dateKey?: string) => void;
  onAdd: (input: HabitInput) => Promise<void>;
  onUpdate: (habit: Habit, patch: Partial<HabitInput>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const DEFAULT_FORM = {
  title: '',
  description: '',
  color: HABIT_COLORS[0],
  icon: 'Flame',
  frequency: 'daily' as HabitFrequency,
  targetDays: [0, 1, 2, 3, 4, 5, 6],
  isArchived: false,
};

export function HabitsPage({
  habits,
  completedIds,
  logsByDate,
  last7Keys,
  onToggleComplete,
  onAdd,
  onUpdate,
  onDelete,
}: HabitsPageProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm(DEFAULT_FORM);
    setModalOpen(true);
  };

  const openEdit = (h: Habit) => {
    setEditing(h);
    setForm({
      title: h.title,
      description: h.description,
      color: h.color,
      icon: h.icon,
      frequency: h.frequency,
      targetDays: h.targetDays,
      isArchived: h.isArchived,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await onUpdate(editing, form);
      } else {
        await onAdd({ ...form, order: habits.length });
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-50 sm:text-2xl">
            Habits &amp; Streaks
          </h1>
          <p className="text-sm text-zinc-400">
            Build daily consistency with automatic streak tracking.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          New Habit
        </button>
      </div>

      {habits.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 py-14 text-center">
          <Flame className="mb-3 h-8 w-8 text-zinc-600" />
          <p className="text-sm font-medium text-zinc-300">No habits tracked yet</p>
          <p className="mt-1 text-xs text-zinc-500">
            Start small — reading, hydration, workout, journaling, or meditation.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {habits.map((h) => {
            const doneToday = completedIds.includes(h.id);
            return (
              <div
                key={h.id}
                className="flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5 transition hover:border-zinc-700"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleComplete(h)}
                      className={cn(
                        'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition',
                        doneToday ? 'text-zinc-950' : 'border-zinc-700 bg-zinc-950 hover:border-zinc-500'
                      )}
                      style={
                        doneToday
                          ? { backgroundColor: h.color, borderColor: h.color }
                          : undefined
                      }
                      aria-label={doneToday ? 'Undo today' : 'Complete today'}
                    >
                      {doneToday && <Check className="h-4 w-4 stroke-[3]" />}
                    </button>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-zinc-100">{h.title}</h3>
                      {h.description && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-zinc-400">{h.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => openEdit(h)}
                      className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-100"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(h.id)}
                      className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Streak stats & 7-day history */}
                <div className="mt-5 space-y-3">
                  <div className="flex items-center gap-4 text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-400">
                      <Flame className="h-3.5 w-3.5" />
                      {h.currentStreak} day streak
                    </span>
                    <span className="inline-flex items-center gap-1 text-zinc-500">
                      <Trophy className="h-3.5 w-3.5" />
                      Best: {h.longestStreak}d
                    </span>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {last7Keys.map((dk) => {
                      const done = (logsByDate[dk] ?? []).includes(h.id);
                      return (
                        <button
                          key={dk}
                          type="button"
                          onClick={() => onToggleComplete(h, dk)}
                          className="flex flex-col items-center gap-1 rounded-lg p-1 transition hover:bg-zinc-800/60"
                          title={dk}
                        >
                          <span className="text-[10px] text-zinc-500">{getDayShortLabel(dk).slice(0, 1)}</span>
                          <span
                            className={cn(
                              'flex h-6 w-6 items-center justify-center rounded-md border text-[10px] transition',
                              done ? 'border-transparent text-zinc-950' : 'border-zinc-800 bg-zinc-950'
                            )}
                            style={done ? { backgroundColor: h.color } : undefined}
                          >
                            {done && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit Habit' : 'New Habit'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Habit Title</label>
            <input
              type="text"
              required
              maxLength={120}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Read 20 pages"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500/60"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Description (optional)</label>
            <input
              type="text"
              maxLength={300}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Why this habit matters"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500/60"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">Accent Color</label>
            <div className="flex gap-2.5">
              {HABIT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, color: c })}
                  className={cn(
                    'h-7 w-7 rounded-full transition',
                    form.color === c && 'ring-2 ring-white ring-offset-2 ring-offset-zinc-950'
                  )}
                  style={{ backgroundColor: c }}
                  aria-label={`Color ${c}`}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">Frequency</label>
            <div className="grid grid-cols-3 gap-2">
              {(['daily', 'weekdays', 'custom'] as HabitFrequency[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setForm({ ...form, frequency: f })}
                  className={cn(
                    'rounded-lg border py-2 text-xs font-medium capitalize transition',
                    form.frequency === f
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {form.frequency === 'custom' && (
            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAYS.map((d) => {
                const selected = form.targetDays.includes(d.value);
                return (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        targetDays: selected
                          ? prev.targetDays.filter((x) => x !== d.value)
                          : [...prev.targetDays, d.value].sort(),
                      }))
                    }
                    className={cn(
                      'rounded-lg border py-2 text-xs font-medium transition',
                      selected
                        ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300'
                        : 'border-zinc-800 bg-zinc-900 text-zinc-500'
                    )}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-zinc-800 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-500 px-5 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
