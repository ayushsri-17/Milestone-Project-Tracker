import type { ProjectData, Task, TeamMember } from '../types';
import { addDaysToLocalDate, addHoursToISO } from '../utils/date';

export const DEFAULT_MEMBERS: TeamMember[] = [
  {
    id: 'member-1',
    code: '001',
    name: 'Ayush',
    role: 'Product',
    color: '#4f46e5',
    isAdmin: true,
  },
  {
    id: 'member-2',
    code: '002',
    name: 'Keshav Sharda',
    role: 'GTM & Marketing',
    color: '#0ea5e9',
    isAdmin: false,
  },
  {
    id: 'member-3',
    code: '003',
    name: 'Vyom Srivastava',
    role: 'GTM & Marketing',
    color: '#10b981',
    isAdmin: false,
  },
  {
    id: 'member-4',
    code: '004',
    name: 'Sanjay',
    role: 'GTM & Marketing',
    color: '#f59e0b',
    isAdmin: false,
  },
];

// Lightweight embedded SVG wireframe preview so users can test media preview out of the box
const SAMPLE_WIREFRAME_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
      <rect width="640" height="360" fill="#0f172a"/>
      <rect x="24" y="24" width="592" height="44" rx="8" fill="#1e293b"/>
      <circle cx="48" cy="46" r="8" fill="#4f46e5"/>
      <rect x="68" y="40" width="120" height="12" rx="4" fill="#94a3b8"/>
      <rect x="24" y="88" width="140" height="248" rx="8" fill="#1e293b"/>
      <rect x="184" y="88" width="432" height="110" rx="8" fill="#1e293b"/>
      <rect x="184" y="216" width="208" height="120" rx="8" fill="#1e293b"/>
      <rect x="408" y="216" width="208" height="120" rx="8" fill="#1e293b"/>
      <text x="204" y="132" fill="#e2e8f0" font-family="sans-serif" font-size="16" font-weight="bold">Milestone Dashboard Mockup v2</text>
      <text x="204" y="156" fill="#94a3b8" font-family="sans-serif" font-size="12">Responsive grid + real-time WFH sync</text>
    </svg>`
  );

const SAMPLE_DOC_DATA =
  'data:text/markdown;charset=utf-8,' +
  encodeURIComponent(
    `# Milestone Release Checklist\n\n- Verify responsive mobile drawer\n- Test JSON export & import roundtrip\n- Confirm overdue deadline badges\n- Verify access codes (001 Admin + 002-004)\n`
  );

export function createSampleProjectData(existingTheme?: 'light' | 'dark'): ProjectData {
  const tasks: Task[] = [
    {
      id: 'task-101',
      title: 'Finalize onboarding flow wireframes',
      description:
        'Refine the 3-step welcome checklist and empty states for new teammates opening Milestone.',
      note: 'Keshav updated spacing tokens to 8px grid. Keep primary CTA above the fold on 1280px screens.',
      attachments: [
        {
          id: 'att-1',
          kind: 'link',
          category: 'link',
          name: 'Figma — Onboarding v2 Spec',
          url: 'https://www.figma.com',
          addedAt: addHoursToISO(-36),
          addedBy: 'member-2',
        },
        {
          id: 'att-2',
          kind: 'file',
          category: 'media',
          name: 'dashboard-wireframe-v2.svg',
          url: SAMPLE_WIREFRAME_SVG,
          mimeType: 'image/svg+xml',
          size: 742,
          addedAt: addHoursToISO(-20),
          addedBy: 'member-2',
        },
      ],
      assigneeId: 'member-2',
      priority: 'High',
      status: 'Completed',
      createdAt: addHoursToISO(-120),
      startDate: addDaysToLocalDate(-6),
      deadline: addDaysToLocalDate(-2),
      completedAt: addHoursToISO(-24),
    },
    {
      id: 'task-102',
      title: 'Implement responsive sidebar & dark theme',
      description:
        'Build collapsible mobile navigation, persistent theme switch, and keyboard-accessible focus states.',
      note: 'Checked contrast ratios on slate-900 cards; amber badges use 400 weight in dark mode.',
      attachments: [],
      assigneeId: 'member-1',
      priority: 'High',
      status: 'Completed',
      createdAt: addHoursToISO(-108),
      startDate: addDaysToLocalDate(-5),
      deadline: addDaysToLocalDate(-1),
      completedAt: addHoursToISO(-14),
    },
    {
      id: 'task-103',
      title: 'Audit local storage schema & cloud sync',
      description:
        'Ensure JSON export/import and Supabase real-time sync preserve attachment metadata cleanly.',
      note: 'Added schema version = 2 and fallback normalization if optional fields are missing.',
      attachments: [
        {
          id: 'att-3',
          kind: 'file',
          category: 'doc',
          name: 'release-checklist.md',
          url: SAMPLE_DOC_DATA,
          mimeType: 'text/markdown',
          size: 185,
          addedAt: addHoursToISO(-10),
          addedBy: 'member-3',
        },
      ],
      assigneeId: 'member-3',
      priority: 'Critical',
      status: 'In Progress',
      createdAt: addHoursToISO(-96),
      startDate: addDaysToLocalDate(-4),
      deadline: addDaysToLocalDate(-1),
    },
    {
      id: 'task-104',
      title: 'Cross-browser drag-and-drop QA pass',
      description:
        'Test Kanban card dragging across all five columns on Chrome, Edge, and mobile viewports.',
      note: 'Also verify keyboard quick-move menu works when touch-dragging is unavailable.',
      attachments: [],
      assigneeId: 'member-4',
      priority: 'High',
      status: 'Under Review',
      createdAt: addHoursToISO(-72),
      startDate: addDaysToLocalDate(-3),
      deadline: addDaysToLocalDate(0),
    },
    {
      id: 'task-105',
      title: 'Build interactive deadline calendar grid',
      description:
        'Highlight overdue items in red, due-soon tasks in amber, and allow creating tasks directly on any date.',
      note: 'Remember to use local YYYY-MM-DD comparisons so UTC timezone offsets never shift dates.',
      attachments: [
        {
          id: 'att-4',
          kind: 'link',
          category: 'doc',
          name: 'Calendar Interaction Notes',
          url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date',
          addedAt: addHoursToISO(-18),
          addedBy: 'member-1',
        },
      ],
      assigneeId: 'member-1',
      priority: 'Medium',
      status: 'In Progress',
      createdAt: addHoursToISO(-60),
      startDate: addDaysToLocalDate(-2),
      deadline: addDaysToLocalDate(2),
    },
    {
      id: 'task-106',
      title: 'Design priority & status badge tokens',
      description:
        'Standardize color semantics across Dashboard charts, All Tasks table, and Kanban cards.',
      note: 'Critical = Rose, High = Orange, Medium = Amber, Low = Slate.',
      attachments: [],
      assigneeId: 'member-2',
      priority: 'Medium',
      status: 'Completed',
      createdAt: addHoursToISO(-90),
      startDate: addDaysToLocalDate(-4),
      deadline: addDaysToLocalDate(1),
      completedAt: addHoursToISO(-30),
    },
    {
      id: 'task-107',
      title: 'Prepare launch announcement & media kit',
      description:
        'Collect product screenshots, feature summary doc, and social preview links for the team handoff.',
      note: 'Waiting on final dashboard screenshot before exporting the PDF press sheet.',
      attachments: [],
      assigneeId: 'member-2',
      priority: 'Low',
      status: 'To Do',
      createdAt: addHoursToISO(-48),
      startDate: addDaysToLocalDate(0),
      deadline: addDaysToLocalDate(5),
    },
    {
      id: 'task-108',
      title: 'Resolve attachment quota warning edge case',
      description:
        'Show clear storage usage meter and prevent quota errors when large media files are attached.',
      note: 'Blocked pending decision on max single-file size threshold (currently set to 1.5 MB).',
      attachments: [],
      assigneeId: 'member-3',
      priority: 'High',
      status: 'Blocked',
      createdAt: addHoursToISO(-54),
      startDate: addDaysToLocalDate(-2),
      deadline: addDaysToLocalDate(-2),
    },
    {
      id: 'task-109',
      title: 'Write regression test cases for metrics math',
      description:
        'Verify completion percentage, overdue count, and per-member progress stay accurate after edits and deletes.',
      note: 'Check edge case where a member has 0 assigned tasks (should report 0%, not NaN).',
      attachments: [],
      assigneeId: 'member-4',
      priority: 'Medium',
      status: 'To Do',
      createdAt: addHoursToISO(-30),
      startDate: addDaysToLocalDate(1),
      deadline: addDaysToLocalDate(4),
    },
    {
      id: 'task-110',
      title: 'Add team workload comparison bar chart',
      description:
        'Render side-by-side completed vs pending bars for every team member directly on the Dashboard.',
      note: 'Hover tooltip should display exact counts and progress percentage.',
      attachments: [],
      assigneeId: 'member-1',
      priority: 'Medium',
      status: 'Under Review',
      createdAt: addHoursToISO(-24),
      startDate: addDaysToLocalDate(-1),
      deadline: addDaysToLocalDate(3),
    },
    {
      id: 'task-111',
      title: 'Optimize mobile table & Kanban card density',
      description:
        'Ensure task titles, deadlines, and attachment pills remain readable without horizontal overflow on 375px screens.',
      note: '',
      attachments: [],
      assigneeId: 'member-4',
      priority: 'Low',
      status: 'To Do',
      createdAt: addHoursToISO(-12),
      startDate: addDaysToLocalDate(2),
      deadline: addDaysToLocalDate(8),
    },
  ];

  const activities = [
    {
      id: 'act-1',
      action: 'completed' as const,
      taskId: 'task-102',
      taskTitle: 'Implement responsive sidebar & dark theme',
      description: 'Ayush marked "Implement responsive sidebar & dark theme" as Completed',
      actorId: 'member-1',
      timestamp: addHoursToISO(-14),
    },
    {
      id: 'act-2',
      action: 'attachment_added' as const,
      taskId: 'task-103',
      taskTitle: 'Audit local storage schema & cloud sync',
      description:
        'Vyom Srivastava attached release-checklist.md to "Audit local storage schema & cloud sync"',
      actorId: 'member-3',
      timestamp: addHoursToISO(-10),
    },
    {
      id: 'act-3',
      action: 'status_changed' as const,
      taskId: 'task-104',
      taskTitle: 'Cross-browser drag-and-drop QA pass',
      description: 'Sanjay moved "Cross-browser drag-and-drop QA pass" to Under Review',
      actorId: 'member-4',
      timestamp: addHoursToISO(-7),
    },
    {
      id: 'act-4',
      action: 'status_changed' as const,
      taskId: 'task-108',
      taskTitle: 'Resolve attachment quota warning edge case',
      description:
        'Vyom Srivastava flagged "Resolve attachment quota warning edge case" as Blocked',
      actorId: 'member-3',
      timestamp: addHoursToISO(-5),
    },
    {
      id: 'act-5',
      action: 'created' as const,
      taskId: 'task-111',
      taskTitle: 'Optimize mobile table & Kanban card density',
      description: 'Sanjay created task "Optimize mobile table & Kanban card density"',
      actorId: 'member-4',
      timestamp: addHoursToISO(-3),
    },
  ];

  return {
    version: 2,
    projectName: 'Milestone Workspace',
    members: DEFAULT_MEMBERS.map((m) => ({ ...m })),
    tasks,
    activities,
    accessRequests: [],
    activeMemberId: 'member-1',
    theme: existingTheme ?? 'light',
  };
}

export function createEmptyProjectData(
  existingMembers?: TeamMember[],
  existingTheme?: 'light' | 'dark'
): ProjectData {
  const members =
    existingMembers && existingMembers.length > 0
      ? existingMembers.map((m) => ({ ...m }))
      : DEFAULT_MEMBERS.map((m) => ({ ...m }));

  return {
    version: 2,
    projectName: 'Milestone Workspace',
    members,
    tasks: [],
    activities: [],
    accessRequests: [],
    activeMemberId: members[0].id,
    theme: existingTheme ?? 'light',
  };
}
