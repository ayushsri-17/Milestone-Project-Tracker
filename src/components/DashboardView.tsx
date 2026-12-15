import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Layers,
  ListChecks,
  Paperclip,
  StickyNote,
} from 'lucide-react';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type ActivityEntry,
  type NavView,
  type Task,
  type TaskStatus,
  type TeamMember,
} from '../types';
import { formatRelativeTime } from '../utils/date';
import {
  calculateDashboardMetrics,
  calculateMemberMetrics,
  getDeadlineTasks,
} from '../utils/metrics';
import { PRIORITY_STYLES, STATUS_STYLES } from '../utils/styles';
import { DeadlineBadge, EmptyState, MemberAvatar, PriorityBadge, StatusBadge } from './Badge';

interface DashboardViewProps {
  tasks: Task[];
  members: TeamMember[];
  activities: ActivityEntry[];
  onOpenTask: (task: Task) => void;
  onCreateTask: () => void;
  onNavigate: (view: NavView, filterStatus?: TaskStatus) => void;
}

export function DashboardView({
  tasks,
  members,
  activities,
  onOpenTask,
  onCreateTask,
  onNavigate,
}: DashboardViewProps) {
  const [hoveredStatus, setHoveredStatus] = useState<TaskStatus | null>(null);

  const metrics = calculateDashboardMetrics(tasks);
  const memberMetrics = members.map((m) => calculateMemberMetrics(m, tasks));
  const deadlineTasks = getDeadlineTasks(tasks, 6);
  const recentActivities = activities.slice(0, 8);

  const memberMap = new Map(members.map((m) => [m.id, m]));

  // SVG Donut calculation
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  const donutSegments = TASK_STATUSES.reduce<
    Array<{
      status: TaskStatus;
      count: number;
      percentage: number;
      strokeDasharray: string;
      strokeDashoffset: number;
      color: string;
    }>
  >((acc, status) => {
    const count = metrics.byStatus[status];
    const ratio = metrics.total > 0 ? count / metrics.total : 0;
    const prevOffset =
      acc.length > 0
        ? Math.abs(acc[acc.length - 1].strokeDashoffset) +
          (metrics.total > 0 ? (acc[acc.length - 1].count / metrics.total) * circumference : 0)
        : 0;
    acc.push({
      status,
      count,
      percentage: metrics.total > 0 ? Math.round(ratio * 100) : 0,
      strokeDasharray: `${ratio * circumference} ${circumference}`,
      strokeDashoffset: -prevOffset,
      color: STATUS_STYLES[status].hex,
    });
    return acc;
  }, []);

  const maxMemberAssigned = Math.max(1, ...memberMetrics.map((m) => m.assigned));

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          label="Total Tasks"
          value={metrics.total}
          icon={<Layers className="h-4 w-4 text-indigo-500" />}
          accent="border-slate-200 dark:border-slate-800"
          subtext="Across all statuses"
        />
        <KpiCard
          label="Completed"
          value={metrics.completed}
          icon={<CheckCircle2 className="h-4 w-4 text-emerald-500" />}
          accent="border-emerald-200/70 dark:border-emerald-900/50"
          subtext={`${metrics.completionPercentage}% of total`}
        />
        <KpiCard
          label="In Progress"
          value={metrics.inProgress}
          icon={<Clock className="h-4 w-4 text-blue-500" />}
          accent="border-blue-200/70 dark:border-blue-900/50"
          subtext={`${metrics.underReview} under review`}
        />
        <KpiCard
          label="Pending"
          value={metrics.pending}
          icon={<ListChecks className="h-4 w-4 text-amber-500" />}
          accent="border-amber-200/70 dark:border-amber-900/50"
          subtext={`${metrics.todo} to do • ${metrics.blocked} blocked`}
        />
        <KpiCard
          label="Overdue"
          value={metrics.overdue}
          icon={<AlertTriangle className="h-4 w-4 text-rose-500" />}
          accent={
            metrics.overdue > 0
              ? 'border-rose-300 bg-rose-50/40 dark:border-rose-900/70 dark:bg-rose-950/20'
              : 'border-slate-200 dark:border-slate-800'
          }
          valueClass={metrics.overdue > 0 ? 'text-rose-600 dark:text-rose-400' : undefined}
          subtext={metrics.overdue > 0 ? 'Needs immediate attention' : 'All on schedule'}
        />

        {/* Overall Completion Card */}
        <div className="col-span-2 flex flex-col justify-between rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/70 to-white p-4 shadow-2xs sm:col-span-1 dark:border-indigo-900/60 dark:from-indigo-950/40 dark:to-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              Completion
            </span>
            <span className="text-xl font-bold text-indigo-700 dark:text-indigo-300">
              {metrics.completionPercentage}%
            </span>
          </div>
          <div className="mt-3">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-indigo-950">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-500 dark:bg-indigo-400"
                style={{ width: `${metrics.completionPercentage}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              {metrics.completed} of {metrics.total} tasks done
            </p>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Status Donut Chart */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Task Status Breakdown
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click a status to inspect tasks
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('kanban')}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Open Kanban
            </button>
          </div>

          {metrics.total === 0 ? (
            <EmptyState
              icon={<Layers className="h-5 w-5" />}
              title="No tasks yet"
              description="Create your first task to see live status charts."
              action={
                <button
                  type="button"
                  onClick={onCreateTask}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  Create Task
                </button>
              }
            />
          ) : (
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
                <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="transparent"
                    stroke="currentColor"
                    strokeWidth="16"
                    className="text-slate-100 dark:text-slate-800"
                  />
                  {donutSegments.map((seg) =>
                    seg.count > 0 ? (
                      <circle
                        key={seg.status}
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="transparent"
                        stroke={seg.color}
                        strokeWidth={hoveredStatus === seg.status ? 20 : 16}
                        strokeDasharray={seg.strokeDasharray}
                        strokeDashoffset={seg.strokeDashoffset}
                        className="cursor-pointer transition-all duration-200"
                        onMouseEnter={() => setHoveredStatus(seg.status)}
                        onMouseLeave={() => setHoveredStatus(null)}
                        onClick={() => onNavigate('all-tasks', seg.status)}
                      />
                    ) : null
                  )}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {hoveredStatus ? metrics.byStatus[hoveredStatus] : metrics.total}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {hoveredStatus ?? 'Total'}
                  </span>
                </div>
              </div>

              <div className="w-full flex-1 space-y-2">
                {donutSegments.map((seg) => (
                  <button
                    key={seg.status}
                    type="button"
                    onMouseEnter={() => setHoveredStatus(seg.status)}
                    onMouseLeave={() => setHoveredStatus(null)}
                    onClick={() => onNavigate('all-tasks', seg.status)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                      hoveredStatus === seg.status
                        ? 'bg-slate-100 dark:bg-slate-800'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: seg.color }}
                      />
                      {seg.status}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {seg.count}{' '}
                      <span className="font-normal text-slate-400">({seg.percentage}%)</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Priority Pill Summary */}
          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="mb-2 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
              Priority Distribution
            </p>
            <div className="grid grid-cols-4 gap-2">
              {TASK_PRIORITIES.map((p) => (
                <div
                  key={p}
                  className="rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-center dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{p}</p>
                  <p
                    className="text-sm font-bold"
                    style={{ color: PRIORITY_STYLES[p].hex }}
                  >
                    {metrics.byPriority[p]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Team Contribution Chart */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Team Progress & Workload
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Individual completion rate and active workload across all {members.length} team
                members
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('team')}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Manage Team
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-4">
            {memberMetrics.map((mm) => {
              const completedWidth = (mm.completed / maxMemberAssigned) * 100;
              const pendingWidth = (mm.pending / maxMemberAssigned) * 100;
              return (
                <div
                  key={mm.member.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800/80 dark:bg-slate-950/40"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <MemberAvatar member={mm.member} size="sm" />
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {mm.member.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {mm.member.role}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <span className="text-slate-600 dark:text-slate-300">
                        <strong className="text-slate-900 dark:text-slate-100">{mm.assigned}</strong>{' '}
                        assigned
                      </span>
                      <span className="text-emerald-600 dark:text-emerald-400">
                        <strong>{mm.completed}</strong> done
                      </span>
                      <span className="text-amber-600 dark:text-amber-400">
                        <strong>{mm.pending}</strong> pending
                      </span>
                      {mm.overdue > 0 && (
                        <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                          {mm.overdue} overdue
                        </span>
                      )}
                      <span className="min-w-[40px] text-right font-bold text-indigo-600 dark:text-indigo-400">
                        {mm.progressPercentage}%
                      </span>
                    </div>
                  </div>

                  {/* Stacked Workload Bar */}
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="bg-emerald-500 transition-all duration-500"
                      style={{ width: `${completedWidth}%` }}
                      title={`${mm.completed} completed`}
                    />
                    <div
                      className="bg-indigo-400/80 transition-all duration-500 dark:bg-indigo-500/70"
                      style={{ width: `${pendingWidth}%` }}
                      title={`${mm.pending} pending`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Upcoming Deadlines & Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Upcoming Deadlines */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-indigo-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Upcoming & Overdue Deadlines
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View Calendar
            </button>
          </div>

          {deadlineTasks.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5 text-emerald-500" />}
              title="No upcoming deadlines"
              description="All tasks with deadlines are completed, or no tasks have been scheduled yet."
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {deadlineTasks.map((task) => {
                const assignee = memberMap.get(task.assigneeId);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onOpenTask(task)}
                    className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40 px-2 rounded-lg"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {task.title}
                        </p>
                        {task.attachments.length > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-400">
                            <Paperclip className="h-3 w-3" />
                            {task.attachments.length}
                          </span>
                        )}
                        {task.note && (
                          <span title="Has note">
                            <StickyNote className="h-3 w-3 text-amber-500" />
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <StatusBadge status={task.status} size="xs" />
                        <PriorityBadge priority={task.priority} size="xs" />
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                          <MemberAvatar member={assignee} size="xs" />
                          {assignee?.name}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      <DeadlineBadge task={task} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Activity */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent Activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('activity')}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Full Log
            </button>
          </div>

          {recentActivities.length === 0 ? (
            <EmptyState
              icon={<Clock className="h-5 w-5" />}
              title="No activity recorded yet"
              description="Task creations, status updates, and edits will appear here automatically."
            />
          ) : (
            <ul className="space-y-3">
              {recentActivities.map((entry) => {
                const actor = entry.actorId ? memberMap.get(entry.actorId) : undefined;
                return (
                  <li key={entry.id} className="flex items-start gap-3">
                    <MemberAvatar member={actor} size="xs" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        {entry.description}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                        {formatRelativeTime(entry.timestamp)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  icon,
  accent,
  subtext,
  valueClass,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  accent: string;
  subtext: string;
  valueClass?: string;
}) {
  return (
    <div
      className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-2xs dark:bg-slate-900 ${accent}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
        {icon}
      </div>
      <div className="mt-2">
        <p className={`text-2xl font-bold text-slate-900 dark:text-slate-100 ${valueClass ?? ''}`}>
          {value}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{subtext}</p>
      </div>
    </div>
  );
}
