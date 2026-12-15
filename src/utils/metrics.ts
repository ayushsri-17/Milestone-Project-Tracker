import type { Task, TaskPriority, TaskStatus, TeamMember } from '../types';
import { isTaskOverdue, toLocalDateString } from './date';

export interface DashboardMetrics {
  total: number;
  completed: number;
  inProgress: number;
  todo: number;
  underReview: number;
  blocked: number;
  pending: number;
  overdue: number;
  completionPercentage: number;
  byStatus: Record<TaskStatus, number>;
  byPriority: Record<TaskPriority, number>;
}

export interface MemberMetrics {
  member: TeamMember;
  assigned: number;
  completed: number;
  inProgress: number;
  pending: number;
  overdue: number;
  progressPercentage: number;
}

export function calculateDashboardMetrics(tasks: Task[]): DashboardMetrics {
  const todayStr = toLocalDateString();
  const byStatus: Record<TaskStatus, number> = {
    'To Do': 0,
    'In Progress': 0,
    'Under Review': 0,
    Completed: 0,
    Blocked: 0,
  };
  const byPriority: Record<TaskPriority, number> = {
    Low: 0,
    Medium: 0,
    High: 0,
    Critical: 0,
  };

  let overdue = 0;

  for (const task of tasks) {
    byStatus[task.status] = (byStatus[task.status] || 0) + 1;
    byPriority[task.priority] = (byPriority[task.priority] || 0) + 1;
    if (isTaskOverdue(task, todayStr)) {
      overdue += 1;
    }
  }

  const total = tasks.length;
  const completed = byStatus.Completed;
  const inProgress = byStatus['In Progress'];
  const todo = byStatus['To Do'];
  const underReview = byStatus['Under Review'];
  const blocked = byStatus.Blocked;
  const pending = total - completed;
  const completionPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    total,
    completed,
    inProgress,
    todo,
    underReview,
    blocked,
    pending,
    overdue,
    completionPercentage,
    byStatus,
    byPriority,
  };
}

export function calculateMemberMetrics(member: TeamMember, tasks: Task[]): MemberMetrics {
  const todayStr = toLocalDateString();
  const memberTasks = tasks.filter((t) => t.assigneeId === member.id);
  const assigned = memberTasks.length;
  const completed = memberTasks.filter((t) => t.status === 'Completed').length;
  const inProgress = memberTasks.filter((t) => t.status === 'In Progress').length;
  const pending = assigned - completed;
  const overdue = memberTasks.filter((t) => isTaskOverdue(t, todayStr)).length;
  const progressPercentage = assigned > 0 ? Math.round((completed / assigned) * 100) : 0;

  return {
    member,
    assigned,
    completed,
    inProgress,
    pending,
    overdue,
    progressPercentage,
  };
}

export function getDeadlineTasks(tasks: Task[], limit?: number): Task[] {
  const active = tasks
    .filter((t) => t.status !== 'Completed' && Boolean(t.deadline))
    .slice()
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  return typeof limit === 'number' ? active.slice(0, limit) : active;
}
