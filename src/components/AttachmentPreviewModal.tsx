import { useMemo } from 'react';
import { Download, ExternalLink, FileText, X } from 'lucide-react';
import type { TaskAttachment } from '../types';
import { formatBytes } from '../utils/storage';

interface AttachmentPreviewModalProps {
  attachment: TaskAttachment | null;
  onClose: () => void;
}

export function AttachmentPreviewModal({ attachment, onClose }: AttachmentPreviewModalProps) {
  const decodedText = useMemo(() => {
    if (!attachment || attachment.kind !== 'file') return null;
    const isTextLike =
      attachment.mimeType?.startsWith('text/') ||
      attachment.mimeType === 'application/json' ||
      /\.(txt|md|markdown|csv|json)$/i.test(attachment.name);
    if (!isTextLike) return null;

    try {
      const commaIdx = attachment.url.indexOf(',');
      if (commaIdx === -1) return null;
      const meta = attachment.url.slice(0, commaIdx);
      const payload = attachment.url.slice(commaIdx + 1);
      if (meta.includes(';base64')) {
        return atob(payload);
      }
      return decodeURIComponent(payload);
    } catch {
      return null;
    }
  }, [attachment]);

  if (!attachment) return null;

  const isImage =
    attachment.mimeType?.startsWith('image/') ||
    /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(attachment.name);
  const isVideo =
    attachment.mimeType?.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(attachment.name);
  const isAudio =
    attachment.mimeType?.startsWith('audio/') || /\.(mp3|wav|ogg)$/i.test(attachment.name);
  const isPdf =
    attachment.mimeType === 'application/pdf' || /\.pdf$/i.test(attachment.name);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              {attachment.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {attachment.category.toUpperCase()}
              {attachment.size ? ` • ${formatBytes(attachment.size)}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {attachment.kind === 'link' ? (
              <a
                href={attachment.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Link
              </a>
            ) : (
              <a
                href={attachment.url}
                download={attachment.name}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Close preview"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-50 p-4 dark:bg-slate-950/60">
          {isImage && (
            <div className="flex items-center justify-center">
              <img
                src={attachment.url}
                alt={attachment.name}
                className="max-h-[70vh] rounded-lg border border-slate-200 object-contain shadow-xs dark:border-slate-800"
              />
            </div>
          )}

          {isVideo && (
            <video
              src={attachment.url}
              controls
              className="mx-auto max-h-[70vh] w-full rounded-lg bg-black"
            />
          )}

          {isAudio && (
            <div className="flex flex-col items-center justify-center py-12">
              <audio src={attachment.url} controls className="w-full max-w-md" />
            </div>
          )}

          {isPdf && (
            <iframe
              src={attachment.url}
              title={attachment.name}
              className="h-[68vh] w-full rounded-lg border border-slate-200 bg-white dark:border-slate-800"
            />
          )}

          {!isImage && !isVideo && !isAudio && !isPdf && decodedText !== null && (
            <pre className="max-h-[68vh] overflow-auto rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed whitespace-pre-wrap text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
              {decodedText}
            </pre>
          )}

          {!isImage && !isVideo && !isAudio && !isPdf && decodedText === null && (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <FileText className="h-6 w-6" />
              </div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Preview not available for this file format
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Use the Download button above to open {attachment.name} locally.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
