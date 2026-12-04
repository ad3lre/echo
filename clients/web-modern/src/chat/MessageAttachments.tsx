import { FileText, Volume2, X } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { SoftImage } from '../media';
import { formatBytes, isLikelyGifUrl } from './attachments';
import {
  DocumentViewerModal,
  isPdfAttachment,
  isSoftDocumentViewerTarget,
} from './DocumentViewerModal';
import { SoftVideoPlayer } from './SoftVideoPlayer';
import type { ChatAttachment } from './types';

type MessageAttachmentsProps = {
  attachments: ChatAttachment[];
};

function SpoilerShell({
  spoiler,
  children,
  className = '',
}: {
  spoiler?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const [revealed, setRevealed] = useState(!spoiler);
  if (!spoiler || revealed) {
    return <div className={className}>{children}</div>;
  }
  return (
    <button
      type="button"
      className={`ch-att-spoiler ${className}`}
      onClick={() => setRevealed(true)}
      aria-label="Reveal spoiler attachment"
    >
      <span className="ch-att-spoiler-label">Spoiler</span>
    </button>
  );
}

function MediaLightbox({
  items,
  index,
  onClose,
  onIndex,
}: {
  items: ChatAttachment[];
  index: number;
  onClose: () => void;
  onIndex: (next: number) => void;
}) {
  const current = items[index];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') {
        onIndex((index + 1) % items.length);
      }
      if (event.key === 'ArrowLeft') {
        onIndex((index - 1 + items.length) % items.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, items.length, onClose, onIndex]);

  if (!current) return null;

  return createPortal(
    <div className="ch-lightbox" role="dialog" aria-modal="true">
      <button
        type="button"
        className="ch-lightbox-backdrop"
        aria-label="Close"
        onClick={onClose}
      />
      <div className="ch-lightbox-frame">
        <button
          type="button"
          className="ch-lightbox-close"
          aria-label="Close viewer"
          onClick={onClose}
        >
          <X strokeWidth={2.25} />
        </button>
        {current.kind === 'video' ? (
          <SoftVideoPlayer
            className="ch-lightbox-video"
            url={current.url}
            filename={current.filename}
            autoPlay
            defaultExpanded
          />
        ) : (
          <SoftImage
            className="ch-lightbox-media"
            src={current.url}
            alt={current.filename ?? 'Attachment'}
            full={current.kind !== 'gif'}
            loading="eager"
            fetchPriority="high"
          />
        )}
        <p className="ch-lightbox-caption">
          {current.filename ?? current.kind}
          {items.length > 1 ? ` · ${index + 1}/${items.length}` : ''}
        </p>
      </div>
    </div>,
    document.body,
  );
}

export function MessageAttachments({ attachments }: MessageAttachmentsProps) {
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [docViewer, setDocViewer] = useState<ChatAttachment | null>(null);

  const media = useMemo(
    () =>
      attachments.filter((row) => row.kind === 'image' || row.kind === 'gif'),
    [attachments],
  );
  const videos = useMemo(
    () => attachments.filter((row) => row.kind === 'video'),
    [attachments],
  );
  const files = useMemo(
    () =>
      attachments.filter(
        (row) => row.kind === 'document' || row.kind === 'audio',
      ),
    [attachments],
  );
  const lightboxItems = useMemo(() => [...media, ...videos], [media, videos]);

  if (attachments.length === 0) return null;

  const openMedia = (att: ChatAttachment) => {
    const index = lightboxItems.findIndex((row) => row.id === att.id);
    if (index >= 0) setViewerIndex(index);
  };

  const collageClass =
    media.length === 1
      ? 'is-one'
      : media.length === 2
        ? 'is-two'
        : media.length === 3
          ? 'is-three'
          : 'is-many';

  return (
    <div className="ch-att">
      {media.length > 0 ? (
        <div className={`ch-att-collage ${collageClass}`}>
          {media.map((row) => {
            const gif = row.kind === 'gif' || isLikelyGifUrl(row.url);
            return (
              <SpoilerShell
                key={row.id}
                spoiler={row.spoiler}
                className="ch-att-cell"
              >
                <button
                  type="button"
                  className="ch-att-media-btn"
                  onClick={() => openMedia(row)}
                  aria-label={`Open ${row.filename ?? (gif ? 'GIF' : 'image')}`}
                >
                  <SoftImage
                    className="ch-att-img"
                    src={row.url}
                    alt={row.filename ?? (gif ? 'GIF' : 'Image')}
                    {...(gif ? {} : { displaySize: 520 as const })}
                    loading="lazy"
                    sizes="(max-width: 520px) 90vw, 420px"
                  />
                  {gif ? <span className="ch-att-gif-badge">GIF</span> : null}
                </button>
              </SpoilerShell>
            );
          })}
        </div>
      ) : null}

      {videos.map((row) => (
        <SpoilerShell
          key={row.id}
          spoiler={row.spoiler}
          className="ch-att-video-wrap"
        >
          <SoftVideoPlayer url={row.url} filename={row.filename} />
          {row.filename ? (
            <span className="ch-att-video-name">{row.filename}</span>
          ) : null}
        </SpoilerShell>
      ))}

      {files.map((row) => {
        const softDoc = isSoftDocumentViewerTarget(row);
        const meta =
          row.kind === 'audio'
            ? 'Audio'
            : softDoc
              ? isPdfAttachment(row)
                ? 'PDF'
                : 'DOCX'
              : 'Document';
        const body = (
          <>
            <span className="ch-att-file-icon" aria-hidden="true">
              {row.kind === 'audio' ? (
                <Volume2 strokeWidth={2} />
              ) : (
                <FileText strokeWidth={2} />
              )}
            </span>
            <span className="ch-att-file-copy">
              <span className="ch-att-file-name">
                {row.filename ?? (row.kind === 'audio' ? 'Audio' : 'File')}
              </span>
              <span className="ch-att-file-meta">
                {meta}
                {row.fileSize ? ` · ${formatBytes(row.fileSize)}` : ''}
                {softDoc ? ' · Preview' : ''}
              </span>
            </span>
          </>
        );

        if (softDoc) {
          return (
            <button
              key={row.id}
              type="button"
              className="ch-att-file is-button"
              onClick={() => setDocViewer(row)}
              aria-label={`Open ${row.filename ?? 'document'}`}
            >
              {body}
            </button>
          );
        }

        return (
          <a
            key={row.id}
            className="ch-att-file"
            href={row.url}
            target="_blank"
            rel="noreferrer"
            download={row.filename}
          >
            {body}
          </a>
        );
      })}

      {viewerIndex !== null ? (
        <MediaLightbox
          items={lightboxItems}
          index={viewerIndex}
          onClose={() => setViewerIndex(null)}
          onIndex={setViewerIndex}
        />
      ) : null}
      <DocumentViewerModal
        attachment={docViewer}
        onClose={() => setDocViewer(null)}
      />
    </div>
  );
}
