import { ChevronDown, Hash, Search, Send, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { UserAvatar } from '../avatars';
import type { ForwardDestinations } from './forwardDestinations';

type ForwardMessageModalProps = {
  open: boolean;
  sourceSummary: string;
  destinations: ForwardDestinations;
  onClose: () => void;
  onSelect: (channelId: string) => void;
};

export function ForwardMessageModal({
  open,
  sourceSummary,
  destinations,
  onClose,
  onSelect,
}: ForwardMessageModalProps) {
  const titleId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setExpanded(new Set());
    setSent(false);
    queueMicrotask(() => searchRef.current?.focus());
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const dms = !q
      ? destinations.dms
      : destinations.dms.filter((dm) => dm.label.toLowerCase().includes(q));
    const servers = destinations.servers
      .map((server) => {
        const nameMatch = server.name.toLowerCase().includes(q);
        const textChannels = !q
          ? server.textChannels
          : server.textChannels.filter(
              (channel) => channel.name.toLowerCase().includes(q) || nameMatch,
            );
        return { ...server, textChannels };
      })
      .filter((server) => server.textChannels.length > 0);
    return { dms, servers };
  }, [destinations, query]);

  useEffect(() => {
    if (!open) return;
    if (!query.trim()) return;
    setExpanded(
      new Set(
        destinations.servers
          .filter((server) => server.textChannels.length > 0)
          .map((server) => server.id),
      ),
    );
  }, [open, query, destinations.servers]);

  if (!open) return null;

  const pick = (channelId: string) => {
    setSent(true);
    window.setTimeout(() => onSelect(channelId), 280);
  };

  const toggleServer = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return createPortal(
    <div className="ch-modal-root" role="presentation" onClick={onClose}>
      <div
        className="ch-modal ch-forward"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="ch-modal-head">
          <div>
            <h2 id={titleId} className="ch-modal-title">
              Forward message
            </h2>
            <p className="ch-modal-sub">{sourceSummary}</p>
          </div>
          <button
            type="button"
            className="ch-modal-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X strokeWidth={2.25} />
          </button>
        </div>

        <label className="ch-forward-search">
          <Search
            className="ch-forward-search-icon"
            strokeWidth={2}
            aria-hidden
          />
          <input
            ref={searchRef}
            className="ch-modal-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search channels and DMs"
            aria-label="Search destinations"
          />
        </label>

        <div className="ch-forward-list">
          {filtered.dms.length > 0 ? (
            <div className="ch-forward-section">
              <div className="ch-forward-section-label">Direct messages</div>
              {filtered.dms.map((dm) => (
                <button
                  key={dm.channelId}
                  type="button"
                  className="ch-forward-row"
                  disabled={sent}
                  onClick={() => pick(dm.channelId)}
                >
                  <UserAvatar
                    name={dm.label}
                    email={dm.label}
                    size={28}
                    src={dm.avatarSrc}
                  />
                  <span className="ch-forward-row-title">{dm.label}</span>
                  <Send
                    className="ch-forward-row-icon"
                    strokeWidth={2}
                    aria-hidden
                  />
                </button>
              ))}
            </div>
          ) : null}

          {filtered.servers.map((server) => {
            const isOpen = expanded.has(server.id) || !!query.trim();
            return (
              <div key={server.id} className="ch-forward-section">
                <button
                  type="button"
                  className="ch-forward-server"
                  onClick={() => toggleServer(server.id)}
                  aria-expanded={isOpen}
                >
                  <span className="ch-forward-section-label">
                    {server.name}
                  </span>
                  <ChevronDown
                    className={`ch-forward-chevron ${isOpen ? 'is-open' : ''}`}
                    strokeWidth={2.25}
                    aria-hidden
                  />
                </button>
                {isOpen
                  ? server.textChannels.map((channel) => (
                      <button
                        key={channel.id}
                        type="button"
                        className="ch-forward-row"
                        disabled={sent}
                        onClick={() => pick(channel.id)}
                      >
                        <Hash
                          className="ch-forward-hash"
                          strokeWidth={2.25}
                          aria-hidden
                        />
                        <span className="ch-forward-row-title">
                          {channel.name}
                        </span>
                        <Send
                          className="ch-forward-row-icon"
                          strokeWidth={2}
                          aria-hidden
                        />
                      </button>
                    ))
                  : null}
              </div>
            );
          })}

          {filtered.dms.length === 0 && filtered.servers.length === 0 ? (
            <p className="ch-forward-empty">No matching destinations.</p>
          ) : null}
        </div>

        {sent ? (
          <p className="ch-forward-sent" role="status">
            Forwarded
          </p>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
