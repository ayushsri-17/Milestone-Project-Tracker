import { useMemo, useState } from 'react';
import { GripVertical, Paperclip, Plus, Search, StickyNote } from 'lucide-react';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type TeamMember,
} from '../types';
import { isTaskOverdue } from '../utils/date';
import { STATUS_STYLES } from '../utils/styles';
import { DeadlineBadge, MemberAvatar, PriorityBadge } from './Badge';

interface KanbanViewProps {
  tasks: Task[];
  members: TeamMember[];
  onOpenTask: (task: Task) => void;
  onCreateTaskInStatus: (status: TaskStatus) => void;
  onMoveTask: (taskId: string, newStatus: TaskStatus) => void;
}

export function KanbanView({
  tasks,
  members,
  onOpenTask,
  onCreateTaskInStatus,
  onMoveTask,
}: KanbanViewProps) {
  const [search, setSearch] = useState('');
  const [memberFilter, setMemberFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'ALL'>('ALL');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);

  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (memberFilter !== 'ALL' && t.assigneeId !== memberFilter) return false;
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (q) {
        const match =
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.note.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [tasks, memberFilter, priorityFilter, search]);

  return (
    <div className="space-y-4">
      {/* Kanban Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter Kanban cards..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <select
          value={memberFilter}
          onChange={(e) => setMemberFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Members</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'ALL')}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Priorities</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <span className="text-[11px] text-slate-400 dark:text-slate-500">
          Drag cards between columns to update status
        </span>
      </div>

      {/* Horizontal Scrollable 5-Column Board */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        {TASK_STATUSES.map((status) => {
          const columnTasks = filteredTasks.filter((t) => t.status === status);
          const style = STATUS_STYLES[status];
          const isDropTarget = dragOverStatus === status;

          return (
            <div
              key={status}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dragOverStatus !== status) setDragOverStatus(status);
              }}
              onDragLeave={() => {
                if (dragOverStatus === status) setDragOverStatus(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const droppedId = e.dataTransfer.getData('text/plain') || draggedTaskId;
                setDragOverStatus(null);
                setDraggedTaskId(null);
                if (droppedId) {
                  onMoveTask(droppedId, status);
                }
              }}
              className={`flex min-h-[420px] flex-col rounded-2xl border p-3 transition-all ${
                style.columnBg
              } ${
                isDropTarget
                  ? 'border-indigo-500 ring-2 ring-indigo-500/30'
                  : style.columnBorder
              }`}
            >
              {/* Column Header */}
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${style.dot}`} />
                  <h3 className="text-xs font-bold tracking-wide text-slate-800 uppercase dark:text-slate-200">
                    {status}
                  </h3>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-2xs dark:bg-slate-800 dark:text-slate-300">
                    {columnTasks.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onCreateTaskInStatus(status)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                  title={`Add task in ${status}`}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              {/* Cards */}
              <div className="flex-1 space-y-2.5">
                {columnTasks.length === 0 ? (
                  <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-slate-300/80 px-3 text-center text-[11px] text-slate-400 dark:border-slate-700 dark:text-slate-500">
                    {isDropTarget ? `Drop here to move to ${status}` : 'No tasks in this column'}
                  </div>
                ) : (
                  columnTasks.map((task) => {
                    const assignee = memberMap.get(task.assigneeId);
                    const overdue = isTaskOverdue(task);
                    const isDragging = draggedTaskId === task.id;

                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedTaskId(task.id);
                          e.dataTransfer.setData('text/plain', task.id);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverStatus(null);
                        }}
                        onClick={() => onOpenTask(task)}
                        className={`group cursor-pointer rounded-xl border bg-white p-3 shadow-2xs transition-all hover:border-indigo-300 hover:shadow-sm dark:bg-slate-900 dark:hover:border-indigo-700 ${
                          overdue
                            ? 'border-rose-300/90 dark:border-rose-900/70'
                            : 'border-slate-200 dark:border-slate-800'
                        } ${isDragging ? 'opacity-45 scale-[0.98]' : ''}`}
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <PriorityBadge priority={task.priority} size="xs" />
                          <GripVertical className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500 dark:text-slate-600" />
                        </div>

                        <h4
                          className={`text-xs font-semibold leading-snug ${
                            task.status === 'Completed'
                              ? 'text-slate-400 line-through dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </h4>

                        {task.description && (
                          <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                            {task.description}
                          </p>
                        )}

                        {(task.attachments.length > 0 || task.note) && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {task.attachments.length > 0 && (
                              <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                <Paperclip className="h-2.5 w-2.5 text-indigo-500" />
                                {task.attachments.length}
                              </span>
                            )}
                            {task.note && (
                              <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                                <StickyNote className="h-2.5 w-2.5" />
                                Note
                              </span>
                            )}
                          </div>
                        )}

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <MemberAvatar member={assignee} size="xs" />
                            <span className="truncate text-[11px] font-medium text-slate-600 dark:text-slate-300">
                              {assignee?.name.split(' ')[0]}
                            </span>
                          </div>
                          <DeadlineBadge task={task} />
                        </div>

                        {/* Quick Move Fallback for Touch / Keyboard */}
                        <div
                          className="mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800/80"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            value={task.status}
                            onChange={(e) => onMoveTask(task.id, e.target.value as TaskStatus)}
                            className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            aria-label={`Move ${task.title}`}
                          >
                            {TASK_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                Move to: {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
