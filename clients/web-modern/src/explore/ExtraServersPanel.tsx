import {
  ChevronDown,
  Compass,
  FolderPlus,
  MoreHorizontal,
  Pin,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type DragEvent,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
  type RefObject,
} from 'react';
import { ServerFace } from '../shell/ServerFace';
import type { RailServer } from '../shell/LeftRail';
import { readRailDrag, writeRailDrag } from '../shell/railSoftDrag';
import {
  EXTRA_SERVERS,
  formatMemberCount,
  recommendedListings,
  type ExploreListing,
} from './demoExplore';
import {
  assignServerToFolder,
  createExtraServerFolder,
  deleteExtraServerFolder,
  getExtraServersPrefs,
  placeExtraServer,
  pruneExtraServersPrefs,
  subscribeExtraServersPrefs,
  toggleExtraServerFolderCollapsed,
  toggleExtraServerSoftPin,
} from './extraServersPrefs';
import './explore.css';

type ExtraServersPanelProps = {
  servers?: readonly RailServer[];
  activeServerId?: string | null;
  onSelectServer: (id: string) => void;
  /** Move / keep a joined overflow server on the action rail. */
  onPinToRail?: (server: RailServer) => void;
  /** Servers already occupying the four action-rail slots. */
  railSlotIds?: readonly string[];
  onCreateServer?: () => void;
  onOpenListing?: (listing: ExploreListing) => void;
  onJoinListing?: (listing: ExploreListing) => void;
};

export function ExtraServersPanel({
  servers = EXTRA_SERVERS,
  activeServerId = null,
  onSelectServer,
  onPinToRail,
  railSlotIds = [],
  onCreateServer,
  onOpenListing,
  onJoinListing,
}: ExtraServersPanelProps) {
  const [query, setQuery] = useState('');
  const [folderDraft, setFolderDraft] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [menu, setMenu] = useState<{
    kind: 'server' | 'folder';
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const skipClickRef = useRef(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropOnRow, setDropOnRow] = useState<string | null>(null);
  const [dropOnFolder, setDropOnFolder] = useState<string | null>(null);
  const prefs = useSyncExternalStore(
    subscribeExtraServersPrefs,
    getExtraServersPrefs,
    getExtraServersPrefs,
  );
  const recommended = useMemo(() => recommendedListings(), []);

  useEffect(() => {
    pruneExtraServersPrefs(new Set(servers.map((row) => row.id)));
  }, [servers]);

  useEffect(() => {
    if (!menu) return;
    const close = (event: MouseEvent) => {
      if (menuRef.current?.contains(event.target as Node)) return;
      setMenu(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenu(null);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [menu]);

  const openMenu = (
    kind: 'server' | 'folder',
    id: string,
    event: ReactMouseEvent<HTMLButtonElement>,
  ) => {
    event.stopPropagation();
    const rect = event.currentTarget.getBoundingClientRect();
    setMenu((current) =>
      current?.kind === kind && current.id === id
        ? null
        : { kind, id, x: rect.right, y: rect.bottom + 6 },
    );
  };

  const serverById = useMemo(() => {
    const map = new Map<string, RailServer>();
    for (const row of servers) map.set(row.id, row);
    return map;
  }, [servers]);

  const needle = query.trim().toLowerCase();

  const matchesServer = (server: RailServer) =>
    !needle || server.name.toLowerCase().includes(needle);

  const filteredRecommended = useMemo(() => {
    if (!needle) return recommended;
    return recommended.filter(
      (row) =>
        row.name.toLowerCase().includes(needle) ||
        row.blurb.toLowerCase().includes(needle) ||
        row.tags.some((tag) => tag.includes(needle)),
    );
  }, [recommended, needle]);

  const folderMemberIds = useMemo(() => {
    const ids = new Set<string>();
    for (const folder of prefs.folders) {
      for (const id of folder.serverIds) ids.add(id);
    }
    return ids;
  }, [prefs.folders]);

  const softPinned = useMemo(() => {
    return prefs.pinnedIds
      .map((id) => serverById.get(id))
      .filter((row): row is RailServer => Boolean(row))
      .filter(matchesServer);
  }, [prefs.pinnedIds, serverById, needle]);

  const unfoldered = useMemo(() => {
    const rows = servers.filter(
      (server) => !folderMemberIds.has(server.id) && matchesServer(server),
    );
    const rank = new Map(prefs.looseOrder.map((id, index) => [id, index]));
    return [...rows].sort((a, b) => {
      const ar = rank.get(a.id);
      const br = rank.get(b.id);
      if (ar == null && br == null) return 0;
      if (ar == null) return 1;
      if (br == null) return -1;
      return ar - br;
    });
  }, [servers, folderMemberIds, needle, prefs.looseOrder]);

  const folders = useMemo(() => {
    return prefs.folders
      .map((folder) => ({
        ...folder,
        servers: folder.serverIds
          .map((id) => serverById.get(id))
          .filter((row): row is RailServer => Boolean(row))
          .filter(matchesServer),
      }))
      .filter((folder) => !needle || folder.servers.length > 0);
  }, [prefs.folders, serverById, needle]);

  const heroRec = filteredRecommended[0] ?? null;
  const restRec = filteredRecommended.slice(1, 4);

  const submitFolder = (event: FormEvent) => {
    event.preventDefault();
    const created = createExtraServerFolder(folderName);
    if (!created) return;
    setFolderName('');
    setFolderDraft(false);
  };

  const canDrag = !needle;

  const insertBefore = (ids: string[], fromId: string, beforeId: string) => {
    const without = ids.filter((id) => id !== fromId);
    const at = without.indexOf(beforeId);
    if (at < 0) return [...without, fromId];
    without.splice(at, 0, fromId);
    return without;
  };

  const renderJoinedRow = (server: RailServer, folderId: string | null) => {
    const active = activeServerId === server.id;
    const menuOpen = menu?.kind === 'server' && menu.id === server.id;
    const isDragging = draggingId === server.id;
    const isDrop = dropOnRow === server.id && draggingId !== server.id;
    return (
      <li key={server.id}>
        <div
          className={`esp-widget${active ? ' is-active' : ''}${
            canDrag ? ' is-reorderable' : ''
          }${isDragging ? ' is-dragging' : ''}${isDrop ? ' is-drop-target' : ''}`}
          draggable={canDrag}
          onDragStart={(event: DragEvent<HTMLDivElement>) => {
            if (!canDrag) return;
            writeRailDrag(event, server.id);
            setDraggingId(server.id);
            setDropOnRow(null);
            setDropOnFolder(null);
          }}
          onDragOver={(event: DragEvent<HTMLDivElement>) => {
            if (!draggingId || draggingId === server.id) return;
            event.preventDefault();
            event.stopPropagation();
            event.dataTransfer.dropEffect = 'move';
            setDropOnRow(server.id);
            setDropOnFolder(null);
          }}
          onDragLeave={() => {
            setDropOnRow((id) => (id === server.id ? null : id));
          }}
          onDrop={(event: DragEvent<HTMLDivElement>) => {
            event.preventDefault();
            event.stopPropagation();
            const fromId = readRailDrag(event) || draggingId;
            setDraggingId(null);
            setDropOnRow(null);
            setDropOnFolder(null);
            if (!fromId || fromId === server.id) return;
            const list = (
              folderId
                ? (folders.find((folder) => folder.id === folderId)?.servers ??
                  [])
                : unfoldered
            ).map((row) => row.id);
            placeExtraServer(
              fromId,
              folderId,
              insertBefore(list, fromId, server.id),
            );
            skipClickRef.current = true;
          }}
          onDragEnd={() => {
            setDraggingId(null);
            setDropOnRow(null);
            setDropOnFolder(null);
          }}
        >
          <button
            type="button"
            className="esp-row-main"
            aria-current={active ? 'true' : undefined}
            onClick={() => {
              if (skipClickRef.current) {
                skipClickRef.current = false;
                return;
              }
              onSelectServer(server.id);
            }}
          >
            <ServerFace
              className="esp-face"
              name={server.name}
              src={server.src}
              size={52}
            />
            <span className="esp-copy">
              <span className="esp-name">{server.name}</span>
              <span className="esp-meta">Open server</span>
            </span>
          </button>
          <button
            type="button"
            className={`esp-more${menuOpen ? ' is-open' : ''}`}
            aria-label={`${server.name} actions`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => openMenu('server', server.id, event)}
          >
            <MoreHorizontal strokeWidth={2.25} aria-hidden />
          </button>
        </div>
      </li>
    );
  };

  return (
    <aside className="esp" aria-label="Other servers">
      <header className="esp-head">
        <div className="esp-head-copy">
          <h2 className="esp-title">Other servers</h2>
          <p className="esp-sub">Overflow joins, soft folders, and picks.</p>
        </div>
        <label className="esp-search">
          <Search strokeWidth={2} aria-hidden />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
            aria-label="Search other servers"
          />
        </label>
      </header>

      <div className="esp-scroll">
        {softPinned.length > 0 ? (
          <section className="esp-pinned" aria-label="Pinned">
            <h3 className="esp-section-title">Pinned</h3>
            <ul className="esp-pin-strip">
              {softPinned.map((server) => {
                const active = activeServerId === server.id;
                return (
                  <li key={server.id}>
                    <button
                      type="button"
                      className={`esp-pin-face${active ? ' is-active' : ''}`}
                      aria-current={active ? 'true' : undefined}
                      aria-label={server.name}
                      title={server.name}
                      onClick={() => onSelectServer(server.id)}
                    >
                      <ServerFace
                        className="esp-pin-img"
                        name={server.name}
                        src={server.src}
                        size={40}
                      />
                      <span className="esp-pin-name">{server.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <section className="esp-section" aria-label="Joined">
          <div className="esp-section-bar">
            <h3 className="esp-section-title">Joined</h3>
            <button
              type="button"
              className="esp-section-action"
              onClick={() => {
                setFolderDraft((open) => !open);
                setFolderName('');
              }}
            >
              <FolderPlus strokeWidth={2.25} aria-hidden />
              Folder
            </button>
          </div>

          {folderDraft ? (
            <form className="esp-folder-form" onSubmit={submitFolder}>
              <input
                value={folderName}
                onChange={(event) => setFolderName(event.target.value)}
                placeholder="Folder name"
                aria-label="New folder name"
                autoFocus
              />
              <button
                type="submit"
                className="esp-folder-save"
                disabled={!folderName.trim()}
              >
                Add
              </button>
            </form>
          ) : null}

          {folders.length === 0 && unfoldered.length === 0 ? (
            <p className="esp-empty">No matches.</p>
          ) : (
            <>
              {folders.map((folder) => {
                const collapsed = prefs.collapsedIds.includes(folder.id);
                const folderDrop = dropOnFolder === folder.id;
                return (
                  <div
                    key={folder.id}
                    className={`esp-folder${folderDrop ? ' is-drop-target' : ''}`}
                    onDragOver={(event: DragEvent<HTMLDivElement>) => {
                      if (!draggingId) return;
                      event.preventDefault();
                      event.dataTransfer.dropEffect = 'move';
                      setDropOnFolder(folder.id);
                    }}
                    onDragLeave={(event: DragEvent<HTMLDivElement>) => {
                      if (
                        event.currentTarget.contains(
                          event.relatedTarget as Node,
                        )
                      ) {
                        return;
                      }
                      setDropOnFolder((id) => (id === folder.id ? null : id));
                    }}
                    onDrop={(event: DragEvent<HTMLDivElement>) => {
                      event.preventDefault();
                      const fromId = readRailDrag(event) || draggingId;
                      setDraggingId(null);
                      setDropOnRow(null);
                      setDropOnFolder(null);
                      if (!fromId) return;
                      const ids = folder.servers
                        .map((row) => row.id)
                        .filter((id) => id !== fromId);
                      placeExtraServer(fromId, folder.id, [...ids, fromId]);
                      if (collapsed)
                        toggleExtraServerFolderCollapsed(folder.id);
                    }}
                  >
                    <div className="esp-folder-head">
                      <button
                        type="button"
                        className={`esp-folder-toggle${collapsed ? ' is-collapsed' : ''}`}
                        aria-expanded={!collapsed}
                        onClick={() =>
                          toggleExtraServerFolderCollapsed(folder.id)
                        }
                      >
                        <ChevronDown strokeWidth={2.25} aria-hidden />
                        <span className="esp-folder-name">{folder.name}</span>
                        <span className="esp-folder-count">
                          {folder.servers.length}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={`esp-more${
                          menu?.kind === 'folder' && menu.id === folder.id
                            ? ' is-open'
                            : ''
                        }`}
                        aria-label={`${folder.name} actions`}
                        aria-haspopup="menu"
                        aria-expanded={
                          menu?.kind === 'folder' && menu.id === folder.id
                        }
                        onMouseDown={(event) => event.stopPropagation()}
                        onClick={(event) =>
                          openMenu('folder', folder.id, event)
                        }
                      >
                        <MoreHorizontal strokeWidth={2.25} aria-hidden />
                      </button>
                    </div>
                    {!collapsed ? (
                      folder.servers.length === 0 ? (
                        <p className="esp-empty esp-folder-empty">
                          Empty — move a server in.
                        </p>
                      ) : (
                        <ul className="esp-list">
                          {folder.servers.map((server) =>
                            renderJoinedRow(server, folder.id),
                          )}
                        </ul>
                      )
                    ) : null}
                  </div>
                );
              })}

              {unfoldered.length > 0 ? (
                <ul className="esp-list">
                  {folders.length > 0 ? (
                    <li className="esp-ungrouped-label" aria-hidden>
                      Ungrouped
                    </li>
                  ) : null}
                  {unfoldered.map((server) => renderJoinedRow(server, null))}
                </ul>
              ) : null}
            </>
          )}
        </section>

        <section
          className="esp-section esp-rec-section"
          aria-label="Recommended"
        >
          <h3 className="esp-section-title">Recommended</h3>
          {filteredRecommended.length === 0 ? (
            <p className="esp-empty">No matches.</p>
          ) : (
            <div className="esp-rec-stack">
              {heroRec ? (
                <article className="esp-rec-hero">
                  <button
                    type="button"
                    className="esp-rec-hero-main"
                    onClick={() => onOpenListing?.(heroRec)}
                  >
                    <ServerFace
                      className="esp-rec-hero-face"
                      name={heroRec.name}
                      src={heroRec.iconSrc}
                      size={56}
                    />
                    <span className="esp-copy">
                      <span className="esp-rec-kicker">Worth a look</span>
                      <span className="esp-name">{heroRec.name}</span>
                      <span className="esp-meta">
                        <Users strokeWidth={2} aria-hidden />
                        {formatMemberCount(heroRec.memberCount)}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="esp-join"
                    onClick={() => onJoinListing?.(heroRec)}
                  >
                    Join
                  </button>
                </article>
              ) : null}

              {restRec.length > 0 ? (
                <ul className="esp-list esp-rec-list">
                  {restRec.map((listing) => (
                    <li key={listing.id}>
                      <div className="esp-widget is-rec is-compact">
                        <button
                          type="button"
                          className="esp-row-main"
                          onClick={() => onOpenListing?.(listing)}
                        >
                          <ServerFace
                            className="esp-face is-sm"
                            name={listing.name}
                            src={listing.iconSrc}
                            size={40}
                          />
                          <span className="esp-copy">
                            <span className="esp-name">{listing.name}</span>
                            <span className="esp-meta">
                              <Users strokeWidth={2} aria-hidden />
                              {formatMemberCount(listing.memberCount)}
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          className="esp-join is-quiet"
                          onClick={() => onJoinListing?.(listing)}
                        >
                          Join
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          )}
        </section>

        <div className="esp-actions">
          <button type="button" className="esp-action" onClick={onCreateServer}>
            <Plus strokeWidth={2.25} aria-hidden />
            Create server
          </button>
          <p className="esp-foot">
            <Compass strokeWidth={2} aria-hidden />
            Browse more on the right
          </p>
        </div>
      </div>

      {menu?.kind === 'server' ? (
        <ServerRowMenu
          menuRef={menuRef}
          x={menu.x}
          y={menu.y}
          server={serverById.get(menu.id) ?? null}
          pinned={prefs.pinnedIds.includes(menu.id)}
          onRail={railSlotIds.includes(menu.id)}
          folders={prefs.folders}
          onPinToRail={onPinToRail}
          onClose={() => setMenu(null)}
        />
      ) : null}
      {menu?.kind === 'folder' ? (
        <div
          ref={menuRef}
          className="esp-menu"
          style={{ left: menu.x, top: menu.y }}
          role="menu"
        >
          <button
            type="button"
            className="esp-menu-item is-danger"
            role="menuitem"
            onClick={() => {
              deleteExtraServerFolder(menu.id);
              setMenu(null);
            }}
          >
            <Trash2 strokeWidth={2} aria-hidden />
            Remove folder
          </button>
        </div>
      ) : null}
    </aside>
  );
}

function ServerRowMenu({
  menuRef,
  x,
  y,
  server,
  pinned,
  onRail,
  folders,
  onPinToRail,
  onClose,
}: {
  menuRef: RefObject<HTMLDivElement | null>;
  x: number;
  y: number;
  server: RailServer | null;
  pinned: boolean;
  onRail: boolean;
  folders: readonly { id: string; name: string }[];
  onPinToRail?: (server: RailServer) => void;
  onClose: () => void;
}) {
  if (!server) return null;
  return (
    <div
      ref={menuRef}
      className="esp-menu"
      style={{ left: x, top: y }}
      role="menu"
    >
      <button
        type="button"
        className="esp-menu-item"
        role="menuitem"
        onClick={() => {
          toggleExtraServerSoftPin(server.id);
          onClose();
        }}
      >
        <Pin strokeWidth={2} aria-hidden />
        {pinned ? 'Unpin from strip' : 'Pin to strip'}
      </button>
      {onPinToRail ? (
        <button
          type="button"
          className="esp-menu-item"
          role="menuitem"
          onClick={() => {
            onPinToRail(server);
            onClose();
          }}
        >
          <Pin strokeWidth={2} aria-hidden />
          {onRail ? 'Unpin from action rail' : 'Pin to action rail'}
        </button>
      ) : null}
      {folders.length > 0 ? (
        <>
          <p className="esp-menu-label">Move to folder</p>
          <button
            type="button"
            className="esp-menu-item"
            role="menuitem"
            onClick={() => {
              assignServerToFolder(server.id, null);
              onClose();
            }}
          >
            Ungrouped
          </button>
          {folders.map((folder) => (
            <button
              key={folder.id}
              type="button"
              className="esp-menu-item"
              role="menuitem"
              onClick={() => {
                assignServerToFolder(server.id, folder.id);
                onClose();
              }}
            >
              {folder.name}
            </button>
          ))}
        </>
      ) : null}
    </div>
  );
}
