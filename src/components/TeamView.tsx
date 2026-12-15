import React, { useState } from 'react';
import {
  Check,
  Copy,
  Edit2,
  KeyRound,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import type { AccessRequest, Task, TeamMember } from '../types';
import { formatRelativeTime } from '../utils/date';
import { calculateMemberMetrics } from '../utils/metrics';
import { getNextAccessCode } from '../utils/storage';
import { DeadlineBadge, MemberAvatar, PriorityBadge, StatusBadge } from './Badge';

interface TeamViewProps {
  members: TeamMember[];
  tasks: Task[];
  currentUser: TeamMember;
  accessRequests: AccessRequest[];
  onRenameMember: (memberId: string, name: string, role: string) => void;
  onAddMember: (name: string, role: string, customCode?: string) => string | null;
  onRemoveMember: (memberId: string) => void;
  onApproveRequest: (requestId: string) => void;
  onRejectRequest: (requestId: string) => void;
  onOpenTask: (task: Task) => void;
  onCreateTaskForMember: (memberId: string) => void;
  onViewMemberTasks: (memberId: string) => void;
}

export function TeamView({
  members,
  tasks,
  currentUser,
  accessRequests,
  onRenameMember,
  onAddMember,
  onRemoveMember,
  onApproveRequest,
  onRejectRequest,
  onOpenTask,
  onCreateTaskForMember,
  onViewMemberTasks,
}: TeamViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftRole, setDraftRole] = useState('');

  // Add member form (Admin 001 only)
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newCode, setNewCode] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const pendingRequests = accessRequests.filter((r) => r.status === 'pending');
  const suggestedCode = getNextAccessCode(members);

  const startEdit = (member: TeamMember) => {
    setEditingId(member.id);
    setDraftName(member.name);
    setDraftRole(member.role);
  };

  const commitEdit = (member: TeamMember) => {
    const cleanName = draftName.trim();
    const cleanRole = draftRole.trim();
    if (cleanName) {
      onRenameMember(member.id, cleanName, cleanRole || member.role);
    }
    setEditingId(null);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    if (!newName.trim()) {
      setAddError('Member name is required.');
      return;
    }
    const err = onAddMember(newName.trim(), newRole.trim() || 'Team Member', newCode.trim() || undefined);
    if (err) {
      setAddError(err);
      return;
    }
    setNewName('');
    setNewRole('');
    setNewCode('');
    setShowAddForm(false);
  };

  const copyCode = (code: string) => {
    void navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode((prev) => (prev === code ? null : prev)), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Header Summary + Admin Add Member Button */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Team Workspace ({members.length} {members.length === 1 ? 'member' : 'members'})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {currentUser.isAdmin
              ? 'As Admin (001), you can add members, approve join requests, view access codes, and edit names.'
              : 'View teammate workload and progress. Contact Admin (001) to add or manage team members.'}
          </p>
        </div>

        {currentUser.isAdmin && (
          <button
            type="button"
            onClick={() => {
              setShowAddForm((v) => !v);
              setAddError(null);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-500"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Add Team Member
          </button>
        )}
      </div>

      {/* Admin Only: Pending Join Requests */}
      {currentUser.isAdmin && pendingRequests.length > 0 && (
        <section className="rounded-2xl border border-amber-300 bg-amber-50/70 p-4 shadow-2xs dark:border-amber-800/70 dark:bg-amber-950/25">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <h3 className="text-sm font-bold text-amber-950 dark:text-amber-200">
                Pending Access Requests ({pendingRequests.length})
              </h3>
            </div>
            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
              Accepting auto-assigns next code ({suggestedCode}+)
            </span>
          </div>

          <div className="space-y-2.5">
            {pendingRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-white p-3.5 sm:flex-row sm:items-center dark:border-amber-900/50 dark:bg-slate-900"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {req.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {req.role} &bull; Requested {formatRelativeTime(req.requestedAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onApproveRequest(req.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Accept Access
                  </button>
                  <button
                    type="button"
                    onClick={() => onRejectRequest(req.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-800 dark:text-rose-400"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Admin Only: Add Member Form */}
      {currentUser.isAdmin && showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/20"
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-bold tracking-wide text-indigo-900 uppercase dark:text-indigo-300">
              Add New Member
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {addError && (
            <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {addError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_140px_auto]">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Full Name *"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              autoFocus
            />
            <input
              type="text"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              placeholder="Role (e.g. Backend Dev)"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <input
              type="text"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder={`Code (${suggestedCode})`}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Create Member
            </button>
          </div>
        </form>
      )}

      {/* Member Cards Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {members.map((member) => {
          const stats = calculateMemberMetrics(member, tasks);
          const memberTasks = tasks
            .filter((t) => t.assigneeId === member.id)
            .slice()
            .sort((a, b) => {
              if (a.status === 'Completed' && b.status !== 'Completed') return 1;
              if (a.status !== 'Completed' && b.status === 'Completed') return -1;
              return (a.deadline || '9999-99-99').localeCompare(b.deadline || '9999-99-99');
            });

          const isEditing = editingId === member.id;
          const canEdit = currentUser.isAdmin || currentUser.id === member.id;
          const canSeeCode = currentUser.isAdmin || currentUser.id === member.id;

          return (
            <section
              key={member.id}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <MemberAvatar member={member} size="lg" />
                  {isEditing ? (
                    <div className="flex-1 space-y-1.5">
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit(member);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        placeholder="Member name"
                        className="w-full rounded-lg border border-indigo-400 bg-white px-2.5 py-1 text-sm font-semibold text-slate-900 focus:outline-none dark:bg-slate-800 dark:text-slate-100"
                        autoFocus
                      />
                      <input
                        type="text"
                        value={draftRole}
                        onChange={(e) => setDraftRole(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit(member);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        placeholder="Role / Focus"
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      />
                    </div>
                  ) : (
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
                          {member.name}
                        </h3>
                        {member.isAdmin && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                            <ShieldCheck className="h-3 w-3" />
                            Admin
                          </span>
                        )}
                        {currentUser.id === member.id && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            You
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {member.role}
                      </p>
                      {canSeeCode && (
                        <button
                          type="button"
                          onClick={() => copyCode(member.code)}
                          className="mt-1 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          title="Copy access code"
                        >
                          <KeyRound className="h-3 w-3 text-indigo-500" />
                          Code: {member.code}
                          <Copy className="ml-0.5 h-2.5 w-2.5 opacity-60" />
                          {copiedCode === member.code && (
                            <span className="ml-1 font-sans text-[10px] text-emerald-600 dark:text-emerald-400">
                              Copied
                            </span>
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {isEditing ? (
                    <>
                      <button
                        type="button"
                        onClick={() => commitEdit(member)}
                        className="rounded-lg bg-indigo-600 p-1.5 text-white hover:bg-indigo-500"
                        title="Save name"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                        title="Cancel"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </>
                  ) : (
                    <>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => startEdit(member)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                          title="Edit member name & role"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {currentUser.isAdmin && !member.isAdmin && (
                        <>
                          {confirmRemoveId === member.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                onRemoveMember(member.id);
                                setConfirmRemoveId(null);
                              }}
                              className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-500"
                            >
                              Remove?
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveId(member.id)}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                              title="Remove member"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Member KPI Row */}
              <div className="mt-4 grid grid-cols-4 gap-2">
                <StatBox label="Assigned" value={stats.assigned} />
                <StatBox
                  label="Completed"
                  value={stats.completed}
                  colorClass="text-emerald-600 dark:text-emerald-400"
                />
                <StatBox
                  label="Pending"
                  value={stats.pending}
                  colorClass="text-amber-600 dark:text-amber-400"
                />
                <StatBox
                  label="Overdue"
                  value={stats.overdue}
                  colorClass={
                    stats.overdue > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }
                />
              </div>

              {/* Progress Bar */}
              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    Individual Progress
                  </span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">
                    {stats.progressPercentage}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${stats.progressPercentage}%`,
                      backgroundColor: member.color,
                    }}
                  />
                </div>
              </div>

              {/* Assigned Tasks List */}
              <div className="mt-4 flex-1 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                    Assigned Tasks ({memberTasks.length})
                  </span>
                  <div className="flex items-center gap-2">
                    {(currentUser.isAdmin || currentUser.id === member.id) && (
                      <button
                        type="button"
                        onClick={() => onViewMemberTasks(member.id)}
                        className="text-[11px] font-medium text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
                      >
                        Open Tasks
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onCreateTaskForMember(member.id)}
                      className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      <Plus className="h-3 w-3" />
                      Assign
                    </button>
                  </div>
                </div>

                {memberTasks.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 py-5 text-center text-xs text-slate-400 dark:border-slate-800">
                    No tasks assigned yet
                  </p>
                ) : (
                  <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                    {memberTasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => onOpenTask(task)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-left transition-colors hover:border-indigo-300 hover:bg-white dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-indigo-700 dark:hover:bg-slate-800/60"
                      >
                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-xs font-medium ${
                              task.status === 'Completed'
                                ? 'text-slate-400 line-through'
                                : 'text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {task.title}
                          </p>
                          <div className="mt-1 flex items-center gap-1.5">
                            <StatusBadge status={task.status} size="xs" />
                            <PriorityBadge priority={task.priority} size="xs" />
                          </div>
                        </div>
                        <div className="shrink-0">
                          <DeadlineBadge task={task} />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function StatBox({
  label,
  value,
  colorClass = 'text-slate-900 dark:text-slate-100',
}: {
  label: string;
  value: number;
  colorClass?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-2.5 py-2 text-center dark:border-slate-800 dark:bg-slate-950/40">
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`text-base font-bold ${colorClass}`}>{value}</p>
    </div>
  );
}
