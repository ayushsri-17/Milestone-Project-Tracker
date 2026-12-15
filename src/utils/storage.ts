import {
  MEMBER_COLORS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type AccessRequest,
  type ActivityEntry,
  type ProjectData,
  type Task,
  type TaskAttachment,
  type TeamMember,
} from '../types';
import { createSampleProjectData, DEFAULT_MEMBERS } from '../data/sampleData';
import { toLocalDateString } from './date';

export const STORAGE_KEY = 'milestone_project_data_v2';
export const SESSION_CODE_KEY = 'milestone_session_member_id';
export const PENDING_REQUEST_KEY = 'milestone_pending_request_id';
export const MAX_SINGLE_FILE_BYTES = 1.5 * 1024 * 1024;

export function getNextAccessCode(members: TeamMember[]): string {
  let maxNum = 0;
  for (const m of members) {
    const parsed = Number.parseInt(m.code, 10);
    if (!Number.isNaN(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }
  const next = Math.max(1, maxNum + 1);
  return String(next).padStart(3, '0');
}

export function pickMemberColor(index: number): string {
  return MEMBER_COLORS[index % MEMBER_COLORS.length];
}

function normalizeMembers(rawMembers: unknown): TeamMember[] {
  if (!Array.isArray(rawMembers) || rawMembers.length === 0) {
    return DEFAULT_MEMBERS.map((m) => ({ ...m }));
  }

  const usedCodes = new Set<string>();
  const normalized: TeamMember[] = [];

  for (let i = 0; i < rawMembers.length; i++) {
    const candidate = rawMembers[i] as Partial<TeamMember> | undefined;
    if (!candidate || typeof candidate !== 'object') continue;

    const fallback = DEFAULT_MEMBERS[i];
    const id =
      typeof candidate.id === 'string' && candidate.id.trim()
        ? candidate.id.trim()
        : `member-${i + 1}`;

    let code =
      typeof candidate.code === 'string' && candidate.code.trim()
        ? candidate.code.trim()
        : fallback?.code ?? String(i + 1).padStart(3, '0');

    while (usedCodes.has(code)) {
      const nextNum = usedCodes.size + 1;
      code = String(nextNum).padStart(3, '0');
    }
    usedCodes.add(code);

    const isAdmin =
      typeof candidate.isAdmin === 'boolean' ? candidate.isAdmin : code === '001' || i === 0;

    normalized.push({
      id,
      code,
      name:
        typeof candidate.name === 'string' && candidate.name.trim()
          ? candidate.name.trim()
          : fallback?.name ?? `Member ${code}`,
      role:
        typeof candidate.role === 'string' && candidate.role.trim()
          ? candidate.role.trim()
          : fallback?.role ?? 'Team Member',
      color:
        typeof candidate.color === 'string' && candidate.color.trim()
          ? candidate.color
          : fallback?.color ?? pickMemberColor(i),
      isAdmin,
    });
  }

  if (normalized.length === 0) {
    return DEFAULT_MEMBERS.map((m) => ({ ...m }));
  }

  // Ensure at least 001 Admin exists
  if (!normalized.some((m) => m.isAdmin)) {
    normalized[0] = { ...normalized[0], isAdmin: true };
  }

  return normalized;
}

function normalizeAttachments(raw: unknown): TaskAttachment[] {
  if (!Array.isArray(raw)) return [];
  const result: TaskAttachment[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const a = item as Partial<TaskAttachment>;
    if (typeof a.name !== 'string' || typeof a.url !== 'string') continue;
    const kind = a.kind === 'link' ? 'link' : 'file';
    const category =
      a.category === 'doc' || a.category === 'file' || a.category === 'media' || a.category === 'link'
        ? a.category
        : kind === 'link'
          ? 'link'
          : 'file';

    result.push({
      id: typeof a.id === 'string' && a.id ? a.id : `att-${Math.random().toString(36).slice(2, 9)}`,
      kind,
      category,
      name: a.name,
      url: a.url,
      mimeType: typeof a.mimeType === 'string' ? a.mimeType : undefined,
      size: typeof a.size === 'number' ? a.size : undefined,
      addedAt: typeof a.addedAt === 'string' ? a.addedAt : new Date().toISOString(),
      addedBy: typeof a.addedBy === 'string' ? a.addedBy : undefined,
    });
  }
  return result;
}

function normalizeTasks(rawTasks: unknown, validMemberIds: Set<string>, fallbackMemberId: string): Task[] {
  if (!Array.isArray(rawTasks)) return [];
  const result: Task[] = [];
  for (const item of rawTasks) {
    if (!item || typeof item !== 'object') continue;
    const t = item as Partial<Task>;
    if (typeof t.title !== 'string' || !t.title.trim()) continue;

    const status = TASK_STATUSES.includes(t.status as Task['status'])
      ? (t.status as Task['status'])
      : 'To Do';
    const priority = TASK_PRIORITIES.includes(t.priority as Task['priority'])
      ? (t.priority as Task['priority'])
      : 'Medium';
    const assigneeId =
      typeof t.assigneeId === 'string' && validMemberIds.has(t.assigneeId)
        ? t.assigneeId
        : fallbackMemberId;

    const createdAt =
      typeof t.createdAt === 'string' && !Number.isNaN(Date.parse(t.createdAt))
        ? t.createdAt
        : new Date().toISOString();

    const startDate =
      typeof t.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.startDate)
        ? t.startDate
        : toLocalDateString(new Date(createdAt));

    const deadline =
      typeof t.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.deadline)
        ? t.deadline
        : startDate;

    result.push({
      id: typeof t.id === 'string' && t.id ? t.id : `task-${Math.random().toString(36).slice(2, 9)}`,
      title: t.title.trim(),
      description: typeof t.description === 'string' ? t.description : '',
      note: typeof t.note === 'string' ? t.note : '',
      attachments: normalizeAttachments(t.attachments),
      assigneeId,
      priority,
      status,
      createdAt,
      startDate,
      deadline,
      completedAt: typeof t.completedAt === 'string' ? t.completedAt : undefined,
    });
  }
  return result;
}

function normalizeActivities(raw: unknown): ActivityEntry[] {
  if (!Array.isArray(raw)) return [];
  const validActions = new Set([
    'created',
    'updated',
    'assigned',
    'status_changed',
    'completed',
    'deleted',
    'attachment_added',
    'note_updated',
    'member_renamed',
    'member_added',
    'member_removed',
    'access_approved',
    'access_rejected',
  ]);
  const result: ActivityEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const e = item as Partial<ActivityEntry>;
    if (typeof e.description !== 'string' || !e.description.trim()) continue;
    result.push({
      id: typeof e.id === 'string' && e.id ? e.id : `act-${Math.random().toString(36).slice(2, 9)}`,
      action: validActions.has(String(e.action))
        ? (e.action as ActivityEntry['action'])
        : 'updated',
      taskId: typeof e.taskId === 'string' ? e.taskId : undefined,
      taskTitle: typeof e.taskTitle === 'string' ? e.taskTitle : undefined,
      description: e.description,
      actorId: typeof e.actorId === 'string' ? e.actorId : undefined,
      timestamp:
        typeof e.timestamp === 'string' && !Number.isNaN(Date.parse(e.timestamp))
          ? e.timestamp
          : new Date().toISOString(),
    });
  }
  return result;
}

function normalizeAccessRequests(raw: unknown): AccessRequest[] {
  if (!Array.isArray(raw)) return [];
  const result: AccessRequest[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Partial<AccessRequest>;
    if (typeof r.name !== 'string' || !r.name.trim()) continue;
    const status =
      r.status === 'approved' || r.status === 'rejected' ? r.status : 'pending';
    result.push({
      id: typeof r.id === 'string' && r.id ? r.id : `req-${Math.random().toString(36).slice(2, 9)}`,
      name: r.name.trim(),
      role: typeof r.role === 'string' && r.role.trim() ? r.role.trim() : 'Team Member',
      status,
      assignedCode: typeof r.assignedCode === 'string' ? r.assignedCode : undefined,
      requestedAt: typeof r.requestedAt === 'string' ? r.requestedAt : new Date().toISOString(),
      resolvedAt: typeof r.resolvedAt === 'string' ? r.resolvedAt : undefined,
    });
  }
  return result;
}

export function migrateLegacyPlaceholderMembers(members: TeamMember[]): {
  members: TeamMember[];
  changed: boolean;
} {
  let changed = false;
  const next = members.map((m) => {
    if (m.id === 'member-1' && m.name === 'Admin' && m.role === 'Workspace Admin') {
      changed = true;
      return { ...m, name: 'Ayush', role: 'Product' };
    }
    if (m.id === 'member-2' && m.name === 'Maya Chen') {
      changed = true;
      return { ...m, name: 'Keshav Sharda', role: 'GTM & Marketing' };
    }
    if (m.id === 'member-3' && m.name === 'Sam Patel') {
      changed = true;
      return { ...m, name: 'Vyom Srivastava', role: 'GTM & Marketing' };
    }
    if (m.id === 'member-4' && m.name === 'Jordan Kim') {
      changed = true;
      return { ...m, name: 'Sanjay', role: 'GTM & Marketing' };
    }
    return m;
  });
  return { members: next, changed };
}

export function normalizeProjectData(raw: unknown): ProjectData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<ProjectData>;
  const { members } = migrateLegacyPlaceholderMembers(normalizeMembers(obj.members));
  const memberIds = new Set(members.map((m) => m.id));
  const fallbackMemberId = members[0].id;

  return {
    version: 2,
    projectName:
      typeof obj.projectName === 'string' && obj.projectName.trim()
        ? obj.projectName.trim()
        : 'Milestone Workspace',
    members,
    tasks: normalizeTasks(obj.tasks, memberIds, fallbackMemberId),
    activities: normalizeActivities(obj.activities),
    accessRequests: normalizeAccessRequests(obj.accessRequests),
    activeMemberId:
      typeof obj.activeMemberId === 'string' && memberIds.has(obj.activeMemberId)
        ? obj.activeMemberId
        : fallbackMemberId,
    theme: obj.theme === 'dark' ? 'dark' : 'light',
  };
}

export function loadProjectData(): { data: ProjectData; recoveredFromCorrupt: boolean } {
  try {
    const rawStr = localStorage.getItem(STORAGE_KEY);
    if (!rawStr) {
      const sample = createSampleProjectData();
      saveProjectData(sample);
      return { data: sample, recoveredFromCorrupt: false };
    }
    const parsed = JSON.parse(rawStr);
    const normalized = normalizeProjectData(parsed);
    if (!normalized) {
      const sample = createSampleProjectData();
      return { data: sample, recoveredFromCorrupt: true };
    }
    return { data: normalized, recoveredFromCorrupt: false };
  } catch {
    const sample = createSampleProjectData();
    return { data: sample, recoveredFromCorrupt: true };
  }
}

export function saveProjectData(data: ProjectData): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error && err.name === 'QuotaExceededError'
        ? 'Browser LocalStorage limit reached. Remove large file attachments or export a JSON backup.'
        : 'Failed to save changes to LocalStorage.';
    return { ok: false, error: message };
  }
}

export function validateAndParseImport(jsonText: string): { data?: ProjectData; error?: string } {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as ProjectData).tasks)) {
      return {
        error: 'Invalid project backup file. Expected JSON containing "tasks" and "members".',
      };
    }
    const normalized = normalizeProjectData(parsed);
    if (!normalized) {
      return { error: 'Could not parse project data structure.' };
    }
    return { data: normalized };
  } catch {
    return { error: 'Invalid JSON syntax. Please select a valid exported .json file.' };
  }
}

export function getStorageUsageBytes(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? '';
    return new Blob([raw]).size;
  } catch {
    return 0;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getSavedSessionMemberId(): string | null {
  try {
    return localStorage.getItem(SESSION_CODE_KEY);
  } catch {
    return null;
  }
}

export function setSavedSessionMemberId(memberId: string | null): void {
  try {
    if (memberId) {
      localStorage.setItem(SESSION_CODE_KEY, memberId);
    } else {
      localStorage.removeItem(SESSION_CODE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function getSavedPendingRequestId(): string | null {
  try {
    return localStorage.getItem(PENDING_REQUEST_KEY);
  } catch {
    return null;
  }
}

export function setSavedPendingRequestId(requestId: string | null): void {
  try {
    if (requestId) {
      localStorage.setItem(PENDING_REQUEST_KEY, requestId);
    } else {
      localStorage.removeItem(PENDING_REQUEST_KEY);
    }
  } catch {
    // ignore
  }
}
