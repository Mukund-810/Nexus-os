import type { Timestamp } from 'firebase/firestore';

export type ThemeId = 'midnight' | 'obsidian' | 'nordic' | 'amethyst';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  timezone: string;
  isSupporter?: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface SupporterRequest {
  id: string;
  uid: string;
  email: string;
  amount: number;
  utr: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Timestamp;
}

export interface Routine {
  id: string;
  title: string;
  startTime: string; // "HH:mm"
  endTime: string;   // "HH:mm"
  category: string;
  daysOfWeek: number[]; // 0 (Sun) .. 6 (Sat)
  order: number;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type RoutineInput = Omit<Routine, 'id' | 'createdAt' | 'updatedAt'>;

export interface DateLog {
  dateKey: string; // "YYYY-MM-DD"
  completedIds: string[];
  updatedAt: Timestamp;
}

export type HabitFrequency = 'daily' | 'weekdays' | 'custom';

export interface Habit {
  id: string;
  title: string;
  description: string;
  color: string; // "#rrggbb"
  icon: string;
  frequency: HabitFrequency;
  targetDays: number[]; // 0..6
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null; // "YYYY-MM-DD"
  isArchived: boolean;
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type HabitInput = Omit<
  Habit,
  'id' | 'currentStreak' | 'longestStreak' | 'lastCompletedDate' | 'createdAt' | 'updatedAt'
>;

export type GoalHorizon = 'weekly' | 'long-term';
export type GoalStatus = 'active' | 'completed' | 'archived';

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  horizon: GoalHorizon;
  category: string;
  currentValue: number;
  targetValue: number;
  unit: string;
  deadline: string | null; // "YYYY-MM-DD"
  milestones: GoalMilestone[];
  status: GoalStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type GoalInput = Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>;

export type NavTab = 'dashboard' | 'routines' | 'habits' | 'goals' | 'settings';
export type SyncState = 'live' | 'syncing' | 'offline';
