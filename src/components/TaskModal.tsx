import React, { useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  Eye,
  File,
  FileText,
  Image as ImageIcon,
  Link2,
  Paperclip,
  Plus,
  StickyNote,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type AttachmentCategory,
  type Task,
  type TaskAttachment,
  type TaskPriority,
  type TaskStatus,
  type TeamMember,
} from '../types';
import { addDaysToLocalDate, formatDateTime, toLocalDateString } from '../utils/date';
import { formatBytes, MAX_SINGLE_FILE_BYTES } from '../utils/storage';
import { detectFileCategory, normalizeExternalUrl } from '../utils/styles';
import { AttachmentPreviewModal } from './AttachmentPreviewModal';

export interface TaskFormPayload {
  title: string;
  description: string;
  note: string;
  attachments: TaskAttachment[];
  assigneeId: string;
  priority: TaskPriority;
  status: TaskStatus;
  startDate: string;
  deadline: string;
}

interface TaskModalProps {
  isOpen: boolean;
  task: Task | null;
  members: TeamMember[];
  activeMemberId: string;
  defaultStatus?: TaskStatus;
  defaultDeadline?: string;
  onClose: () => void;
  onSave: (payload: TaskFormPayload, existingTaskId?: string) => void;
  onDelete?: (taskId: string) => void;
}

function getAttachmentIcon(category: AttachmentCategory) {
  switch (category) {
    case 'media':
      return <ImageIcon className="h-4 w-4 text-sky-500" />;
    case 'doc':
      return <FileText className="h-4 w-4 text-indigo-500" />;
    case 'link':
      return <Link2 className="h-4 w-4 text-emerald-500" />;
    default:
      return <File className="h-4 w-4 text-slate-500" />;
  }
}

export function TaskModal(props: TaskModalProps) {
  if (!props.isOpen) return null;
  const modalKey = `${props.task?.id ?? 'new'}-${props.defaultStatus ?? 'To Do'}-${
    props.defaultDeadline ?? ''
  }-${props.activeMemberId}`;
  return <TaskModalForm key={modalKey} {...props} />;
}

function TaskModalForm({
  task,
  members,
  activeMemberId,
  defaultStatus = 'To Do',
  defaultDeadline,
  onClose,
  onSave,
  onDelete,
}: TaskModalProps) {
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [note, setNote] = useState(task?.note ?? '');
  const [attachments, setAttachments] = useState<TaskAttachment[]>(task?.attachments ?? []);
  const [assigneeId, setAssigneeId] = useState(
    task?.assigneeId ?? (activeMemberId || members[0]?.id || '')
  );
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'Medium');
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? defaultStatus);
  const [startDate, setStartDate] = useState(task?.startDate ?? toLocalDateString());
  const [deadline, setDeadline] = useState(
    task?.deadline ?? defaultDeadline ?? addDaysToLocalDate(3)
  );

  // Attachment controls
  const [linkUrl, setLinkUrl] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [attachError, setAttachError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState<TaskAttachment | null>(null);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setAttachError(null);

    const nextItems: TaskAttachment[] = [];
    for (const file of Array.from(fileList)) {
      if (file.size > MAX_SINGLE_FILE_BYTES) {
        setAttachError(
          `"${file.name}" (${formatBytes(file.size)}) exceeds the ${formatBytes(
            MAX_SINGLE_FILE_BYTES
          )} per-file LocalStorage limit. Consider uploading it to cloud drive and attaching a link instead.`
        );
        continue;
      }

      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      }).catch(() => null);

      if (!dataUrl) {
        setAttachError(`Could not read "${file.name}".`);
        continue;
      }

      nextItems.push({
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        kind: 'file',
        category: detectFileCategory(file.name, file.type),
        name: file.name,
        url: dataUrl,
        mimeType: file.type || undefined,
        size: file.size,
        addedAt: new Date().toISOString(),
        addedBy: activeMemberId,
      });
    }

    if (nextItems.length > 0) {
      setAttachments((prev) => [...prev, ...nextItems]);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAddLink = () => {
    setAttachError(null);
    const normalized = normalizeExternalUrl(linkUrl);
    if (!normalized) {
      setAttachError('Please enter a valid URL (e.g. https://figma.com/file/...).');
      return;
    }

    let label = linkLabel.trim();
    if (!label) {
      try {
        const u = new URL(normalized);
        label = u.hostname.replace(/^www\./, '') + (u.pathname !== '/' ? u.pathname.slice(0, 24) : '');
      } catch {
        label = normalized;
      }
    }

    const newLink: TaskAttachment = {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: 'link',
      category: 'link',
      name: label,
      url: normalized,
      addedAt: new Date().toISOString(),
      addedBy: activeMemberId,
    };

    setAttachments((prev) => [...prev, newLink]);
    setLinkUrl('');
    setLinkLabel('');
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Task title is required.');
      return;
    }
    if (!deadline) {
      setFormError('Please select a deadline date.');
      return;
    }
    if (startDate && deadline && startDate > deadline) {
      setFormError('Deadline cannot be earlier than the start date.');
      return;
    }

    onSave(
      {
        title: title.trim(),
        description: description.trim(),
        note: note.trim(),
        attachments,
        assigneeId,
        priority,
        status,
        startDate,
        deadline,
      },
      task?.id
    );
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-4"
        onClick={onClose}
      >
        <div
          className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {task ? 'Edit Task & Workspace' : 'Create New Task'}
              </h2>
              {task && (
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Created {formatDateTime(task.createdAt)}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
            {formError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
                {formError}
              </div>
            )}

            {/* Title */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Task Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Design interactive deadline calendar"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                autoFocus
              />
            </div>

            {/* Description */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Outline requirements, acceptance criteria, or deliverable scope..."
                className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            {/* Core Metadata Grid */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Assigned To
                </label>
                <select
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {TASK_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {TASK_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Deadline <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Task Note */}
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5 dark:border-amber-900/40 dark:bg-amber-950/20">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-900 dark:text-amber-300">
                <StickyNote className="h-3.5 w-3.5" />
                Task Note
              </label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Write notes, decisions, blockers, review feedback, or handoff reminders..."
                className="w-full resize-y rounded-lg border border-amber-200 bg-white/90 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 focus:outline-none dark:border-amber-900/60 dark:bg-slate-900/80 dark:text-slate-100"
              />
            </div>

            {/* Attachments: Docs, Files, Media, Links */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <Paperclip className="h-3.5 w-3.5 text-indigo-500" />
                  Docs, Files, Media & Links ({attachments.length})
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Max {formatBytes(MAX_SINGLE_FILE_BYTES)} per file
                </span>
              </div>

              {attachError && (
                <div className="mb-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
                  {attachError}
                </div>
              )}

              {/* Upload Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFiles(true);
                }}
                onDragLeave={() => setIsDraggingFiles(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingFiles(false);
                  void handleFilesSelected(e.dataTransfer.files);
                }}
                className={`mb-3 flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-3 text-center transition-colors ${
                  isDraggingFiles
                    ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/30'
                    : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900/60'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => void handleFilesSelected(e.target.files)}
                />
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <Upload className="h-4 w-4 text-indigo-500" />
                  <span>Drop docs, images, videos, or files here, or</span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    browse files
                  </button>
                </div>
              </div>

              {/* Add Link Row */}
              <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_180px_auto]">
                <input
                  type="text"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddLink();
                    }
                  }}
                  placeholder="Paste URL (Figma, Google Doc, PR, Loom...)"
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  value={linkLabel}
                  onChange={(e) => setLinkLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddLink();
                    }
                  }}
                  placeholder="Label (optional)"
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleAddLink}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Link
                </button>
              </div>

              {/* Attachment List */}
              {attachments.length > 0 ? (
                <ul className="space-y-2">
                  {attachments.map((att) => {
                    const isImageThumb =
                      att.kind === 'file' &&
                      (att.mimeType?.startsWith('image/') ||
                        /\.(png|jpe?g|gif|webp|svg)$/i.test(att.name));

                    return (
                      <li
                        key={att.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {isImageThumb ? (
                            <img
                              src={att.url}
                              alt={att.name}
                              className="h-8 w-8 shrink-0 rounded border border-slate-200 object-cover dark:border-slate-700"
                            />
                          ) : (
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-slate-100 dark:bg-slate-800">
                              {getAttachmentIcon(att.category)}
                            </div>
                          )}

                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">
                              {att.name}
                            </p>
                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="uppercase">{att.category}</span>
                              {att.size ? ` • ${formatBytes(att.size)}` : ''}
                              {att.kind === 'link' ? ` • ${att.url}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          {att.kind === 'link' ? (
                            <a
                              href={att.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                              title="Open external link"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => setPreviewAttachment(att)}
                                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                                title="Preview"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              <a
                                href={att.url}
                                download={att.name}
                                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                                title="Download file"
                              >
                                <Download className="h-3.5 w-3.5" />
                              </a>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveAttachment(att.id)}
                            className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                            title="Remove attachment"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-center text-[11px] text-slate-400 dark:text-slate-500">
                  No docs, files, media, or links attached yet.
                </p>
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div>
                {task && onDelete && (
                  <>
                    {!confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete Task
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onDelete(task.id)}
                          className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-500"
                >
                  {task ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <AttachmentPreviewModal
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />
    </>
  );
}
