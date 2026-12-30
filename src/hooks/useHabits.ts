import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  setDoc,
  serverTimestamp,
  orderBy,
  query,
  where,
  documentId,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  getTodayKey,
  getWeekday,
  getLastNDays,
  isHabitScheduledForDay,
  computeHabitStreak,
} from '../lib/dates';
import type { Habit, HabitInput, SyncState } from '../types';

export function useHabits(userId: string | undefined, dateKey: string = getTodayKey()) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logsByDate, setLogsByDate] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [syncState, setSyncState] = useState<SyncState>('syncing');

  const recentKeys = useMemo(() => getLastNDays(30, dateKey), [dateKey]);
  const last7Keys = useMemo(() => getLastNDays(7, dateKey), [dateKey]);
  const rangeStart = recentKeys[0];

  useEffect(() => {
    if (!db || !userId) {
      setHabits([]);
      setLogsByDate({});
      setLoading(false);
      return;
    }

    setSyncState('syncing');
    const habitsRef = collection(db, 'users', userId, 'habits');
    const q = query(habitsRef, orderBy('order', 'asc'));

    const unsubHabits = onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Habit, 'id'>),
        }));
        setHabits(list);
        setLoading(false);
        setSyncState(snap.metadata.fromCache && !navigator.onLine ? 'offline' : snap.metadata.hasPendingWrites ? 'syncing' : 'live');
      },
      (err) => {
        console.error('Habits subscription error:', err);
        setLoading(false);
        setSyncState('offline');
      }
    );

    const logsRef = collection(db, 'users', userId, 'habitLogs');
    const logsQuery = query(
      logsRef,
      where(documentId(), '>=', rangeStart),
      where(documentId(), '<=', dateKey)
    );

    const unsubLogs = onSnapshot(
      logsQuery,
      { includeMetadataChanges: true },
      (snap) => {
        const map: Record<string, string[]> = {};
        snap.docs.forEach((d) => {
          const data = d.data();
          map[d.id] = Array.isArray(data.completedIds) ? data.completedIds : [];
        });
        setLogsByDate(map);
      },
      (err) => {
        console.error('Habit logs subscription error:', err);
      }
    );

    return () => {
      unsubHabits();
      unsubLogs();
    };
  }, [userId, dateKey, rangeStart]);

  const activeHabits = useMemo(() => habits.filter((h) => !h.isArchived), [habits]);

  const todayWeekday = getWeekday(dateKey);
  const todayHabits = useMemo(
    () =>
      activeHabits.filter((h) =>
        isHabitScheduledForDay(h.frequency, h.targetDays, todayWeekday)
      ),
    [activeHabits, todayWeekday]
  );

  const completedIds = useMemo(() => logsByDate[dateKey] ?? [], [logsByDate, dateKey]);

  const completedTodayCount = useMemo(
    () => todayHabits.filter((h) => completedIds.includes(h.id)).length,
    [todayHabits, completedIds]
  );

  const addHabit = useCallback(
    async (input: HabitInput) => {
      if (!db || !userId) return;
      await addDoc(collection(db, 'users', userId, 'habits'), {
        title: input.title.trim().slice(0, 120),
        description: input.description.trim().slice(0, 300),
        color: /^#[0-9a-fA-F]{6}$/.test(input.color) ? input.color : '#10b981',
        icon: input.icon.trim().slice(0, 40) || 'Sparkles',
        frequency: input.frequency,
        targetDays: input.targetDays.slice(0, 7),
        currentStreak: 0,
        longestStreak: 0,
        lastCompletedDate: null,
        isArchived: false,
        order: Math.max(0, input.order),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    },
    [userId]
  );

  const updateHabit = useCallback(
    async (habit: Habit, patch: Partial<HabitInput>) => {
      if (!db || !userId) return;
      const color = patch.color ?? habit.color;
      await updateDoc(doc(db, 'users', userId, 'habits', habit.id), {
        title: (patch.title ?? habit.title).trim().slice(0, 120),
        description: (patch.description ?? habit.description).trim().slice(0, 300),
        color: /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#10b981',
        icon: (patch.icon ?? habit.icon).trim().slice(0, 40) || 'Sparkles',
        frequency: patch.frequency ?? habit.frequency,
        targetDays: (patch.targetDays ?? habit.targetDays).slice(0, 7),
        currentStreak: habit.currentStreak,
        longestStreak: habit.longestStreak,
        lastCompletedDate: habit.lastCompletedDate,
        isArchived: Boolean(patch.isArchived ?? habit.isArchived),
        order: Math.max(0, patch.order ?? habit.order),
        createdAt: habit.createdAt,
        updatedAt: serverTimestamp(),
      });
    },
    [userId]
  );

  const deleteHabit = useCallback(
    async (habitId: string) => {
      if (!db || !userId) return;
      await deleteDoc(doc(db, 'users', userId, 'habits', habitId));
    },
    [userId]
  );

  const toggleHabitComplete = useCallback(
    async (habit: Habit, targetDateKey: string = dateKey) => {
      if (!db || !userId) return;
      const currentList = logsByDate[targetDateKey] ?? [];
      const exists = currentList.includes(habit.id);
      const nextList = exists
        ? currentList.filter((id) => id !== habit.id)
        : [...currentList, habit.id].slice(0, 200);

      // Update the date log
      await setDoc(doc(db, 'users', userId, 'habitLogs', targetDateKey), {
        dateKey: targetDateKey,
        completedIds: nextList,
        updatedAt: serverTimestamp(),
      });

      // Recompute streak deterministically from the 30-day window
      const completedDates = new Set<string>();
      Object.entries(logsByDate).forEach(([dk, ids]) => {
        if (dk !== targetDateKey && ids.includes(habit.id)) {
          completedDates.add(dk);
        }
      });
      if (!exists) completedDates.add(targetDateKey);

      const { currentStreak, lastCompletedDate } = computeHabitStreak(completedDates, dateKey);
      const longestStreak = Math.max(habit.longestStreak, currentStreak);

      await updateDoc(doc(db, 'users', userId, 'habits', habit.id), {
        title: habit.title,
        description: habit.description,
        color: habit.color,
        icon: habit.icon,
        frequency: habit.frequency,
        targetDays: habit.targetDays,
        currentStreak: Math.min(100000, Math.max(0, currentStreak)),
        longestStreak: Math.min(100000, Math.max(0, longestStreak)),
        lastCompletedDate,
        isArchived: habit.isArchived,
        order: habit.order,
        createdAt: habit.createdAt,
        updatedAt: serverTimestamp(),
      });
    },
    [userId, dateKey, logsByDate]
  );

  return {
    habits: activeHabits,
    todayHabits,
    completedIds,
    completedTodayCount,
    logsByDate,
    last7Keys,
    loading,
    syncState,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleHabitComplete,
  };
}
