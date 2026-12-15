export type TaskStatus =
  | 'To Do'
  | 'In Progress'
  | 'Under Review'
  | 'Completed'
  | 'Blocked';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type NavView =
  | 'dashboard'
  | 'my-tasks'
  | 'all-tasks'
  | 'kanban'
  | 'calendar'
  | 'team'
  | 'activity';

export type AttachmentCategory = 'doc' | 'file' | 'media' | 'link';

export interface TaskAttachment {
  id: string;
  kind: 'file' | 'link';
  category: AttachmentCategory;
  name: string;
  url: string;
  mimeType?: string;
  size?: number;
  addedAt: string;
  addedBy?: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  note: string;
  attachments: TaskAttachment[];
  assigneeId: string;
  priority: TaskPriority;
  status: TaskStatus;
  createdAt: string;
  startDate: string;
  deadline: string;
  completedAt?: string;
}

export interface TeamMember {
  id: string;
  code: string;
  name: string;
  role: string;
  color: string;
  isAdmin: boolean;
}

export type AccessRequestStatus = 'pending' | 'approved' | 'rejected';

export interface AccessRequest {
  id: string;
  name: string;
  role: string;
  status: AccessRequestStatus;
  assignedCode?: string;
  requestedAt: string;
  resolvedAt?: string;
}

export type ActivityAction =
  | 'created'
  | 'updated'
  | 'assigned'
  | 'status_changed'
  | 'completed'
  | 'deleted'
  | 'attachment_added'
  | 'note_updated'
  | 'member_renamed'
  | 'member_added'
  | 'member_removed'
  | 'access_approved'
  | 'access_rejected';

export interface ActivityEntry {
  id: string;
  action: ActivityAction;
  taskId?: string;
  taskTitle?: string;
  description: string;
  actorId?: string;
  timestamp: string;
}

export type ThemeMode = 'light' | 'dark';

export interface ProjectData {
  version: number;
  projectName: string;
  members: TeamMember[];
  tasks: Task[];
  activities: ActivityEntry[];
  accessRequests: AccessRequest[];
  activeMemberId: string;
  theme: ThemeMode;
}

export const TASK_STATUSES: TaskStatus[] = [
  'To Do',
  'In Progress',
  'Under Review',
  'Completed',
  'Blocked',
];

export const TASK_PRIORITIES: TaskPriority[] = [
  'Low',
  'Medium',
  'High',
  'Critical',
];

export const MEMBER_COLORS = [
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#14b8a6',
  '#f97316',
];
