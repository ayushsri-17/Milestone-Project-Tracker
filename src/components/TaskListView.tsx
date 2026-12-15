import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  ListTodo,
  Paperclip,
  Plus,
  Search,
  StickyNote,
  Trash2,
} from 'lucide-react';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type TeamMember,
} from '../types';
import { formatMonthDay, isTaskOverdue } from '../utils/date';
import { calculateMemberMetrics } from '../utils/metrics';
import { PRIORITY_STYLES } from '../utils/styles';
import { DeadlineBadge, EmptyState, MemberAvatar, PriorityBadge, StatusBadge } from './Badge';

interface TaskListViewProps {
  mode: 'my-tasks' | 'all-tasks';
  tasks: Task[];
  members: TeamMember[];
  activeMemberId: string;
  isAdmin?: boolean;
  initialStatusFilter?: TaskStatus | 'ALL';
  onChangeActiveMember: (memberId: string) => void;
  onOpenTask: (task: Task) => void;
  onCreateTask: () => void;
  onQuickStatusChange: (taskId: string, status: TaskStatus) => void;
  onQuickAssigneeChange: (taskId: string, assigneeId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

type SortKey = 'deadline' | 'priority' | 'createdAt' | 'status';

export function TaskListView({
  mode,
  tasks,
  members,
  activeMemberId,
  isAdmin = false,
  initialStatusFilter = 'ALL',
  onChangeActiveMember,
  onOpenTask,
  onCreateTask,
  onQuickStatusChange,
  onQuickAssigneeChange,
  onDeleteTask,
}: TaskListViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'ALL'>(initialStatusFilter);
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'ALL'>('ALL');
  const [memberFilter, setMemberFilter] = useState<string>('ALL');
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('deadline');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activeMember = members.find((m) => m.id === activeMemberId) ?? members[0];
  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  const myMetrics = useMemo(
    () => calculateMemberMetrics(activeMember, tasks),
    [activeMember, tasks]
  );

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (mode === 'my-tasks' && t.assigneeId !== activeMemberId) return false;
        if (mode === 'all-tasks' && memberFilter !== 'ALL' && t.assigneeId !== memberFilter) {
          return false;
        }
        if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
        if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
        if (onlyOverdue && !isTaskOverdue(t)) return false;

        if (q) {
          const matchesTitle = t.title.toLowerCase().includes(q);
          const matchesDesc = t.description.toLowerCase().includes(q);
          const matchesNote = t.note.toLowerCase().includes(q);
          const matchesAttachment = t.attachments.some((a) => a.name.toLowerCase().includes(q));
          if (!matchesTitle && !matchesDesc && !matchesNote && !matchesAttachment) return false;
        }
        return true;
      })
      .slice()
      .sort((a, b) => {
        if (sortBy === 'deadline') {
          if (a.status === 'Completed' && b.status !== 'Completed') return 1;
          if (a.status !== 'Completed' && b.status === 'Completed') return -1;
          return (a.deadline || '9999-99-99').localeCompare(b.deadline || '9999-99-99');
        }
        if (sortBy === 'priority') {
          return PRIORITY_STYLES[b.priority].rank - PRIORITY_STYLES[a.priority].rank;
        }
        if (sortBy === 'status') {
          return TASK_STATUSES.indexOf(a.status) - TASK_STATUSES.indexOf(b.status);
        }
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [
    tasks,
    mode,
    activeMemberId,
    memberFilter,
    statusFilter,
    priorityFilter,
    onlyOverdue,
    search,
    sortBy,
  ]);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setPriorityFilter('ALL');
    setMemberFilter('ALL');
    setOnlyOverdue(false);
  };

  const hasActiveFilters =
    search.trim() !== '' ||
    statusFilter !== 'ALL' ||
    priorityFilter !== 'ALL' ||
    (mode === 'all-tasks' && memberFilter !== 'ALL') ||
    onlyOverdue;

  return (
    <div className="space-y-5">
      {/* My Tasks Header Strip */}
      {mode === 'my-tasks' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            {isAdmin ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Viewing tasks for:
                </span>
                {members.map((m) => {
                  const selected = m.id === activeMemberId;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeActiveMember(m.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        selected
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <MemberAvatar member={m} size="xs" />
                      {m.name}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <MemberAvatar member={activeMember} size="sm" />
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {activeMember?.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeMember?.role} &bull; Code {activeMember?.code}
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span>
                Assigned: <strong className="text-slate-900 dark:text-slate-100">{myMetrics.assigned}</strong>
              </span>
              <span className="text-emerald-600 dark:text-emerald-400">
                Completed: <strong>{myMetrics.completed}</strong>
              </span>
              <span className="text-amber-600 dark:text-amber-400">
                Pending: <strong>{myMetrics.pending}</strong>
              </span>
              {myMetrics.overdue > 0 && (
                <span className="font-semibold text-rose-600 dark:text-rose-400">
                  Overdue: {myMetrics.overdue}
                </span>
              )}
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {myMetrics.progressPercentage}% done
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[210px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks, notes, or attached files..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'ALL')}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Statuses</option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'ALL')}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Priorities</option>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          {mode === 'all-tasks' && (
            <select
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ALL">All Members</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setOnlyOverdue((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
              onlyOverdue
                ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <AlertCircle className="h-3.5 w-3.5" />
            Overdue Only
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="deadline">Sort: Deadline</option>
            <option value="priority">Sort: Priority</option>
            <option value="status">Sort: Status</option>
            <option value="createdAt">Sort: Newest</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={<ListTodo className="h-5 w-5" />}
          title={hasActiveFilters ? 'No matching tasks' : 'No tasks in this view'}
          description={
            hasActiveFilters
              ? 'Try clearing or adjusting your search and filters.'
              : mode === 'my-tasks'
                ? `${activeMember?.name} has no assigned tasks yet.`
                : 'Create a task to start tracking progress across your team.'
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={onCreateTask}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Task
              </button>
            )
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs md:block dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                    <th className="px-4 py-3">Task</th>
                    <th className="px-3 py-3">Assignee</th>
                    <th className="px-3 py-3">Priority</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Start</th>
                    <th className="px-3 py-3">Deadline</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredTasks.map((task) => {
                    const assignee = memberMap.get(task.assigneeId);
                    const overdue = isTaskOverdue(task);
                    return (
                      <tr
                        key={task.id}
                        className={`group transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40 ${
                          overdue ? 'bg-rose-50/20 dark:bg-rose-950/10' : ''
                        }`}
                      >
                        <td className="max-w-md px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => onOpenTask(task)}
                            className="text-left"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-sm font-semibold ${
                                  task.status === 'Completed'
                                    ? 'text-slate-400 line-through dark:text-slate-500'
                                    : 'text-slate-900 group-hover:text-indigo-600 dark:text-slate-100 dark:group-hover:text-indigo-400'
                                }`}
                              >
                                {task.title}
                              </span>
                            </div>
                            {task.description && (
                              <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                                {task.description}
                              </p>
                            )}
                            {(task.attachments.length > 0 || task.note) && (
                              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                {task.attachments.length > 0 && (
                                  <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                    <Paperclip className="h-3 w-3 text-indigo-500" />
                                    {task.attachments.length}{' '}
                                    {task.attachments.length === 1 ? 'attachment' : 'attachments'}
                                  </span>
                                )}
                                {task.note && (
                                  <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                                    <StickyNote className="h-3 w-3" />
                                    Note
                                  </span>
                                )}
                              </div>
                            )}
                          </button>
                        </td>

                        <td className="px-3 py-3.5">
                          <div className="flex items-center gap-2">
                            <MemberAvatar member={assignee} size="xs" />
                            <select
                              value={task.assigneeId}
                              onChange={(e) => onQuickAssigneeChange(task.id, e.target.value)}
                              className="rounded border border-transparent bg-transparent py-1 text-xs font-medium text-slate-700 hover:border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none dark:text-slate-200 dark:hover:border-slate-700 dark:focus:bg-slate-800"
                              aria-label={`Assignee for ${task.title}`}
                            >
                              {members.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </td>

                        <td className="px-3 py-3.5">
                          <PriorityBadge priority={task.priority} />
                        </td>

                        <td className="px-3 py-3.5">
                          <select
                            value={task.status}
                            onChange={(e) =>
                              onQuickStatusChange(task.id, e.target.value as TaskStatus)
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            aria-label={`Status for ${task.title}`}
                          >
                            {TASK_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="px-3 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                          {task.startDate ? formatMonthDay(task.startDate) : '—'}
                        </td>

                        <td className="px-3 py-3.5">
                          <DeadlineBadge task={task} />
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            {task.status !== 'Completed' && (
                              <button
                                type="button"
                                onClick={() => onQuickStatusChange(task.id, 'Completed')}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-400"
                                title="Mark Completed"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onOpenTask(task)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                              title="Edit task, attachments & notes"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>

                            {confirmDeleteId === task.id ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteTask(task.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-500"
                              >
                                Delete?
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(task.id)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                                title="Delete task"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {filteredTasks.map((task) => {
              const assignee = memberMap.get(task.assigneeId);
              return (
                <div
                  key={task.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenTask(task)}
                      className="text-left text-sm font-semibold text-slate-900 dark:text-slate-100"
                    >
                      {task.title}
                    </button>
                    <PriorityBadge priority={task.priority} size="xs" />
                  </div>

                  {task.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                      {task.description}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <StatusBadge status={task.status} size="xs" />
                    <DeadlineBadge task={task} />
                    {task.attachments.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        <Paperclip className="h-3 w-3" />
                        {task.attachments.length}
                      </span>
                    )}
                    {task.note && (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                        <StickyNote className="h-3 w-3" />
                        Note
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <MemberAvatar member={assignee} size="xs" />
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {assignee?.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={task.status}
                        onChange={(e) =>
                          onQuickStatusChange(task.id, e.target.value as TaskStatus)
                        }
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                      >
                        {TASK_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => onOpenTask(task)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                      >
                        Open
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
