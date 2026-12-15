import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AccessRequest,
  ActivityEntry,
  ProjectData,
  Task,
  TaskAttachment,
  TaskPriority,
  TaskStatus,
  TeamMember,
} from '../types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseKey &&
    supabaseUrl.startsWith('http') &&
    !supabaseUrl.includes('your-project')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseKey!)
  : null;

interface DbMemberRow {
  id: string;
  code: string;
  name: string;
  role: string;
  color: string;
  is_admin: boolean;
}

interface DbTaskRow {
  id: string;
  title: string;
  description: string;
  note: string;
  attachments: TaskAttachment[] | null;
  assignee_id: string;
  priority: TaskPriority;
  status: TaskStatus;
  created_at: string;
  start_date: string;
  deadline: string;
  completed_at: string | null;
}

interface DbAccessRequestRow {
  id: string;
  name: string;
  role: string;
  status: 'pending' | 'approved' | 'rejected';
  assigned_code: string | null;
  requested_at: string;
  resolved_at: string | null;
}

interface DbActivityRow {
  id: string;
  action: ActivityEntry['action'];
  task_id: string | null;
  task_title: string | null;
  description: string;
  actor_id: string | null;
  timestamp: string;
}

export function rowToMember(r: DbMemberRow): TeamMember {
  return {
    id: r.id,
    code: r.code,
    name: r.name,
    role: r.role,
    color: r.color,
    isAdmin: Boolean(r.is_admin),
  };
}

export function memberToRow(m: TeamMember): DbMemberRow {
  return {
    id: m.id,
    code: m.code,
    name: m.name,
    role: m.role,
    color: m.color,
    is_admin: m.isAdmin,
  };
}

export function rowToTask(r: DbTaskRow): Task {
  return {
    id: r.id,
    title: r.title,
    description: r.description ?? '',
    note: r.note ?? '',
    attachments: Array.isArray(r.attachments) ? r.attachments : [],
    assigneeId: r.assignee_id,
    priority: r.priority,
    status: r.status,
    createdAt: r.created_at,
    startDate: r.start_date,
    deadline: r.deadline,
    completedAt: r.completed_at ?? undefined,
  };
}

export function taskToRow(t: Task): DbTaskRow {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    note: t.note,
    attachments: t.attachments,
    assignee_id: t.assigneeId,
    priority: t.priority,
    status: t.status,
    created_at: t.createdAt,
    start_date: t.startDate,
    deadline: t.deadline,
    completed_at: t.completedAt ?? null,
  };
}

export function rowToAccessRequest(r: DbAccessRequestRow): AccessRequest {
  return {
    id: r.id,
    name: r.name,
    role: r.role ?? 'Team Member',
    status: r.status,
    assignedCode: r.assigned_code ?? undefined,
    requestedAt: r.requested_at,
    resolvedAt: r.resolved_at ?? undefined,
  };
}

export function accessRequestToRow(req: AccessRequest): DbAccessRequestRow {
  return {
    id: req.id,
    name: req.name,
    role: req.role,
    status: req.status,
    assigned_code: req.assignedCode ?? null,
    requested_at: req.requestedAt,
    resolved_at: req.resolvedAt ?? null,
  };
}

export function rowToActivity(r: DbActivityRow): ActivityEntry {
  return {
    id: r.id,
    action: r.action,
    taskId: r.task_id ?? undefined,
    taskTitle: r.task_title ?? undefined,
    description: r.description,
    actorId: r.actor_id ?? undefined,
    timestamp: r.timestamp,
  };
}

export function activityToRow(a: ActivityEntry): DbActivityRow {
  return {
    id: a.id,
    action: a.action,
    task_id: a.taskId ?? null,
    task_title: a.taskTitle ?? null,
    description: a.description,
    actor_id: a.actorId ?? null,
    timestamp: a.timestamp,
  };
}

export async function fetchCloudSnapshot(): Promise<{
  projectName: string;
  members: TeamMember[];
  tasks: Task[];
  accessRequests: AccessRequest[];
  activities: ActivityEntry[];
}> {
  if (!supabase) throw new Error('Supabase is not configured');

  const [settingsRes, membersRes, tasksRes, reqRes, actRes] = await Promise.all([
    supabase.from('milestone_settings').select('*').eq('id', 'default').maybeSingle(),
    supabase.from('milestone_members').select('*').order('code', { ascending: true }),
    supabase.from('milestone_tasks').select('*').order('created_at', { ascending: false }),
    supabase
      .from('milestone_access_requests')
      .select('*')
      .order('requested_at', { ascending: false }),
    supabase
      .from('milestone_activities')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(200),
  ]);

  if (settingsRes.error) throw settingsRes.error;
  if (membersRes.error) throw membersRes.error;
  if (tasksRes.error) throw tasksRes.error;
  if (reqRes.error) throw reqRes.error;
  if (actRes.error) throw actRes.error;

  return {
    projectName: settingsRes.data?.project_name || 'Milestone Workspace',
    members: ((membersRes.data ?? []) as DbMemberRow[]).map(rowToMember),
    tasks: ((tasksRes.data ?? []) as DbTaskRow[]).map(rowToTask),
    accessRequests: ((reqRes.data ?? []) as DbAccessRequestRow[]).map(rowToAccessRequest),
    activities: ((actRes.data ?? []) as DbActivityRow[]).map(rowToActivity),
  };
}

export async function ensureDbOk<T extends { error: { message: string } | null }>(
  promise: PromiseLike<T>
): Promise<T> {
  const res = await promise;
  if (res.error) {
    throw new Error(res.error.message);
  }
  return res;
}

export async function pushFullSnapshotToCloud(data: ProjectData): Promise<void> {
  if (!supabase) return;

  // Replace cloud tables cleanly from a full dataset (used on seed, import, or reset)
  await ensureDbOk(
    supabase.from('milestone_settings').upsert({
      id: 'default',
      project_name: data.projectName,
      updated_at: new Date().toISOString(),
    })
  );

  await ensureDbOk(supabase.from('milestone_tasks').delete().neq('id', ''));
  await ensureDbOk(supabase.from('milestone_access_requests').delete().neq('id', ''));
  await ensureDbOk(supabase.from('milestone_activities').delete().neq('id', ''));
  await ensureDbOk(supabase.from('milestone_members').delete().neq('id', ''));

  if (data.members.length > 0) {
    await ensureDbOk(supabase.from('milestone_members').insert(data.members.map(memberToRow)));
  }
  if (data.tasks.length > 0) {
    await ensureDbOk(supabase.from('milestone_tasks').insert(data.tasks.map(taskToRow)));
  }
  if (data.accessRequests.length > 0) {
    await ensureDbOk(
      supabase
        .from('milestone_access_requests')
        .insert(data.accessRequests.map(accessRequestToRow))
    );
  }
  if (data.activities.length > 0) {
    await ensureDbOk(
      supabase.from('milestone_activities').insert(data.activities.map(activityToRow))
    );
  }
}
