import type { Task } from '../types';

/**
 * Returns local YYYY-MM-DD string for a Date object (avoids UTC offset shifts).
 */
export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToLocalDate(days: number, base: Date = new Date()): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return toLocalDateString(d);
}

export function addHoursToISO(hours: number, base: Date = new Date()): string {
  return new Date(base.getTime() + hours * 60 * 60 * 1000).toISOString();
}

export function parseLocalDate(dateStr: string): Date | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isTaskOverdue(task: Pick<Task, 'status' | 'deadline'>, todayStr = toLocalDateString()): boolean {
  if (task.status === 'Completed' || !task.deadline) return false;
  return task.deadline < todayStr;
}

export function isTaskDueToday(task: Pick<Task, 'status' | 'deadline'>, todayStr = toLocalDateString()): boolean {
  if (task.status === 'Completed' || !task.deadline) return false;
  return task.deadline === todayStr;
}

export function isTaskDueSoon(
  task: Pick<Task, 'status' | 'deadline'>,
  withinDays = 3,
  todayStr = toLocalDateString()
): boolean {
  if (task.status === 'Completed' || !task.deadline) return false;
  if (task.deadline < todayStr) return false;
  const futureStr = addDaysToLocalDate(withinDays);
  return task.deadline <= futureStr;
}

export function formatShortDate(dateStr: string): string {
  const d = parseLocalDate(dateStr) ?? new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr || '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMonthDay(dateStr: string): string {
  const d = parseLocalDate(dateStr) ?? new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr || '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(isoStr: string): string {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatRelativeTime(isoStr: string): string {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = Date.now() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return formatMonthDay(isoStr);
}

export function daysUntilDeadline(deadline: string, todayStr = toLocalDateString()): number | null {
  const target = parseLocalDate(deadline);
  const today = parseLocalDate(todayStr);
  if (!target || !today) return null;
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}
