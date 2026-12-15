import { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Edit3,
  Paperclip,
  PlusCircle,
  RefreshCw,
  Search,
  StickyNote,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { ActivityAction, ActivityEntry, TeamMember } from '../types';
import { formatDateTime, formatRelativeTime } from '../utils/date';
import { EmptyState, MemberAvatar } from './Badge';

interface ActivityLogViewProps {
  activities: ActivityEntry[];
  members: TeamMember[];
}

const ACTION_LABELS: Record<ActivityAction, string> = {
  created: 'Created',
  updated: 'Updated',
  assigned: 'Assigned',
  status_changed: 'Status Changed',
  completed: 'Completed',
  deleted: 'Deleted',
  attachment_added: 'Attachment',
  note_updated: 'Note Updated',
  member_renamed: 'Team Updated',
  member_added: 'Member Added',
  member_removed: 'Member Removed',
  access_approved: 'Access Approved',
  access_rejected: 'Access Declined',
};

function getActionBadge(action: ActivityAction) {
  switch (action) {
    case 'created':
      return {
        icon: <PlusCircle className="h-3.5 w-3.5 text-indigo-500" />,
        pill: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
      };
    case 'completed':
      return {
        icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
        pill: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
      };
    case 'status_changed':
      return {
        icon: <RefreshCw className="h-3.5 w-3.5 text-blue-500" />,
        pill: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
      };
    case 'assigned':
      return {
        icon: <UserCheck className="h-3.5 w-3.5 text-violet-500" />,
        pill: 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
      };
    case 'deleted':
      return {
        icon: <Trash2 className="h-3.5 w-3.5 text-rose-500" />,
        pill: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
      };
    case 'attachment_added':
      return {
        icon: <Paperclip className="h-3.5 w-3.5 text-sky-500" />,
        pill: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
      };
    case 'note_updated':
      return {
        icon: <StickyNote className="h-3.5 w-3.5 text-amber-500" />,
        pill: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
      };
    default:
      return {
        icon: <Edit3 className="h-3.5 w-3.5 text-slate-500" />,
        pill: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
      };
  }
}

export function ActivityLogView({ activities, members }: ActivityLogViewProps) {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<ActivityAction | 'ALL'>('ALL');
  const [memberFilter, setMemberFilter] = useState<string>('ALL');

  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((entry) => {
      if (actionFilter !== 'ALL' && entry.action !== actionFilter) return false;
      if (memberFilter !== 'ALL' && entry.actorId !== memberFilter) return false;
      if (q && !entry.description.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [activities, actionFilter, memberFilter, search]);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search activity log..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value as ActivityAction | 'ALL')}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Actions</option>
          {(Object.keys(ACTION_LABELS) as ActivityAction[]).map((a) => (
            <option key={a} value={a}>
              {ACTION_LABELS[a]}
            </option>
          ))}
        </select>

        <select
          value={memberFilter}
          onChange={(e) => setMemberFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="ALL">All Team Members</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      {/* Log Timeline */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Activity className="h-5 w-5" />}
          title="No matching activity"
          description="Actions such as task creation, edits, status changes, assignments, and completions will show up here."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((entry) => {
              const actor = entry.actorId ? memberMap.get(entry.actorId) : undefined;
              const badge = getActionBadge(entry.action);
              return (
                <li
                  key={entry.id}
                  className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                      {badge.icon}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${badge.pill}`}
                        >
                          {ACTION_LABELS[entry.action]}
                        </span>
                        {actor && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                            <MemberAvatar member={actor} size="xs" />
                            {actor.name}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-800 dark:text-slate-200">
                        {entry.description}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 pl-10 text-left sm:pl-0 sm:text-right">
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {formatRelativeTime(entry.timestamp)}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500">
                      {formatDateTime(entry.timestamp)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
