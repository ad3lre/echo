import { Download, FileText, X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { formatBytes } from './attachments';
import type { ChatAttachment } from './types';

export function isPdfAttachment(att: ChatAttachment): boolean {
  const name = `${att.filename ?? ''} ${att.url}`.toLowerCase();
  const mime = (att.mimeType ?? '').toLowerCase();
  return mime === 'application/pdf' || /\.pdf($|\?)/i.test(name);
}

export function isDocxAttachment(att: ChatAttachment): boolean {
  const name = `${att.filename ?? ''} ${att.url}`.toLowerCase();
  const mime = (att.mimeType ?? '').toLowerCase();
  return (
    mime.includes('wordprocessingml') ||
    mime === 'application/msword' ||
    /\.docx?($|\?)/i.test(name)
  );
}

export function isSoftDocumentViewerTarget(att: ChatAttachment): boolean {
  return (
    att.kind === 'document' && (isPdfAttachment(att) || isDocxAttachment(att))
  );
}

type DocumentViewerModalProps = {
  attachment: ChatAttachment | null;
  onClose: () => void;
};

/** Soft modal for PDF (iframe) and DOCX (download sheet). No light-mode shadows. */
export function DocumentViewerModal({
  attachment,
  onClose,
}: DocumentViewerModalProps) {
  useEffect(() => {
    if (!attachment) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [attachment, onClose]);

  if (!attachment) return null;

  const filename = attachment.filename ?? 'Document';
  const pdf = isPdfAttachment(attachment);
  const label = pdf ? 'PDF' : 'DOCX';

  return createPortal(
    <div
      className="ch-doc-viewer"
      role="dialog"
      aria-modal="true"
      aria-label={`${label} viewer`}
    >
      <button
        type="button"
        className="ch-doc-viewer-backdrop"
        aria-label="Close"
        onClick={onClose}
      />
      <div className="ch-doc-viewer-sheet">
        <header className="ch-doc-viewer-head">
          <span className="ch-doc-viewer-icon" aria-hidden="true">
            <FileText strokeWidth={2} />
          </span>
          <div className="ch-doc-viewer-copy">
            <p className="ch-doc-viewer-title">{filename}</p>
            <p className="ch-doc-viewer-meta">
              {label}
              {attachment.fileSize
                ? ` · ${formatBytes(attachment.fileSize)}`
                : ''}
            </p>
          </div>
          <a
            className="ch-doc-viewer-download"
            href={attachment.url}
            download={filename}
            target="_blank"
            rel="noreferrer"
          >
            <Download strokeWidth={2} aria-hidden />
            <span>Download</span>
          </a>
          <button
            type="button"
            className="ch-doc-viewer-close"
            aria-label="Close viewer"
            onClick={onClose}
          >
            <X strokeWidth={2.25} />
          </button>
        </header>

        {pdf ? (
          <div className="ch-doc-viewer-frame">
            <object
              className="ch-doc-viewer-object"
              data={attachment.url}
              type="application/pdf"
              aria-label={filename}
            >
              <iframe
                className="ch-doc-viewer-iframe"
                src={attachment.url}
                title={filename}
              />
            </object>
          </div>
        ) : (
          <div className="ch-doc-viewer-empty">
            <p className="ch-doc-viewer-empty-title">Preview unavailable</p>
            <p className="ch-doc-viewer-empty-text">
              Soft DOCX preview stays download-only in this shell. Grab the file
              to open it locally.
            </p>
            <a
              className="ch-doc-viewer-empty-cta"
              href={attachment.url}
              download={filename}
              target="_blank"
              rel="noreferrer"
            >
              <Download strokeWidth={2} aria-hidden />
              Download {filename}
            </a>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
