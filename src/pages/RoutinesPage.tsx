import { useState, type FormEvent } from 'react';
import { Plus, Check, Pencil, Trash2, Clock } from 'lucide-react';
import { Modal } from '../components/ui/Modal';
import { formatTime12h, WEEKDAYS } from '../lib/dates';
import { cn, ROUTINE_CATEGORIES } from '../lib/utils';
import type { Routine, RoutineInput } from '../types';

interface RoutinesPageProps {
  routines: Routine[];
  todayRoutines: Routine[];
  completedIds: string[];
  onToggleComplete: (id: string) => void;
  onAdd: (input: RoutineInput) => Promise<void>;
  onUpdate: (routine: Routine, patch: Partial<RoutineInput>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const DEFAULT_FORM = {
  title: '',
  startTime: '07:00',
  endTime: '08:00',
  category: 'Focus',
  daysOfWeek: [1, 2, 3, 4, 5],
  isActive: true,
};

export function RoutinesPage({
  routines,
  todayRoutines,
  completedIds,
  onToggleComplete,
  onAdd,
  onUpdate,
  onDelete,
}: RoutinesPageProps) {
  const [view, setView] = useState<'today' | 'all'>('today');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Routine | null>(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);

  const displayed = view === 'today' ? todayRoutines : routines;

  const openCreate = () => {
    setEditing(null);
    setForm(DEFAULT_FORM);
    setModalOpen(true);
  };

  const openEdit = (r: Routine) => {
    setEditing(r);
    setForm({
      title: r.title,
      startTime: r.startTime,
      endTime: r.endTime,
      category: r.category,
      daysOfWeek: r.daysOfWeek,
      isActive: r.isActive,
    });
    setModalOpen(true);
  };

  const toggleDay = (d: number) => {
    setForm((prev) => {
      const exists = prev.daysOfWeek.includes(d);
      const next = exists ? prev.daysOfWeek.filter((x) => x !== d) : [...prev.daysOfWeek, d].sort();
      return { ...prev, daysOfWeek: next.length > 0 ? next : prev.daysOfWeek };
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await onUpdate(editing, form);
      } else {
        await onAdd({ ...form, order: routines.length });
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
            Daily Routines
          </h1>
          <p className="text-sm text-zinc-400">
            Time-block your day and check off routines in real time.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          Add Routine
        </button>
      </div>

      {/* View Toggle */}
      <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900/60 p-1">
        <button
          type="button"
          onClick={() => setView('today')}
          className={cn(
            'rounded-lg px-3.5 py-1.5 text-xs font-medium transition',
            view === 'today' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
          )}
        >
          Today ({todayRoutines.length})
        </button>
        <button
          type="button"
          onClick={() => setView('all')}
          className={cn(
            'rounded-lg px-3.5 py-1.5 text-xs font-medium transition',
            view === 'all' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
          )}
        >
          All Schedules ({routines.length})
        </button>
      </div>

      {/* List */}
      {displayed.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 py-14 text-center">
          <Clock className="mb-3 h-8 w-8 text-zinc-600" />
          <p className="text-sm font-medium text-zinc-300">No routines scheduled</p>
          <p className="mt-1 text-xs text-zinc-500">
            Create your morning, deep work, or evening wind-down blocks.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {displayed.map((r) => {
            const done = completedIds.includes(r.id);
            return (
              <div
                key={r.id}
                className={cn(
                  'flex items-center gap-3.5 rounded-2xl border p-4 transition',
                  done
                    ? 'border-emerald-500/20 bg-emerald-500/5'
                    : 'border-zinc-800/80 bg-zinc-900/40 hover:border-zinc-700'
                )}
              >
                <button
                  type="button"
                  onClick={() => onToggleComplete(r.id)}
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition',
                    done
                      ? 'border-emerald-500 bg-emerald-500 text-zinc-950'
                      : 'border-zinc-700 bg-zinc-950 hover:border-emerald-500/60'
                  )}
                  aria-label={done ? 'Mark incomplete' : 'Mark complete'}
                >
                  {done && <Check className="h-4 w-4 stroke-[3]" />}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn('text-sm font-semibold text-zinc-100', done && 'text-zinc-400 line-through')}>
                      {r.title}
                    </span>
                    <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                      {r.category}
                    </span>
                    {!r.isActive && (
                      <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                        Paused
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                    <span>
                      {formatTime12h(r.startTime)} – {formatTime12h(r.endTime)}
                    </span>
                    <span className="flex gap-1">
                      {WEEKDAYS.map((d) => (
                        <span
                          key={d.value}
                          className={cn(
                            'inline-flex h-4 w-4 items-center justify-center rounded text-[9px] font-semibold',
                            r.daysOfWeek.includes(d.value)
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-zinc-800/60 text-zinc-600'
                          )}
                        >
                          {d.short}
                        </span>
                      ))}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(r)}
                    className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-100"
                    aria-label="Edit routine"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(r.id)}
                    className="rounded-lg p-2 text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                    aria-label="Delete routine"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit Routine' : 'New Routine'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Title</label>
            <input
              type="text"
              required
              maxLength={120}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Morning Deep Work"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500/60"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Start</label>
              <input
                type="time"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500/60"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">End</label>
              <input
                type="time"
                required
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500/60"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Category</label>
            <div className="flex flex-wrap gap-2">
              {ROUTINE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setForm({ ...form, category: cat })}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-medium transition',
                    form.category === cat
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700'
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">Repeat Days</label>
            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAYS.map((d) => {
                const selected = form.daysOfWeek.includes(d.value);
                return (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => toggleDay(d.value)}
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
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="h-4 w-4 rounded border-zinc-700 accent-emerald-500"
            />
            Active in daily schedule
          </label>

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
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Routine'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
