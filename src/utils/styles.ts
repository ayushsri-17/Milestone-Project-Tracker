import type { AttachmentCategory, TaskPriority, TaskStatus } from '../types';

export const STATUS_STYLES: Record<
  TaskStatus,
  {
    badge: string;
    dot: string;
    bar: string;
    columnBg: string;
    columnBorder: string;
    hex: string;
  }
> = {
  'To Do': {
    badge:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    dot: 'bg-slate-400',
    bar: 'bg-slate-400',
    columnBg: 'bg-slate-50/80 dark:bg-slate-900/50',
    columnBorder: 'border-slate-200 dark:border-slate-800',
    hex: '#94a3b8',
  },
  'In Progress': {
    badge:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70',
    dot: 'bg-blue-500',
    bar: 'bg-blue-500',
    columnBg: 'bg-blue-50/40 dark:bg-blue-950/20',
    columnBorder: 'border-blue-200/70 dark:border-blue-900/50',
    hex: '#3b82f6',
  },
  'Under Review': {
    badge:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70',
    dot: 'bg-violet-500',
    bar: 'bg-violet-500',
    columnBg: 'bg-violet-50/40 dark:bg-violet-950/20',
    columnBorder: 'border-violet-200/70 dark:border-violet-900/50',
    hex: '#8b5cf6',
  },
  Completed: {
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
    dot: 'bg-emerald-500',
    bar: 'bg-emerald-500',
    columnBg: 'bg-emerald-50/40 dark:bg-emerald-950/20',
    columnBorder: 'border-emerald-200/70 dark:border-emerald-900/50',
    hex: '#10b981',
  },
  Blocked: {
    badge:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
    dot: 'bg-rose-500',
    bar: 'bg-rose-500',
    columnBg: 'bg-rose-50/40 dark:bg-rose-950/20',
    columnBorder: 'border-rose-200/70 dark:border-rose-900/50',
    hex: '#f43f5e',
  },
};

export const PRIORITY_STYLES: Record<
  TaskPriority,
  {
    badge: string;
    dot: string;
    hex: string;
    rank: number;
  }
> = {
  Critical: {
    badge:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
    dot: 'bg-rose-500',
    hex: '#f43f5e',
    rank: 4,
  },
  High: {
    badge:
      'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/70',
    dot: 'bg-orange-500',
    hex: '#f97316',
    rank: 3,
  },
  Medium: {
    badge:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
    dot: 'bg-amber-500',
    hex: '#f59e0b',
    rank: 2,
  },
  Low: {
    badge:
      'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    dot: 'bg-slate-400',
    hex: '#64748b',
    rank: 1,
  },
};

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function detectFileCategory(fileName: string, mimeType = ''): AttachmentCategory {
  const lower = fileName.toLowerCase();
  if (
    mimeType.startsWith('image/') ||
    mimeType.startsWith('video/') ||
    mimeType.startsWith('audio/') ||
    /\.(png|jpe?g|gif|webp|svg|bmp|mp4|webm|mov|mp3|wav|ogg)$/i.test(lower)
  ) {
    return 'media';
  }
  if (
    mimeType.includes('pdf') ||
    mimeType.startsWith('text/') ||
    mimeType.includes('word') ||
    mimeType.includes('document') ||
    mimeType.includes('sheet') ||
    mimeType.includes('presentation') ||
    /\.(pdf|docx?|xlsx?|pptx?|txt|md|markdown|csv|rtf|odt)$/i.test(lower)
  ) {
    return 'doc';
  }
  return 'file';
}

export function normalizeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}
