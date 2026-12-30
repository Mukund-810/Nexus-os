import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  orderBy,
  query,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Goal, GoalInput, GoalMilestone, SyncState } from '../types';

export function useGoals(userId: string | undefined) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncState, setSyncState] = useState<SyncState>('syncing');

  useEffect(() => {
    if (!db || !userId) {
      setGoals([]);
      setLoading(false);
      return;
    }

    setSyncState('syncing');
    const goalsRef = collection(db, 'users', userId, 'goals');
    const q = query(goalsRef, orderBy('createdAt', 'desc'));

    const unsub = onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Goal, 'id'>),
        }));
        setGoals(list);
        setLoading(false);
        setSyncState(snap.metadata.fromCache && !navigator.onLine ? 'offline' : snap.metadata.hasPendingWrites ? 'syncing' : 'live');
      },
      (err) => {
        console.error('Goals subscription error:', err);
        setLoading(false);
        setSyncState('offline');
      }
    );

    return () => unsub();
  }, [userId]);

  const activeGoals = useMemo(() => goals.filter((g) => g.status === 'active'), [goals]);
  const weeklyGoals = useMemo(() => goals.filter((g) => g.horizon === 'weekly'), [goals]);
  const longTermGoals = useMemo(() => goals.filter((g) => g.horizon === 'long-term'), [goals]);

  const addGoal = useCallback(
    async (input: GoalInput) => {
      if (!db || !userId) return;
      const target = Math.max(1, Number(input.targetValue) || 1);
      const current = Math.max(0, Number(input.currentValue) || 0);
      await addDoc(collection(db, 'users', userId, 'goals'), {
        title: input.title.trim().slice(0, 140),
        description: input.description.trim().slice(0, 500),
        horizon: input.horizon,
        category: input.category.trim().slice(0, 40) || 'Personal',
        currentValue: current,
        targetValue: target,
        unit: input.unit.trim().slice(0, 30) || 'units',
        deadline: input.deadline && /^\d{4}-\d{2}-\d{2}$/.test(input.deadline) ? input.deadline : null,
        milestones: input.milestones.slice(0, 50),
        status: current >= target ? 'completed' : input.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    },
    [userId]
  );

  const updateGoal = useCallback(
    async (goal: Goal, patch: Partial<GoalInput>) => {
      if (!db || !userId) return;
      const target = Math.max(0.01, Number(patch.targetValue ?? goal.targetValue) || 1);
      const current = Math.max(0, Number(patch.currentValue ?? goal.currentValue) || 0);
      const deadline = patch.deadline !== undefined ? patch.deadline : goal.deadline;
      const status =
        patch.status ?? (current >= target ? 'completed' : goal.status === 'completed' ? 'active' : goal.status);

      await updateDoc(doc(db, 'users', userId, 'goals', goal.id), {
        title: (patch.title ?? goal.title).trim().slice(0, 140),
        description: (patch.description ?? goal.description).trim().slice(0, 500),
        horizon: patch.horizon ?? goal.horizon,
        category: (patch.category ?? goal.category).trim().slice(0, 40) || 'Personal',
        currentValue: current,
        targetValue: target,
        unit: (patch.unit ?? goal.unit).trim().slice(0, 30) || 'units',
        deadline: deadline && /^\d{4}-\d{2}-\d{2}$/.test(deadline) ? deadline : null,
        milestones: (patch.milestones ?? goal.milestones).slice(0, 50),
        status,
        createdAt: goal.createdAt,
        updatedAt: serverTimestamp(),
      });
    },
    [userId]
  );

  const adjustProgress = useCallback(
    async (goal: Goal, delta: number) => {
      const next = Math.max(0, Math.min(goal.targetValue * 2, Number((goal.currentValue + delta).toFixed(2))));
      await updateGoal(goal, {
        currentValue: next,
        status: next >= goal.targetValue ? 'completed' : 'active',
      });
    },
    [updateGoal]
  );

  const toggleMilestone = useCallback(
    async (goal: Goal, milestoneId: string) => {
      const nextMilestones: GoalMilestone[] = goal.milestones.map((m) =>
        m.id === milestoneId ? { ...m, completed: !m.completed } : m
      );
      await updateGoal(goal, { milestones: nextMilestones });
    },
    [updateGoal]
  );

  const deleteGoal = useCallback(
    async (goalId: string) => {
      if (!db || !userId) return;
      await deleteDoc(doc(db, 'users', userId, 'goals', goalId));
    },
    [userId]
  );

  return {
    goals,
    activeGoals,
    weeklyGoals,
    longTermGoals,
    loading,
    syncState,
    addGoal,
    updateGoal,
    adjustProgress,
    toggleMilestone,
    deleteGoal,
  };
}
