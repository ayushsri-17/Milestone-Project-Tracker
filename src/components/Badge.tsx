import React from 'react';
import { AlertCircle, CalendarClock, CheckCircle2, Clock } from 'lucide-react';
import type { Task, TaskPriority, TaskStatus, TeamMember } from '../types';
import { daysUntilDeadline, formatMonthDay, isTaskOverdue } from '../utils/date';
import { getInitials, PRIORITY_STYLES, STATUS_STYLES } from '../utils/styles';

export function StatusBadge({ status, size = 'sm' }: { status: TaskStatus; size?: 'xs' | 'sm' }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${
        size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      } ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority, size = 'sm' }: { priority: TaskPriority; size?: 'xs' | 'sm' }) {
  const style = PRIORITY_STYLES[priority];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-medium whitespace-nowrap ${
        size === 'xs' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'
      } ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {priority}
    </span>
  );
}

export function MemberAvatar({
  member,
  size = 'sm',
}: {
  member?: TeamMember;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}) {
  const sizeClass =
    size === 'xs'
      ? 'h-5 w-5 text-[10px]'
      : size === 'sm'
        ? 'h-7 w-7 text-xs'
        : size === 'md'
          ? 'h-9 w-9 text-sm'
          : 'h-11 w-11 text-base';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white shadow-xs ${sizeClass}`}
      style={{ backgroundColor: member?.color || '#64748b' }}
      title={member?.name || 'Unassigned'}
    >
      {getInitials(member?.name || '?')}
    </span>
  );
}

export function DeadlineBadge({ task }: { task: Pick<Task, 'status' | 'deadline'> }) {
  if (!task.deadline) {
    return <span className="text-xs text-slate-400">No deadline</span>;
  }

  if (task.status === 'Completed') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {formatMonthDay(task.deadline)}
      </span>
    );
  }

  const overdue = isTaskOverdue(task);
  const daysLeft = daysUntilDeadline(task.deadline);

  if (overdue) {
    const overdueDays = daysLeft !== null ? Math.abs(daysLeft) : 0;
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-1.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
        <AlertCircle className="h-3.5 w-3.5" />
        {formatMonthDay(task.deadline)} ({overdueDays}d overdue)
      </span>
    );
  }

  if (daysLeft === 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
        <Clock className="h-3.5 w-3.5" />
        Due today
      </span>
    );
  }

  if (daysLeft !== null && daysLeft <= 3) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50/70 px-1.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
        <CalendarClock className="h-3.5 w-3.5" />
        {formatMonthDay(task.deadline)} ({daysLeft}d left)
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400">
      <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
      {formatMonthDay(task.deadline)}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900/40">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
