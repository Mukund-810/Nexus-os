import { useState, type FormEvent } from 'react';
import { Plus, Target, Minus, Pencil, Trash2, Check, Calendar } from 'lucide-react';
import { Modal } from '../components/ui/Modal';
import { cn, createLocalId, GOAL_CATEGORIES, pct } from '../lib/utils';
import type { Goal, GoalHorizon, GoalInput, GoalMilestone } from '../types';

interface GoalsPageProps {
  weeklyGoals: Goal[];
  longTermGoals: Goal[];
  onAdd: (input: GoalInput) => Promise<void>;
  onUpdate: (goal: Goal, patch: Partial<GoalInput>) => Promise<void>;
  onAdjustProgress: (goal: Goal, delta: number) => void;
  onToggleMilestone: (goal: Goal, milestoneId: string) => void;
  onDelete: (id: string) => Promise<void>;
}

const DEFAULT_FORM = {
  title: '',
  description: '',
  horizon: 'weekly' as GoalHorizon,
  category: 'Personal',
  currentValue: 0,
  targetValue: 10,
  unit: 'hrs',
  deadline: '',
  milestones: [] as GoalMilestone[],
};

export function GoalsPage({
  weeklyGoals,
  longTermGoals,
  onAdd,
  onUpdate,
  onAdjustProgress,
  onToggleMilestone,
  onDelete,
}: GoalsPageProps) {
  const [tab, setTab] = useState<GoalHorizon>('weekly');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [milestoneText, setMilestoneText] = useState('');
  const [saving, setSaving] = useState(false);

  const displayed = tab === 'weekly' ? weeklyGoals : longTermGoals;

  const openCreate = () => {
    setEditing(null);
    setForm({ ...DEFAULT_FORM, horizon: tab });
    setMilestoneText('');
    setModalOpen(true);
  };

  const openEdit = (g: Goal) => {
    setEditing(g);
    setForm({
      title: g.title,
      description: g.description,
      horizon: g.horizon,
      category: g.category,
      currentValue: g.currentValue,
      targetValue: g.targetValue,
      unit: g.unit,
      deadline: g.deadline ?? '',
      milestones: g.milestones,
    });
    setMilestoneText('');
    setModalOpen(true);
  };

  const addMilestoneDraft = () => {
    const trimmed = milestoneText.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      milestones: [...prev.milestones, { id: createLocalId(), title: trimmed, completed: false }],
    }));
    setMilestoneText('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const payload: GoalInput = {
        title: form.title,
        description: form.description,
        horizon: form.horizon,
        category: form.category,
        currentValue: Number(form.currentValue) || 0,
        targetValue: Math.max(1, Number(form.targetValue) || 1),
        unit: form.unit || 'units',
        deadline: form.deadline || null,
        milestones: form.milestones,
        status: Number(form.currentValue) >= Number(form.targetValue) ? 'completed' : 'active',
      };
      if (editing) {
        await onUpdate(editing, payload);
      } else {
        await onAdd(payload);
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
          <h1 className="text-xl font-bold tracking-tight text-zinc-50 sm:text-2xl">Goals</h1>
          <p className="text-sm text-zinc-400">
            Track weekly sprints and long-term milestones with live progress bars.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          New Goal
        </button>
      </div>

      {/* Horizon Toggle */}
      <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900/60 p-1">
        <button
          type="button"
          onClick={() => setTab('weekly')}
          className={cn(
            'rounded-lg px-4 py-1.5 text-xs font-medium transition',
            tab === 'weekly' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
          )}
        >
          Weekly ({weeklyGoals.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('long-term')}
          className={cn(
            'rounded-lg px-4 py-1.5 text-xs font-medium transition',
            tab === 'long-term' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
          )}
        >
          Long-Term ({longTermGoals.length})
        </button>
      </div>

      {displayed.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 py-14 text-center">
          <Target className="mb-3 h-8 w-8 text-zinc-600" />
          <p className="text-sm font-medium text-zinc-300">
            No {tab === 'weekly' ? 'weekly' : 'long-term'} goals yet
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Define measurable targets and track every step forward.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {displayed.map((g) => {
            const progress = pct(g.currentValue, g.targetValue);
            const completed = g.status === 'completed' || progress >= 100;
            return (
              <div
                key={g.id}
                className={cn(
                  'rounded-2xl border p-5 transition',
                  completed
                    ? 'border-emerald-500/30 bg-emerald-500/5'
                    : 'border-zinc-800/80 bg-zinc-900/40 hover:border-zinc-700'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                        {g.category}
                      </span>
                      {completed && (
                        <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          Completed
                        </span>
                      )}
                      {g.deadline && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                          <Calendar className="h-3 w-3" />
                          {g.deadline}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-zinc-100">{g.title}</h3>
                    {g.description && (
                      <p className="mt-0.5 text-xs text-zinc-400">{g.description}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => openEdit(g)}
                      className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-100"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(g.id)}
                      className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar + Quick Controls */}
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">
                      <strong className="text-zinc-100">{g.currentValue}</strong> / {g.targetValue} {g.unit}
                    </span>
                    <span className="font-semibold text-emerald-400">{progress}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onAdjustProgress(g, -1)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 transition hover:border-zinc-700"
                      aria-label="Decrease progress"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onAdjustProgress(g, 1)}
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      1 {g.unit}
                    </button>
                  </div>
                </div>

                {/* Milestones */}
                {g.milestones.length > 0 && (
                  <ul className="mt-4 space-y-1.5 border-t border-zinc-800/70 pt-3">
                    {g.milestones.map((m) => (
                      <li key={m.id}>
                        <button
                          type="button"
                          onClick={() => onToggleMilestone(g, m.id)}
                          className="flex w-full items-center gap-2 text-left text-xs transition hover:text-zinc-100"
                        >
                          <span
                            className={cn(
                              'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                              m.completed
                                ? 'border-emerald-500 bg-emerald-500 text-zinc-950'
                                : 'border-zinc-700'
                            )}
                          >
                            {m.completed && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>
                          <span className={cn(m.completed ? 'text-zinc-500 line-through' : 'text-zinc-300')}>
                            {m.title}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit Goal' : 'New Goal'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Goal Title</label>
            <input
              type="text"
              required
              maxLength={140}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Run 25 km this week"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500/60"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Description</label>
            <input
              type="text"
              maxLength={500}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Optional notes"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500/60"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Horizon</label>
              <select
                value={form.horizon}
                onChange={(e) => setForm({ ...form, horizon: e.target.value as GoalHorizon })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 outline-none"
              >
                <option value="weekly">Weekly</option>
                <option value="long-term">Long-Term</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 outline-none"
              >
                {GOAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Current</label>
              <input
                type="number"
                min={0}
                step="any"
                value={form.currentValue}
                onChange={(e) => setForm({ ...form, currentValue: Number(e.target.value) })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Target</label>
              <input
                type="number"
                min={1}
                step="any"
                required
                value={form.targetValue}
                onChange={(e) => setForm({ ...form, targetValue: Number(e.target.value) })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Unit</label>
              <input
                type="text"
                maxLength={30}
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="hrs, km"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Deadline (optional)</label>
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100 outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Milestones (optional)</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={milestoneText}
                onChange={(e) => setMilestoneText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addMilestoneDraft();
                  }
                }}
                placeholder="Add a milestone step"
                className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none"
              />
              <button
                type="button"
                onClick={addMilestoneDraft}
                className="rounded-xl border border-zinc-700 bg-zinc-800 px-3 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
              >
                Add
              </button>
            </div>
            {form.milestones.length > 0 && (
              <ul className="mt-2 space-y-1">
                {form.milestones.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between rounded-lg bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300"
                  >
                    <span>{m.title}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          milestones: prev.milestones.filter((x) => x.id !== m.id),
                        }))
                      }
                      className="text-zinc-500 hover:text-rose-400"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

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
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Goal'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
