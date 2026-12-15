import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { AccessModal } from './components/AccessModal';
import { ActivityLogView } from './components/ActivityLogView';
import { CalendarView } from './components/CalendarView';
import { DashboardView } from './components/DashboardView';
import { DataManagementModal } from './components/DataManagementModal';
import { KanbanView } from './components/KanbanView';
import { Layout } from './components/Layout';
import { TaskListView } from './components/TaskListView';
import { TaskModal, type TaskFormPayload } from './components/TaskModal';
import { TeamView } from './components/TeamView';
import {
  createEmptyProjectData,
  createSampleProjectData,
  DEFAULT_MEMBERS,
} from './data/sampleData';
import {
  accessRequestToRow,
  activityToRow,
  ensureDbOk,
  fetchCloudSnapshot,
  isSupabaseConfigured,
  memberToRow,
  pushFullSnapshotToCloud,
  rowToAccessRequest,
  rowToActivity,
  rowToMember,
  rowToTask,
  supabase,
  taskToRow,
} from './lib/supabase';
import type {
  AccessRequest,
  ActivityAction,
  ActivityEntry,
  NavView,
  ProjectData,
  Task,
  TaskStatus,
  TeamMember,
} from './types';
import { isTaskOverdue } from './utils/date';
import {
  getNextAccessCode,
  getSavedPendingRequestId,
  getSavedSessionMemberId,
  loadProjectData,
  migrateLegacyPlaceholderMembers,
  pickMemberColor,
  saveProjectData,
  setSavedPendingRequestId,
  setSavedSessionMemberId,
} from './utils/storage';

function makeActivity(
  action: ActivityAction,
  description: string,
  actorId?: string,
  taskId?: string,
  taskTitle?: string
): ActivityEntry {
  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    action,
    description,
    actorId,
    taskId,
    taskTitle,
    timestamp: new Date().toISOString(),
  };
}

export function App() {
  const [initialLoad] = useState(() => loadProjectData());
  const [data, setData] = useState<ProjectData>(initialLoad.data);
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [allTasksInitialStatus, setAllTasksInitialStatus] = useState<TaskStatus | 'ALL'>('ALL');

  // Session & Access Modal state
  const [sessionMemberId, setSessionMemberId] = useState<string | null>(() =>
    getSavedSessionMemberId()
  );
  const [accessModalOpen, setAccessModalOpen] = useState<boolean>(
    () => !getSavedSessionMemberId()
  );
  const [trackedRequestId, setTrackedRequestId] = useState<string | null>(() =>
    getSavedPendingRequestId()
  );
  const [myTasksTargetId, setMyTasksTargetId] = useState<string | null>(null);

  // Cloud sync status
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>(
    isSupabaseConfigured ? 'syncing' : 'idle'
  );

  // Task Modal state
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [modalDefaultStatus, setModalDefaultStatus] = useState<TaskStatus>('To Do');
  const [modalDefaultDeadline, setModalDefaultDeadline] = useState<string | undefined>(undefined);
  const [modalDefaultAssignee, setModalDefaultAssignee] = useState<string | undefined>(undefined);

  // Data Modal & Warning Banner
  const [dataModalOpen, setDataModalOpen] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string | null>(
    initialLoad.recoveredFromCorrupt
      ? 'Stored project data was corrupted and automatically restored to a clean state.'
      : null
  );

  // Sync Tailwind dark class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', data.theme === 'dark');
  }, [data.theme]);

  // Persist to LocalStorage automatically
  useEffect(() => {
    const result = saveProjectData(data);
    if (!result.ok && result.error) {
      const msg = result.error;
      const id = window.setTimeout(() => setStorageWarning(msg), 0);
      return () => window.clearTimeout(id);
    }
  }, [data]);

  // Helper to run cloud writes cleanly without blocking UI
  const extractErrorMessage = (err: unknown, fallback: string): string => {
    if (err instanceof Error) return err.message;
    if (err && typeof err === 'object' && 'message' in err) {
      return String((err as { message: unknown }).message);
    }
    return fallback;
  };

  const runCloudOp = useCallback(async (op: () => Promise<void>) => {
    if (!isSupabaseConfigured || !supabase) return;
    setCloudSyncStatus('syncing');
    try {
      await op();
      setCloudSyncStatus('synced');
    } catch (err) {
      setCloudSyncStatus('error');
      const msg = extractErrorMessage(err, 'Cloud sync failed.');
      console.error('[Milestone Supabase Error]', err);
      setStorageWarning(`Supabase sync warning: ${msg}`);
    }
  }, []);

  // Initial Supabase load + Real-Time Subscriptions
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;
    let active = true;

    const initCloud = async () => {
      setCloudSyncStatus('syncing');
      try {
        const snapshot = await fetchCloudSnapshot();
        if (!active) return;

        const alreadySeeded = localStorage.getItem('milestone_cloud_seeded') === '1';

        if (snapshot.members.length === 0) {
          const seed = createSampleProjectData(data.theme);
          await pushFullSnapshotToCloud(seed);
          localStorage.setItem('milestone_cloud_seeded', '1');
          if (!active) return;
          setData(seed);
        } else {
          const { members: migratedMembers, changed: membersMigrated } =
            migrateLegacyPlaceholderMembers(snapshot.members);

          if (membersMigrated) {
            await ensureDbOk(
              client.from('milestone_members').upsert(migratedMembers.map(memberToRow))
            );
          }

          if (snapshot.tasks.length === 0 && snapshot.activities.length === 0 && !alreadySeeded) {
            const seed = createSampleProjectData(data.theme);
            await ensureDbOk(client.from('milestone_tasks').insert(seed.tasks.map(taskToRow)));
            await ensureDbOk(
              client.from('milestone_activities').insert(seed.activities.map(activityToRow))
            );
            localStorage.setItem('milestone_cloud_seeded', '1');
            if (!active) return;
            setData((prev) => ({
              ...prev,
              projectName: snapshot.projectName,
              members: migratedMembers,
              tasks: seed.tasks,
              accessRequests: snapshot.accessRequests,
              activities: seed.activities,
            }));
          } else {
            localStorage.setItem('milestone_cloud_seeded', '1');
            if (!active) return;
            setData((prev) => ({
              ...prev,
              projectName: snapshot.projectName,
              members: migratedMembers,
              tasks: snapshot.tasks,
              accessRequests: snapshot.accessRequests,
              activities: snapshot.activities,
            }));
          }
        }
        setCloudSyncStatus('synced');
      } catch (err) {
        if (!active) return;
        setCloudSyncStatus('error');
        const msg = extractErrorMessage(err, 'Could not connect to Supabase.');
        console.error('[Milestone Supabase Init Error]', err);
        setStorageWarning(`Supabase connection issue (using local data): ${msg}`);
      }
    };

    void initCloud();

    const channel = client
      .channel('milestone-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'milestone_settings' },
        (payload) => {
          const row = payload.new as { project_name?: string } | undefined;
          if (row?.project_name) {
            setData((prev) => ({ ...prev, projectName: row.project_name! }));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'milestone_members' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string }).id;
            if (oldId) {
              setData((prev) => ({
                ...prev,
                members: prev.members.filter((m) => m.id !== oldId),
              }));
            }
          } else {
            const member = rowToMember(payload.new as never);
            setData((prev) => {
              const exists = prev.members.some((m) => m.id === member.id);
              const nextMembers = exists
                ? prev.members.map((m) => (m.id === member.id ? member : m))
                : [...prev.members, member];
              return {
                ...prev,
                members: nextMembers.sort((a, b) => a.code.localeCompare(b.code)),
              };
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'milestone_tasks' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string }).id;
            if (oldId) {
              setData((prev) => ({
                ...prev,
                tasks: prev.tasks.filter((t) => t.id !== oldId),
              }));
            }
          } else {
            const task = rowToTask(payload.new as never);
            setData((prev) => {
              const exists = prev.tasks.some((t) => t.id === task.id);
              return {
                ...prev,
                tasks: exists
                  ? prev.tasks.map((t) => (t.id === task.id ? task : t))
                  : [task, ...prev.tasks],
              };
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'milestone_access_requests' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string }).id;
            if (oldId) {
              setData((prev) => ({
                ...prev,
                accessRequests: prev.accessRequests.filter((r) => r.id !== oldId),
              }));
            }
          } else {
            const req = rowToAccessRequest(payload.new as never);
            setData((prev) => {
              const exists = prev.accessRequests.some((r) => r.id === req.id);
              return {
                ...prev,
                accessRequests: exists
                  ? prev.accessRequests.map((r) => (r.id === req.id ? req : r))
                  : [req, ...prev.accessRequests],
              };
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'milestone_activities' },
        (payload) => {
          const entry = rowToActivity(payload.new as never);
          setData((prev) => {
            if (prev.activities.some((a) => a.id === entry.id)) return prev;
            return {
              ...prev,
              activities: [entry, ...prev.activities].slice(0, 200),
            };
          });
        }
      )
      .subscribe();

    return () => {
      active = false;
      void client.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const memberMap = useMemo(
    () => new Map(data.members.map((m) => [m.id, m])),
    [data.members]
  );

  // Resolve current signed-in member safely
  const currentUser: TeamMember = useMemo(() => {
    if (sessionMemberId && memberMap.has(sessionMemberId)) {
      return memberMap.get(sessionMemberId)!;
    }
    return data.members[0] ?? DEFAULT_MEMBERS[0];
  }, [sessionMemberId, memberMap, data.members]);

  const effectiveMyTasksId =
    currentUser.isAdmin && myTasksTargetId && memberMap.has(myTasksTargetId)
      ? myTasksTargetId
      : currentUser.id;

  const trackedRequest = useMemo(
    () =>
      trackedRequestId
        ? data.accessRequests.find((r) => r.id === trackedRequestId) ?? null
        : null,
    [trackedRequestId, data.accessRequests]
  );

  const sidebarCounts = useMemo(() => {
    const myPending = data.tasks.filter(
      (t) => t.assigneeId === currentUser.id && t.status !== 'Completed'
    ).length;
    const overdueTasks = data.tasks.filter((t) => isTaskOverdue(t)).length;
    const pendingRequests = data.accessRequests.filter((r) => r.status === 'pending').length;
    return {
      myPending,
      totalTasks: data.tasks.length,
      overdueTasks,
      pendingRequests,
    };
  }, [data.tasks, data.accessRequests, currentUser.id]);

  // Access & Join Request Handlers
  const handleLoginSuccess = (member: TeamMember) => {
    setSessionMemberId(member.id);
    setSavedSessionMemberId(member.id);
    setMyTasksTargetId(member.id);
    setData((prev) => ({ ...prev, activeMemberId: member.id }));
    setAccessModalOpen(false);
  };

  const handleSubmitJoinRequest = (name: string, role: string) => {
    const newReq: AccessRequest = {
      id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      role,
      status: 'pending',
      requestedAt: new Date().toISOString(),
    };
    setTrackedRequestId(newReq.id);
    setSavedPendingRequestId(newReq.id);

    setData((prev) => ({
      ...prev,
      accessRequests: [newReq, ...prev.accessRequests],
    }));

    void runCloudOp(async () => {
      await ensureDbOk(
        supabase!.from('milestone_access_requests').insert(accessRequestToRow(newReq))
      );
    });
  };

  const handleClearTrackedRequest = () => {
    setTrackedRequestId(null);
    setSavedPendingRequestId(null);
  };

  // Member Management (Admin 001)
  const handleAddMember = (name: string, role: string, customCode?: string): string | null => {
    const code = customCode ? customCode.trim() : getNextAccessCode(data.members);
    if (data.members.some((m) => m.code.toLowerCase() === code.toLowerCase())) {
      return `Access code "${code}" is already in use. Choose another code.`;
    }

    const newMember: TeamMember = {
      id: `member-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code,
      name,
      role,
      color: pickMemberColor(data.members.length),
      isAdmin: false,
    };

    const log = makeActivity(
      'member_added',
      `${currentUser.name} added ${newMember.name} (${newMember.role}) with code ${newMember.code}`,
      currentUser.id
    );

    setData((prev) => ({
      ...prev,
      members: [...prev.members, newMember],
      activities: [log, ...prev.activities].slice(0, 200),
    }));

    void runCloudOp(async () => {
      await ensureDbOk(supabase!.from('milestone_members').insert(memberToRow(newMember)));
      await ensureDbOk(supabase!.from('milestone_activities').insert(activityToRow(log)));
    });

    return null;
  };

  const handleApproveRequest = (requestId: string) => {
    const req = data.accessRequests.find((r) => r.id === requestId);
    if (!req || req.status !== 'pending') return;

    const assignedCode = getNextAccessCode(data.members);
    const now = new Date().toISOString();

    const newMember: TeamMember = {
      id: `member-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: assignedCode,
      name: req.name,
      role: req.role || 'Team Member',
      color: pickMemberColor(data.members.length),
      isAdmin: false,
    };

    const updatedReq: AccessRequest = {
      ...req,
      status: 'approved',
      assignedCode,
      resolvedAt: now,
    };

    const log = makeActivity(
      'access_approved',
      `${currentUser.name} approved ${req.name}'s access request (assigned code ${assignedCode})`,
      currentUser.id
    );

    setData((prev) => ({
      ...prev,
      members: [...prev.members, newMember],
      accessRequests: prev.accessRequests.map((r) => (r.id === requestId ? updatedReq : r)),
      activities: [log, ...prev.activities].slice(0, 200),
    }));

    void runCloudOp(async () => {
      await ensureDbOk(supabase!.from('milestone_members').insert(memberToRow(newMember)));
      await ensureDbOk(
        supabase!
          .from('milestone_access_requests')
          .update({ status: 'approved', assigned_code: assignedCode, resolved_at: now })
          .eq('id', requestId)
      );
      await ensureDbOk(supabase!.from('milestone_activities').insert(activityToRow(log)));
    });
  };

  const handleRejectRequest = (requestId: string) => {
    const req = data.accessRequests.find((r) => r.id === requestId);
    if (!req || req.status !== 'pending') return;
    const now = new Date().toISOString();

    const log = makeActivity(
      'access_rejected',
      `${currentUser.name} declined ${req.name}'s access request`,
      currentUser.id
    );

    setData((prev) => ({
      ...prev,
      accessRequests: prev.accessRequests.map((r) =>
        r.id === requestId ? { ...r, status: 'rejected', resolved_at: now, resolvedAt: now } : r
      ),
      activities: [log, ...prev.activities].slice(0, 200),
    }));

    void runCloudOp(async () => {
      await ensureDbOk(
        supabase!
          .from('milestone_access_requests')
          .update({ status: 'rejected', resolved_at: now })
          .eq('id', requestId)
      );
      await ensureDbOk(supabase!.from('milestone_activities').insert(activityToRow(log)));
    });
  };

  const handleRemoveMember = (memberId: string) => {
    const target = data.members.find((m) => m.id === memberId);
    if (!target || target.isAdmin) return;

    const adminMember = data.members.find((m) => m.isAdmin) ?? data.members[0];
    const log = makeActivity(
      'member_removed',
      `${currentUser.name} removed ${target.name} (tasks reassigned to ${adminMember.name})`,
      currentUser.id
    );

    const affectedTasks = data.tasks.filter((t) => t.assigneeId === memberId);

    setData((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== memberId),
      tasks: prev.tasks.map((t) =>
        t.assigneeId === memberId ? { ...t, assigneeId: adminMember.id } : t
      ),
      activities: [log, ...prev.activities].slice(0, 200),
    }));

    void runCloudOp(async () => {
      if (affectedTasks.length > 0) {
        await ensureDbOk(
          supabase!
            .from('milestone_tasks')
            .update({ assignee_id: adminMember.id })
            .eq('assignee_id', memberId)
        );
      }
      await ensureDbOk(supabase!.from('milestone_members').delete().eq('id', memberId));
      await ensureDbOk(supabase!.from('milestone_activities').insert(activityToRow(log)));
    });
  };

  const handleRenameMember = (memberId: string, name: string, role: string) => {
    const existing = data.members.find((m) => m.id === memberId);
    if (!existing || (existing.name === name && existing.role === role)) return;

    const log = makeActivity(
      'member_renamed',
      `Updated team member "${existing.name}" to "${name}" (${role})`,
      currentUser.id
    );

    setData((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === memberId ? { ...m, name, role } : m)),
      activities: [log, ...prev.activities].slice(0, 200),
    }));

    void runCloudOp(async () => {
      await ensureDbOk(
        supabase!.from('milestone_members').update({ name, role }).eq('id', memberId)
      );
      await ensureDbOk(supabase!.from('milestone_activities').insert(activityToRow(log)));
    });
  };

  // Task Modal Helpers
  const openNewTaskModal = (opts?: {
    status?: TaskStatus;
    deadline?: string;
    assigneeId?: string;
  }) => {
    setEditingTask(null);
    setModalDefaultStatus(opts?.status ?? 'To Do');
    setModalDefaultDeadline(opts?.deadline);
    setModalDefaultAssignee(opts?.assigneeId ?? currentUser.id);
    setTaskModalOpen(true);
  };

  const openEditTaskModal = (task: Task) => {
    setEditingTask(task);
    setModalDefaultStatus(task.status);
    setModalDefaultDeadline(undefined);
    setModalDefaultAssignee(undefined);
    setTaskModalOpen(true);
  };

  const handleSaveTask = (payload: TaskFormPayload, existingTaskId?: string) => {
    const now = new Date().toISOString();
    const assigneeName = memberMap.get(payload.assigneeId)?.name ?? 'Teammate';
    const actorName = currentUser.name;

    if (!existingTaskId) {
      const newTask: Task = {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: payload.title,
        description: payload.description,
        note: payload.note,
        attachments: payload.attachments,
        assigneeId: payload.assigneeId,
        priority: payload.priority,
        status: payload.status,
        createdAt: now,
        startDate: payload.startDate,
        deadline: payload.deadline,
        completedAt: payload.status === 'Completed' ? now : undefined,
      };

      const newLogs: ActivityEntry[] = [
        makeActivity(
          'created',
          `${actorName} created "${newTask.title}" assigned to ${assigneeName}`,
          currentUser.id,
          newTask.id,
          newTask.title
        ),
      ];

      if (newTask.attachments.length > 0) {
        newLogs.unshift(
          makeActivity(
            'attachment_added',
            `${actorName} attached ${newTask.attachments.length} item(s) to "${newTask.title}"`,
            currentUser.id,
            newTask.id,
            newTask.title
          )
        );
      }

      setData((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
        activities: [...newLogs, ...prev.activities].slice(0, 200),
      }));

      void runCloudOp(async () => {
        await ensureDbOk(supabase!.from('milestone_tasks').insert(taskToRow(newTask)));
        await ensureDbOk(
          supabase!.from('milestone_activities').insert(newLogs.map(activityToRow))
        );
      });
    } else {
      const existing = data.tasks.find((t) => t.id === existingTaskId);
      if (existing) {
        const newLogs: ActivityEntry[] = [];
        const prevAssignee = memberMap.get(existing.assigneeId)?.name;

        if (existing.status !== payload.status) {
          if (payload.status === 'Completed') {
            newLogs.push(
              makeActivity(
                'completed',
                `${actorName} marked "${payload.title}" as Completed`,
                currentUser.id,
                existing.id,
                payload.title
              )
            );
          } else {
            newLogs.push(
              makeActivity(
                'status_changed',
                `${actorName} changed "${payload.title}" status from ${existing.status} to ${payload.status}`,
                currentUser.id,
                existing.id,
                payload.title
              )
            );
          }
        }

        if (existing.assigneeId !== payload.assigneeId) {
          newLogs.push(
            makeActivity(
              'assigned',
              `${actorName} reassigned "${payload.title}" from ${prevAssignee ?? 'member'} to ${assigneeName}`,
              currentUser.id,
              existing.id,
              payload.title
            )
          );
        }

        if (payload.attachments.length > existing.attachments.length) {
          const addedCount = payload.attachments.length - existing.attachments.length;
          newLogs.push(
            makeActivity(
              'attachment_added',
              `${actorName} added ${addedCount} attachment(s) to "${payload.title}"`,
              currentUser.id,
              existing.id,
              payload.title
            )
          );
        }

        if (payload.note !== existing.note && payload.note.trim()) {
          newLogs.push(
            makeActivity(
              'note_updated',
              `${actorName} updated the note on "${payload.title}"`,
              currentUser.id,
              existing.id,
              payload.title
            )
          );
        }

        if (newLogs.length === 0) {
          newLogs.push(
            makeActivity(
              'updated',
              `${actorName} updated "${payload.title}"`,
              currentUser.id,
              existing.id,
              payload.title
            )
          );
        }

        const updatedTask: Task = {
          ...existing,
          ...payload,
          completedAt:
            payload.status === 'Completed' ? existing.completedAt ?? now : undefined,
        };

        setData((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === existingTaskId ? updatedTask : t)),
          activities: [...newLogs, ...prev.activities].slice(0, 200),
        }));

        void runCloudOp(async () => {
          await ensureDbOk(
            supabase!
              .from('milestone_tasks')
              .update(taskToRow(updatedTask))
              .eq('id', existingTaskId)
          );
          await ensureDbOk(
            supabase!.from('milestone_activities').insert(newLogs.map(activityToRow))
          );
        });
      }
    }

    setTaskModalOpen(false);
    setEditingTask(null);
  };

  const handleQuickStatusChange = (taskId: string, newStatus: TaskStatus) => {
    const target = data.tasks.find((t) => t.id === taskId);
    if (!target || target.status === newStatus) return;

    const now = new Date().toISOString();
    const completedAt = newStatus === 'Completed' ? now : undefined;

    const log =
      newStatus === 'Completed'
        ? makeActivity(
            'completed',
            `${currentUser.name} completed "${target.title}"`,
            currentUser.id,
            target.id,
            target.title
          )
        : makeActivity(
            'status_changed',
            `${currentUser.name} moved "${target.title}" from ${target.status} to ${newStatus}`,
            currentUser.id,
            target.id,
            target.title
          );

    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, status: newStatus, completedAt } : t
      ),
      activities: [log, ...prev.activities].slice(0, 200),
    }));

    void runCloudOp(async () => {
      await ensureDbOk(
        supabase!
          .from('milestone_tasks')
          .update({ status: newStatus, completed_at: completedAt ?? null })
          .eq('id', taskId)
      );
      await ensureDbOk(supabase!.from('milestone_activities').insert(activityToRow(log)));
    });
  };

  const handleQuickAssigneeChange = (taskId: string, newAssigneeId: string) => {
    const target = data.tasks.find((t) => t.id === taskId);
    if (!target || target.assigneeId === newAssigneeId) return;

    const nextAssigneeName = memberMap.get(newAssigneeId)?.name ?? 'Teammate';
    const log = makeActivity(
      'assigned',
      `${currentUser.name} assigned "${target.title}" to ${nextAssigneeName}`,
      currentUser.id,
      target.id,
      target.title
    );

    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, assigneeId: newAssigneeId } : t
      ),
      activities: [log, ...prev.activities].slice(0, 200),
    }));

    void runCloudOp(async () => {
      await ensureDbOk(
        supabase!
          .from('milestone_tasks')
          .update({ assignee_id: newAssigneeId })
          .eq('id', taskId)
      );
      await ensureDbOk(supabase!.from('milestone_activities').insert(activityToRow(log)));
    });
  };

  const handleDeleteTask = (taskId: string) => {
    const target = data.tasks.find((t) => t.id === taskId);
    if (!target) return;

    const log = makeActivity(
      'deleted',
      `${currentUser.name} deleted task "${target.title}"`,
      currentUser.id,
      target.id,
      target.title
    );

    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
      activities: [log, ...prev.activities].slice(0, 200),
    }));

    void runCloudOp(async () => {
      await ensureDbOk(supabase!.from('milestone_tasks').delete().eq('id', taskId));
      await ensureDbOk(supabase!.from('milestone_activities').insert(activityToRow(log)));
    });

    setTaskModalOpen(false);
    setEditingTask(null);
  };

  const handleNavigate = (view: NavView, filterStatus?: TaskStatus) => {
    if (view === 'all-tasks') {
      setAllTasksInitialStatus(filterStatus ?? 'ALL');
    }
    setActiveView(view);
  };

  return (
    <>
      <Layout
        projectName={data.projectName}
        activeView={activeView}
        onSelectView={(v) => handleNavigate(v)}
        currentUser={currentUser}
        isCloudConnected={isSupabaseConfigured}
        cloudSyncStatus={cloudSyncStatus}
        theme={data.theme}
        onToggleTheme={() =>
          setData((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))
        }
        onOpenNewTask={() => openNewTaskModal()}
        onOpenDataModal={() => setDataModalOpen(true)}
        onOpenSwitchAccount={() => setAccessModalOpen(true)}
        counts={sidebarCounts}
      >
        {storageWarning && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{storageWarning}</span>
            </div>
            <button
              type="button"
              onClick={() => setStorageWarning(null)}
              className="rounded p-1 hover:bg-amber-200/50 dark:hover:bg-amber-900/50"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {activeView === 'dashboard' && (
          <DashboardView
            tasks={data.tasks}
            members={data.members}
            activities={data.activities}
            onOpenTask={openEditTaskModal}
            onCreateTask={() => openNewTaskModal()}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'my-tasks' && (
          <TaskListView
            key={`my-tasks-${effectiveMyTasksId}`}
            mode="my-tasks"
            tasks={data.tasks}
            members={data.members}
            activeMemberId={effectiveMyTasksId}
            isAdmin={currentUser.isAdmin}
            onChangeActiveMember={(id) => setMyTasksTargetId(id)}
            onOpenTask={openEditTaskModal}
            onCreateTask={() => openNewTaskModal({ assigneeId: effectiveMyTasksId })}
            onQuickStatusChange={handleQuickStatusChange}
            onQuickAssigneeChange={handleQuickAssigneeChange}
            onDeleteTask={handleDeleteTask}
          />
        )}

        {activeView === 'all-tasks' && (
          <TaskListView
            key={`all-tasks-${allTasksInitialStatus}`}
            mode="all-tasks"
            tasks={data.tasks}
            members={data.members}
            activeMemberId={currentUser.id}
            onChangeActiveMember={(id) => setMyTasksTargetId(id)}
            onOpenTask={openEditTaskModal}
            onCreateTask={() => openNewTaskModal()}
            onQuickStatusChange={handleQuickStatusChange}
            onQuickAssigneeChange={handleQuickAssigneeChange}
            onDeleteTask={handleDeleteTask}
          />
        )}

        {activeView === 'kanban' && (
          <KanbanView
            tasks={data.tasks}
            members={data.members}
            onOpenTask={openEditTaskModal}
            onCreateTaskInStatus={(status) => openNewTaskModal({ status })}
            onMoveTask={handleQuickStatusChange}
          />
        )}

        {activeView === 'calendar' && (
          <CalendarView
            tasks={data.tasks}
            members={data.members}
            onOpenTask={openEditTaskModal}
            onCreateTaskOnDate={(deadline) => openNewTaskModal({ deadline })}
          />
        )}

        {activeView === 'team' && (
          <TeamView
            members={data.members}
            tasks={data.tasks}
            currentUser={currentUser}
            accessRequests={data.accessRequests}
            onRenameMember={handleRenameMember}
            onAddMember={handleAddMember}
            onRemoveMember={handleRemoveMember}
            onApproveRequest={handleApproveRequest}
            onRejectRequest={handleRejectRequest}
            onOpenTask={openEditTaskModal}
            onCreateTaskForMember={(assigneeId) => openNewTaskModal({ assigneeId })}
            onViewMemberTasks={(memberId) => {
              setMyTasksTargetId(memberId);
              setActiveView('my-tasks');
            }}
          />
        )}

        {activeView === 'activity' && (
          <ActivityLogView activities={data.activities} members={data.members} />
        )}
      </Layout>

      <AccessModal
        isOpen={accessModalOpen}
        canDismiss={Boolean(sessionMemberId)}
        members={data.members}
        pendingRequest={trackedRequest}
        isCloudConnected={isSupabaseConfigured}
        onClose={() => setAccessModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        onSubmitJoinRequest={handleSubmitJoinRequest}
        onClearTrackedRequest={handleClearTrackedRequest}
      />

      <TaskModal
        isOpen={taskModalOpen}
        task={editingTask}
        members={data.members}
        activeMemberId={modalDefaultAssignee ?? currentUser.id}
        defaultStatus={modalDefaultStatus}
        defaultDeadline={modalDefaultDeadline}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
      />

      <DataManagementModal
        isOpen={dataModalOpen}
        data={data}
        onClose={() => setDataModalOpen(false)}
        onRenameProject={(projectName) => {
          setData((prev) => ({ ...prev, projectName }));
          void runCloudOp(async () => {
            await ensureDbOk(
              supabase!.from('milestone_settings').upsert({
                id: 'default',
                project_name: projectName,
                updated_at: new Date().toISOString(),
              })
            );
          });
        }}
        onImportData={(imported) => {
          setData(imported);
          setStorageWarning(null);
          void runCloudOp(() => pushFullSnapshotToCloud(imported));
        }}
        onResetSample={() => {
          const sample = createSampleProjectData(data.theme);
          setData(sample);
          setStorageWarning(null);
          void runCloudOp(() => pushFullSnapshotToCloud(sample));
        }}
        onClearAll={() => {
          const empty = createEmptyProjectData(data.members, data.theme);
          setData(empty);
          setStorageWarning(null);
          void runCloudOp(() => pushFullSnapshotToCloud(empty));
        }}
      />
    </>
  );
}

export default App;
