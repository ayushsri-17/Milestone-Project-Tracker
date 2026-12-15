import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
} from 'lucide-react';
import type { Task, TeamMember } from '../types';
import {
  formatShortDate,
  isTaskDueSoon,
  isTaskOverdue,
  toLocalDateString,
} from '../utils/date';
import { getDeadlineTasks } from '../utils/metrics';
import { DeadlineBadge, EmptyState, MemberAvatar, PriorityBadge, StatusBadge } from './Badge';

interface CalendarViewProps {
  tasks: Task[];
  members: TeamMember[];
  onOpenTask: (task: Task) => void;
  onCreateTaskOnDate: (deadlineDate: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarView({
  tasks,
  members,
  onOpenTask,
  onCreateTaskOnDate,
}: CalendarViewProps) {
  const [today] = useState(() => new Date());
  const todayStr = toLocalDateString(today);

  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const tasksByDeadline = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of tasks) {
      if (!task.deadline) continue;
      const list = map.get(task.deadline) ?? [];
      list.push(task);
      map.set(task.deadline, list);
    }
    return map;
  }, [tasks]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  // Build 42-cell (6-week) calendar grid
  const calendarDays = useMemo(() => {
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const startCell = new Date(year, month, 1 - firstDayOfWeek);
    const cells: Array<{ dateStr: string; dayNum: number; inMonth: boolean }> = [];

    for (let i = 0; i < 42; i++) {
      const d = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + i);
      cells.push({
        dateStr: toLocalDateString(d),
        dayNum: d.getDate(),
        inMonth: d.getMonth() === month,
      });
    }
    return cells;
  }, [year, month]);

  const selectedDayTasks = tasksByDeadline.get(selectedDate) ?? [];
  const overdueTasks = useMemo(
    () =>
      tasks
        .filter((t) => isTaskOverdue(t, todayStr))
        .sort((a, b) => a.deadline.localeCompare(b.deadline)),
    [tasks, todayStr]
  );
  const upcomingTasks = useMemo(
    () =>
      getDeadlineTasks(tasks)
        .filter((t) => t.deadline >= todayStr)
        .slice(0, 6),
    [tasks, todayStr]
  );

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Main Monthly Grid */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5 xl:col-span-8 dark:border-slate-800 dark:bg-slate-900">
        {/* Calendar Controls */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {monthLabel}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
                setSelectedDate(todayStr);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Today
            </button>
            <div className="inline-flex rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setCursor(new Date(year, month - 1, 1))}
                className="p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCursor(new Date(year, month + 1, 1))}
                className="border-l border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="mb-3 flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            Overdue
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            Due within 3 days
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
            Scheduled
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Completed
          </span>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 border-t border-l border-slate-200 text-center text-[11px] font-semibold text-slate-500 uppercase dark:border-slate-800 dark:text-slate-400">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="border-r border-b border-slate-200 bg-slate-50 py-2 dark:border-slate-800 dark:bg-slate-950/50"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 border-l border-slate-200 dark:border-slate-800">
          {calendarDays.map((cell) => {
            const dayTasks = tasksByDeadline.get(cell.dateStr) ?? [];
            const isToday = cell.dateStr === todayStr;
            const isSelected = cell.dateStr === selectedDate;

            return (
              <div
                key={cell.dateStr}
                onClick={() => setSelectedDate(cell.dateStr)}
                className={`min-h-[88px] cursor-pointer border-r border-b border-slate-200 p-1.5 transition-colors sm:min-h-[104px] dark:border-slate-800 ${
                  !cell.inMonth
                    ? 'bg-slate-50/70 text-slate-400 dark:bg-slate-950/40 dark:text-slate-600'
                    : 'bg-white dark:bg-slate-900'
                } ${isSelected ? 'ring-2 ring-inset ring-indigo-500' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'}`}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                      isToday
                        ? 'bg-indigo-600 text-white'
                        : cell.inMonth
                          ? 'text-slate-700 dark:text-slate-200'
                          : 'text-slate-400 dark:text-slate-600'
                    }`}
                  >
                    {cell.dayNum}
                  </span>
                  {dayTasks.length > 0 && (
                    <span className="text-[10px] font-semibold text-slate-400 sm:hidden">
                      {dayTasks.length}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  {dayTasks.slice(0, 3).map((t) => {
                    const overdue = isTaskOverdue(t, todayStr);
                    const dueSoon = isTaskDueSoon(t, 3, todayStr);
                    const chipClass =
                      t.status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-700 line-through dark:bg-emerald-950/50 dark:text-emerald-300'
                        : overdue
                          ? 'bg-rose-100 text-rose-800 font-semibold dark:bg-rose-950/70 dark:text-rose-200'
                          : dueSoon
                            ? 'bg-amber-100 text-amber-800 font-medium dark:bg-amber-950/60 dark:text-amber-200'
                            : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300';

                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenTask(t);
                        }}
                        className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] transition hover:opacity-85 ${chipClass}`}
                        title={`${t.title} (${t.status})`}
                      >
                        {t.title}
                      </button>
                    );
                  })}
                  {dayTasks.length > 3 && (
                    <p className="px-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      +{dayTasks.length - 3} more
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Side Panel: Selected Day + Overdue + Upcoming */}
      <div className="space-y-5 xl:col-span-4">
        {/* Selected Date Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                Selected Date
              </p>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {formatShortDate(selectedDate)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onCreateTaskOnDate(selectedDate)}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Task
            </button>
          </div>

          {selectedDayTasks.length === 0 ? (
            <EmptyState
              icon={<CalendarIcon className="h-5 w-5" />}
              title="No deadlines on this date"
              description="Click Add Task above to schedule work due on this day."
            />
          ) : (
            <div className="space-y-2.5">
              {selectedDayTasks.map((task) => {
                const assignee = memberMap.get(task.assigneeId);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onOpenTask(task)}
                    className="w-full rounded-xl border border-slate-200 p-3 text-left transition-colors hover:border-indigo-300 hover:bg-slate-50/70 dark:border-slate-800 dark:hover:border-indigo-700 dark:hover:bg-slate-800/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {task.title}
                      </p>
                      <PriorityBadge priority={task.priority} size="xs" />
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <StatusBadge status={task.status} size="xs" />
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <MemberAvatar member={assignee} size="xs" />
                        {assignee?.name}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Overdue Tasks Alert Panel */}
        <section className="rounded-2xl border border-rose-200/80 bg-white p-4 shadow-2xs dark:border-rose-900/50 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-rose-700 uppercase dark:text-rose-400">
              <AlertCircle className="h-4 w-4" />
              Overdue Deadlines ({overdueTasks.length})
            </h3>
          </div>
          {overdueTasks.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No overdue tasks right now.
            </p>
          ) : (
            <div className="space-y-2">
              {overdueTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onOpenTask(task)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg bg-rose-50/70 px-3 py-2 text-left hover:bg-rose-100/70 dark:bg-rose-950/30 dark:hover:bg-rose-950/50"
                >
                  <span className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                    {task.title}
                  </span>
                  <DeadlineBadge task={task} />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Upcoming Deadlines Panel */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
            <Clock className="h-4 w-4 text-indigo-500" />
            Upcoming Deadlines
          </h3>
          {upcomingTasks.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No upcoming deadlines scheduled.
            </p>
          ) : (
            <div className="space-y-2">
              {upcomingTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onOpenTask(task)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 text-left hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                >
                  <span className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                    {task.title}
                  </span>
                  <DeadlineBadge task={task} />
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
