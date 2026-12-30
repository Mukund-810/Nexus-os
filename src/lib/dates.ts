const PAD = (n: number) => String(n).padStart(2, '0');

export function toDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${PAD(date.getMonth() + 1)}-${PAD(date.getDate())}`;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function addDays(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

export function getLastNDays(n: number, endKey: string = getTodayKey()): string[] {
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    days.push(addDays(endKey, -i));
  }
  return days;
}

export function getWeekday(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

export function getDayShortLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short' });
}

export function formatLongDate(date: Date = new Date()): string {
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${mStr} ${suffix}`;
}

export function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export const WEEKDAYS = [
  { value: 0, label: 'Sun', short: 'S' },
  { value: 1, label: 'Mon', short: 'M' },
  { value: 2, label: 'Tue', short: 'T' },
  { value: 3, label: 'Wed', short: 'W' },
  { value: 4, label: 'Thu', short: 'T' },
  { value: 5, label: 'Fri', short: 'F' },
  { value: 6, label: 'Sat', short: 'S' },
];

export function isHabitScheduledForDay(
  frequency: 'daily' | 'weekdays' | 'custom',
  targetDays: number[],
  weekday: number
): boolean {
  if (frequency === 'daily') return true;
  if (frequency === 'weekdays') return weekday >= 1 && weekday <= 5;
  return targetDays.includes(weekday);
}

/**
 * Computes consecutive streak ending at today (or yesterday if not completed today)
 * given a set of dateKeys where the habit was completed.
 */
export function computeHabitStreak(
  completedDateSet: Set<string>,
  todayKey: string = getTodayKey()
): { currentStreak: number; lastCompletedDate: string | null } {
  const sorted = Array.from(completedDateSet).sort();
  const lastCompletedDate = sorted.length > 0 ? sorted[sorted.length - 1] : null;

  let cursor = completedDateSet.has(todayKey) ? todayKey : addDays(todayKey, -1);
  let streak = 0;

  while (completedDateSet.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return { currentStreak: streak, lastCompletedDate };
}
