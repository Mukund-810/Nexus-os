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
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { getTodayKey, getWeekday } from '../lib/dates';
import type { Routine, RoutineInput, SyncState } from '../types';

export function useRoutines(userId: string | undefined, dateKey: string = getTodayKey()) {
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncState, setSyncState] = useState<SyncState>('syncing');

  useEffect(() => {
    if (!db || !userId) {
      setRoutines([]);
      setCompletedIds([]);
      setLoading(false);
      return;
    }

    setSyncState('syncing');
    const routinesRef = collection(db, 'users', userId, 'routines');
    const q = query(routinesRef, orderBy('startTime', 'asc'));

    const unsubRoutines = onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Routine, 'id'>),
        }));
        setRoutines(list);
        setLoading(false);
        setSyncState(snap.metadata.fromCache && !navigator.onLine ? 'offline' : snap.metadata.hasPendingWrites ? 'syncing' : 'live');
      },
      (err) => {
        console.error('Routines subscription error:', err);
        setLoading(false);
        setSyncState('offline');
      }
    );

    const logRef = doc(db, 'users', userId, 'routineLogs', dateKey);
    const unsubLog = onSnapshot(
      logRef,
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setCompletedIds(Array.isArray(data.completedIds) ? data.completedIds : []);
        } else {
          setCompletedIds([]);
        }
      },
      (err) => {
        console.error('Routine log subscription error:', err);
      }
    );

    return () => {
      unsubRoutines();
      unsubLog();
    };
  }, [userId, dateKey]);

  const todayWeekday = getWeekday(dateKey);

  const todayRoutines = useMemo(
    () =>
      routines
        .filter((r) => r.isActive && r.daysOfWeek.includes(todayWeekday))
        .sort((a, b) => a.startTime.localeCompare(b.startTime) || a.order - b.order),
    [routines, todayWeekday]
  );

  const completedTodayCount = useMemo(
    () => todayRoutines.filter((r) => completedIds.includes(r.id)).length,
    [todayRoutines, completedIds]
  );

  const addRoutine = useCallback(
    async (input: RoutineInput) => {
      if (!db || !userId) return;
      const days = input.daysOfWeek.length > 0 ? input.daysOfWeek : [0, 1, 2, 3, 4, 5, 6];
      await addDoc(collection(db, 'users', userId, 'routines'), {
        title: input.title.trim().slice(0, 120),
        startTime: input.startTime,
        endTime: input.endTime,
        category: input.category.trim().slice(0, 40) || 'Focus',
        daysOfWeek: days.slice(0, 7),
        order: Math.max(0, input.order),
        isActive: Boolean(input.isActive),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    },
    [userId]
  );

  const updateRoutine = useCallback(
    async (routine: Routine, patch: Partial<RoutineInput>) => {
      if (!db || !userId) return;
      const days = (patch.daysOfWeek ?? routine.daysOfWeek);
      await updateDoc(doc(db, 'users', userId, 'routines', routine.id), {
        title: (patch.title ?? routine.title).trim().slice(0, 120),
        startTime: patch.startTime ?? routine.startTime,
        endTime: patch.endTime ?? routine.endTime,
        category: (patch.category ?? routine.category).trim().slice(0, 40) || 'Focus',
        daysOfWeek: (days.length > 0 ? days : [0, 1, 2, 3, 4, 5, 6]).slice(0, 7),
        order: Math.max(0, patch.order ?? routine.order),
        isActive: Boolean(patch.isActive ?? routine.isActive),
        createdAt: routine.createdAt,
        updatedAt: serverTimestamp(),
      });
    },
    [userId]
  );

  const deleteRoutine = useCallback(
    async (routineId: string) => {
      if (!db || !userId) return;
      await deleteDoc(doc(db, 'users', userId, 'routines', routineId));
    },
    [userId]
  );

  const toggleRoutineComplete = useCallback(
    async (routineId: string) => {
      if (!db || !userId) return;
      const exists = completedIds.includes(routineId);
      const next = exists
        ? completedIds.filter((id) => id !== routineId)
        : [...completedIds, routineId].slice(0, 200);

      await setDoc(doc(db, 'users', userId, 'routineLogs', dateKey), {
        dateKey,
        completedIds: next,
        updatedAt: serverTimestamp(),
      });
    },
    [userId, dateKey, completedIds]
  );

  return {
    routines,
    todayRoutines,
    completedIds,
    completedTodayCount,
    loading,
    syncState,
    addRoutine,
    updateRoutine,
    deleteRoutine,
    toggleRoutineComplete,
  };
}
