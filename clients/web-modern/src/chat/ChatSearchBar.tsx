import {
  AtSign,
  FileText,
  Filter,
  Hash,
  Image,
  Link2,
  ListFilter,
  Music,
  Search,
  User,
  Video,
  X,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { UserAvatar } from '../avatars';
import { ChannelGlyph, lookupChannelByName } from '../channel-icons';
import { densityAvatars, useDensity } from '../theme';
import { CHAT_MEMBERS } from './demoChat';
import {
  detectActiveSearchInlineFilter,
  detectTrailingSearchInlineFilter,
  normalizeInlineFilterPrefix,
  removeInlineFilterToken,
  type ActiveSearchInlineFilter,
} from './searchInlineFilter';
import type { ChatMember } from './types';

export type SearchFilterKey = 'in' | 'from' | 'mentions' | 'has';
export type SearchHasType =
  | 'image'
  | 'gif'
  | 'link'
  | 'video'
  | 'audio'
  | 'docs';

export type SearchFilterChip = {
  key: SearchFilterKey;
  value: string;
  label: string;
};

type ChatSearchBarProps = {
  /** Server-wide search — placeholder and default scope use this name. */
  serverName: string;
  channels: string[];
  query: string;
  chips: SearchFilterChip[];
  onQueryChange: (value: string) => void;
  onAddChip: (chip: SearchFilterChip) => void;
  onRemoveChip: (key: SearchFilterKey, value?: string) => void;
  onGoToResult?: (messageId: string) => void;
  /** People available for from:/mentions: — defaults to shared demo roster. */
  members?: ChatMember[];
};

type MenuMode = 'filters' | SearchFilterKey | 'results' | null;

const HAS_OPTIONS: Array<{
  id: SearchHasType;
  label: string;
  Icon: typeof Image;
}> = [
  { id: 'image', label: 'Image', Icon: Image },
  { id: 'gif', label: 'GIF', Icon: Image },
  { id: 'link', label: 'Link', Icon: Link2 },
  { id: 'video', label: 'Video', Icon: Video },
  { id: 'audio', label: 'Audio', Icon: Music },
  { id: 'docs', label: 'Document', Icon: FileText },
];

const FILTER_OPTIONS: Array<{
  id: SearchFilterKey;
  label: string;
  hint: string;
  Icon: typeof Hash;
}> = [
  { id: 'in', label: 'in:', hint: 'Channel', Icon: Hash },
  { id: 'from', label: 'from:', hint: 'Author', Icon: User },
  { id: 'mentions', label: 'mentions:', hint: 'User', Icon: AtSign },
  { id: 'has', label: 'has:', hint: 'Attachment type', Icon: ListFilter },
];

type DemoHit = {
  /** Prefer real seed ids (`s1-general__0006`) so jump resolves in-channel. */
  id: string;
  authorId: string;
  text: string;
  time: string;
  channel: string;
  /** Attachment / media kinds for `has:` chips. */
  has?: SearchHasType[];
  /** Mentioned display names for `mentions:` chips. */
  mentions?: string[];
};

/** Demo corpus aligned with seeded channels — filters from:/in:/has:/mentions: work here. */
const DEMO_HITS: DemoHit[] = [
  {
    id: 's1-general__0006',
    authorId: 'mia',
    text: 'Warm coral wash + a little slate for the type on the summit hero.',
    time: '9:12 AM',
    channel: 'general',
  },
  {
    id: 's1-general__0001',
    authorId: 'mia',
    text: 'Pinned a softer empty-state mood for trailheads — coral wash, slate ink.',
    time: '5:02 PM',
    channel: 'general',
    has: ['image'],
  },
  {
    id: 's1-general__0011',
    authorId: 'noah',
    text: 'Cheat sheet if anyone’s formatting notes — bold, italic, spoiler, highlight.',
    time: '9:24 AM',
    channel: 'general',
    has: ['gif'],
  },
  {
    id: 's1-general__0016',
    authorId: 'ken',
    text: 'Legend review is on the calendar for the 11th. Bring sharp eyes.',
    time: '9:40 AM',
    channel: 'general',
    has: ['video'],
  },
  {
    id: 's1-general__0020',
    authorId: 'noah',
    text: 'Reference pass for the soft shell: https://chat-echo.com/ and the Figma file.',
    time: '10:24 AM',
    channel: 'general',
    has: ['link'],
  },
  {
    id: 's1-general__0010',
    authorId: 'noah',
    text: 'Map tokens exported — `--ink`, `--muted`, soft surfaces in resources.',
    time: '9:21 AM',
    channel: 'general',
  },
  {
    id: 's1-resources__0000',
    authorId: 'noah',
    text: 'Theme tokens are live: `--ink`, `--surface`, `--accent`, the lot.',
    time: '1:10 PM',
    channel: 'resources',
  },
  {
    id: 's1-resources__0002',
    authorId: 'mia',
    text: 'Event banner crops are in `/public/event-*.jpg`.',
    time: '5:02 PM',
    channel: 'resources',
    has: ['image'],
  },
  {
    id: 's1-general__0013',
    authorId: 'jonas',
    text: 'Critique hour still on in trail-sync — bring one WIP.',
    time: '9:28 AM',
    channel: 'general',
  },
  {
    id: 's1-general__0014',
    authorId: 'self',
    text: 'Joining with a trailheads empty-state question.',
    time: '9:30 AM',
    channel: 'general',
  },
  {
    id: 's4-sketchbook__0000',
    authorId: 'lea',
    text: 'Loose page: squircle vs radius on the welcome tile.',
    time: '6:20 PM',
    channel: 'sketchbook',
  },
  {
    id: 's2-beacons__0000',
    authorId: 'rio',
    text: 'Signal: soft launch post went out at low volume. No spikes yet.',
    time: '3:10 PM',
    channel: 'beacons',
    has: ['image'],
  },
  {
    id: 's2-beacons__0006',
    authorId: 'rio',
    text: '@you brunch still on? bringing the soft rail tokens either way',
    time: '9:55 AM',
    channel: 'beacons',
    mentions: ['You'],
  },
  {
    id: 's2-shipping__0002',
    authorId: 'jonas',
    text: 'We’re go. Soft rollout at 10%. Watch afterglow for noise.',
    time: '5:01 PM',
    channel: 'shipping',
  },
  {
    id: 's2-runbooks__0000',
    authorId: 'sam',
    text: 'Soft rollout checklist — see the attached markdown.',
    time: '12:05 PM',
    channel: 'runbooks',
    has: ['docs'],
  },
];

export const ECHO_FOCUS_CHANNEL_SEARCH = 'echo-modern:focus-channel-search';

function chipKeyLabel(key: SearchFilterKey): string {
  if (key === 'in') return 'in:';
  if (key === 'from') return 'from:';
  if (key === 'mentions') return 'mentions:';
  return 'has:';
}

export function ChatSearchBar({
  serverName,
  channels,
  query,
  chips,
  onQueryChange,
  onAddChip,
  onRemoveChip,
  onGoToResult,
  members = CHAT_MEMBERS,
}: ChatSearchBarProps) {
  const [menu, setMenu] = useState<MenuMode>(null);
  const [pickerQuery, setPickerQuery] = useState('');
  const [inlineFilter, setInlineFilter] =
    useState<ActiveSearchInlineFilter | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuScrollRef = useRef<HTMLDivElement>(null);
  const avatars = densityAvatars(useDensity());
  const msgAvatar = avatars.msg;
  const memberAvatar = avatars.member;
  const engaged = query.trim().length > 0 || chips.length > 0 || menu !== null;

  useEffect(() => {
    const onFocusSearch = () => {
      inputRef.current?.focus();
      if (query.trim() || chips.length > 0) setMenu('results');
    };
    window.addEventListener(ECHO_FOCUS_CHANNEL_SEARCH, onFocusSearch);
    return () =>
      window.removeEventListener(ECHO_FOCUS_CHANNEL_SEARCH, onFocusSearch);
  }, [query, chips.length]);

  const searchTextForResults = useMemo(() => {
    if (!inlineFilter) return query;
    return removeInlineFilterToken(query, inlineFilter);
  }, [query, inlineFilter]);

  useEffect(() => {
    if (!menu) return;
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setPickerQuery('');
        setInlineFilter(null);
        // After stacking filters, fall back to results when there’s something to show.
        setMenu(
          searchTextForResults.trim().length > 0 || chips.length > 0
            ? 'results'
            : null,
        );
      }
    };
    window.addEventListener('pointerdown', onPointer);
    return () => window.removeEventListener('pointerdown', onPointer);
  }, [menu, searchTextForResults, chips.length]);

  const results = useMemo(() => {
    const q = searchTextForResults.trim().toLowerCase();
    if (!q && chips.length === 0) return [];
    return DEMO_HITS.filter((hit) => {
      const author = members.find((member) => member.id === hit.authorId);
      if (
        chips.some((chip) => chip.key === 'in') &&
        !chips.some((chip) => chip.key === 'in' && chip.value === hit.channel)
      ) {
        return false;
      }
      if (chips.some((chip) => chip.key === 'from')) {
        const from = chips.find((chip) => chip.key === 'from');
        if (from && author?.name.toLowerCase() !== from.value.toLowerCase()) {
          return false;
        }
      }
      if (chips.some((chip) => chip.key === 'mentions')) {
        const mentions = chips.filter((chip) => chip.key === 'mentions');
        const ok = mentions.every((chip) => {
          const needle = chip.value.toLowerCase();
          return (
            hit.mentions?.some((name) => name.toLowerCase() === needle) ||
            hit.text.toLowerCase().includes(`@${needle}`)
          );
        });
        if (!ok) return false;
      }
      if (chips.some((chip) => chip.key === 'has')) {
        const hasChips = chips.filter((chip) => chip.key === 'has');
        const kinds = new Set(hit.has ?? []);
        const ok = hasChips.every((chip) => {
          const value = chip.value.toLowerCase();
          if (value === 'docs' || value === 'document') {
            return kinds.has('docs');
          }
          return kinds.has(value as SearchHasType);
        });
        if (!ok) return false;
      }
      if (!q) return true;
      return (
        hit.text.toLowerCase().includes(q) ||
        author?.name.toLowerCase().includes(q) ||
        hit.channel.toLowerCase().includes(q)
      );
    });
  }, [searchTextForResults, chips, members]);

  const applyInlineDetection = (value: string, caret: number) => {
    const active =
      detectActiveSearchInlineFilter(value, caret) ??
      detectTrailingSearchInlineFilter(value);
    if (active) {
      setInlineFilter(active);
      setMenu(active.mode);
      setPickerQuery(normalizeInlineFilterPrefix(active.mode, active.prefix));
      return true;
    }
    setInlineFilter(null);
    return false;
  };

  const openFilters = () => {
    setPickerQuery('');
    setInlineFilter(null);
    // From results / closed / a sub-picker: open the filter list.
    // Only toggle shut when the list is already showing.
    setMenu((current) => (current === 'filters' ? null : 'filters'));
    inputRef.current?.focus();
  };

  const openFilterMode = (key: SearchFilterKey) => {
    // Mirror Echo: insert `from:` (etc.) into the query so syntax + picker stay in sync.
    const cleaned = inlineFilter
      ? removeInlineFilterToken(query, inlineFilter)
      : query;
    const needsSpace = cleaned.length > 0 && !/\s$/.test(cleaned);
    const next = `${cleaned}${needsSpace ? ' ' : ''}${key}:`;
    onQueryChange(next);
    const active = detectTrailingSearchInlineFilter(next);
    setInlineFilter(active);
    setPickerQuery('');
    setMenu(key);
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      const pos = next.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const addChip = (key: SearchFilterKey, value: string, label: string) => {
    if (inlineFilter?.mode === key) {
      onQueryChange(removeInlineFilterToken(query, inlineFilter));
    } else {
      const trailing = detectTrailingSearchInlineFilter(query);
      if (trailing?.mode === key) {
        onQueryChange(removeInlineFilterToken(query, trailing));
      }
    }
    onAddChip({ key, value, label });
    setPickerQuery('');
    setInlineFilter(null);
    // Close the picker; click Filter again anytime to stack another.
    setMenu('results');
    inputRef.current?.focus();
  };

  /** Clear query → last chip → close menu, one step at a time. */
  const clearStep = () => {
    if (inlineFilter) {
      onQueryChange(removeInlineFilterToken(query, inlineFilter));
      setInlineFilter(null);
      setPickerQuery('');
      setMenu(
        chips.length > 0 || searchTextForResults.trim() ? 'results' : null,
      );
      return;
    }
    if (query.length > 0) {
      onQueryChange('');
      if (chips.length === 0) setMenu(null);
      return;
    }
    if (chips.length > 0) {
      const last = chips[chips.length - 1];
      if (last) onRemoveChip(last.key, last.value);
      if (chips.length <= 1) setMenu(null);
      return;
    }
    if (menu) {
      setMenu(null);
      setPickerQuery('');
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      if (menu || query.length > 0 || chips.length > 0) {
        event.preventDefault();
        clearStep();
      }
      return;
    }
    if (event.key === 'Backspace' && query.length === 0 && chips.length > 0) {
      event.preventDefault();
      clearStep();
      return;
    }

    if (menu && optionCount > 0) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((index) => Math.min(index + 1, optionCount - 1));
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((index) => Math.max(index - 1, 0));
        return;
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault();
        if (commitActiveOption()) return;
      }
    }

    if (
      event.key === 'Enter' &&
      (searchTextForResults.trim() || chips.length > 0)
    ) {
      event.preventDefault();
      setInlineFilter(null);
      setMenu('results');
    }
  };

  const activePickerNeedle = inlineFilter
    ? normalizeInlineFilterPrefix(inlineFilter.mode, inlineFilter.prefix)
    : pickerQuery;
  const pickerLower = activePickerNeedle.trim().toLowerCase();
  const channelChoices = channels.filter((name) =>
    name.toLowerCase().includes(pickerLower),
  );
  const peopleChoices = members.filter((member) =>
    member.name.toLowerCase().includes(pickerLower),
  );
  const hasChoices = HAS_OPTIONS.filter((option) =>
    option.label.toLowerCase().includes(pickerLower),
  );

  const optionCount = useMemo(() => {
    if (menu === 'filters') return FILTER_OPTIONS.length;
    if (menu === 'in') return channelChoices.length;
    if (menu === 'from' || menu === 'mentions') return peopleChoices.length;
    if (menu === 'has') return hasChoices.length;
    if (menu === 'results') return results.length;
    return 0;
  }, [
    menu,
    channelChoices.length,
    peopleChoices.length,
    hasChoices.length,
    results.length,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [menu, pickerLower, chips.length, searchTextForResults]);

  useEffect(() => {
    if (optionCount <= 0) return;
    setActiveIndex((index) => Math.min(index, optionCount - 1));
  }, [optionCount]);

  useEffect(() => {
    const root = menuScrollRef.current;
    if (!root) return;
    const active = root.querySelector<HTMLElement>(
      "[data-active-option='true']",
    );
    active?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, menu, optionCount]);

  const commitActiveOption = () => {
    if (menu === 'filters') {
      const option = FILTER_OPTIONS[activeIndex];
      if (option) openFilterMode(option.id);
      return true;
    }
    if (menu === 'in') {
      const name = channelChoices[activeIndex];
      if (name) {
        addChip('in', name, name);
        return true;
      }
    }
    if (menu === 'from' || menu === 'mentions') {
      const member = peopleChoices[activeIndex];
      if (member) {
        addChip(menu, member.name, member.name);
        return true;
      }
    }
    if (menu === 'has') {
      const option = hasChoices[activeIndex];
      if (option) {
        addChip('has', option.id, option.label);
        return true;
      }
    }
    if (menu === 'results') {
      const hit = results[activeIndex];
      if (hit) {
        onGoToResult?.(hit.id);
        setMenu(null);
        return true;
      }
    }
    return false;
  };

  return (
    <div ref={rootRef} className={`ch-search ${engaged ? 'is-engaged' : ''}`}>
      <div className="ch-search-field">
        <Search className="ch-search-icon" strokeWidth={2} aria-hidden />
        <div className="ch-search-chips">
          {chips.map((chip) => (
            <button
              key={`${chip.key}:${chip.value}`}
              type="button"
              className="ch-search-chip"
              title={`Remove ${chipKeyLabel(chip.key)}${chip.label}`}
              onClick={() => onRemoveChip(chip.key, chip.value)}
            >
              <span className="ch-search-chip-key">
                {chipKeyLabel(chip.key)}
              </span>
              <span className="ch-search-chip-value">{chip.label}</span>
            </button>
          ))}
          <input
            ref={inputRef}
            className="ch-search-input"
            type="text"
            value={query}
            placeholder={
              inlineFilter
                ? (FILTER_OPTIONS.find((row) => row.id === inlineFilter.mode)
                    ?.hint ?? 'Filter…')
                : chips.length > 0
                  ? 'Add keywords…'
                  : `Search ${serverName}`
            }
            aria-label={`Search ${serverName}`}
            onChange={(event) => {
              const value = event.target.value;
              const caret = event.target.selectionStart ?? value.length;
              onQueryChange(value);
              if (applyInlineDetection(value, caret)) return;
              if (value.trim()) setMenu('results');
              else if (menu === 'results' && chips.length === 0) setMenu(null);
            }}
            onSelect={(event) => {
              const target = event.currentTarget;
              applyInlineDetection(
                target.value,
                target.selectionStart ?? target.value.length,
              );
            }}
            onClick={(event) => {
              const target = event.currentTarget;
              applyInlineDetection(
                target.value,
                target.selectionStart ?? target.value.length,
              );
            }}
            onFocus={() => {
              const el = inputRef.current;
              if (
                el &&
                applyInlineDetection(
                  el.value,
                  el.selectionStart ?? el.value.length,
                )
              ) {
                return;
              }
              if (query.trim() || chips.length > 0) setMenu('results');
            }}
            onKeyDown={onKeyDown}
            onKeyUp={(event) => {
              const target = event.currentTarget;
              applyInlineDetection(
                target.value,
                target.selectionStart ?? target.value.length,
              );
            }}
          />
        </div>
        {query.length > 0 || chips.length > 0 ? (
          <button
            type="button"
            className="ch-search-clear"
            aria-label={
              query.length > 0
                ? 'Clear search text'
                : chips.length > 1
                  ? 'Remove last filter'
                  : 'Clear filters'
            }
            onClick={clearStep}
          >
            <X className="ch-search-clear-icon" strokeWidth={2.25} />
          </button>
        ) : null}
        <button
          type="button"
          className={`ch-search-filter-btn ${menu === 'filters' || (menu && menu !== 'results') ? 'is-on' : ''}`}
          aria-label="Add filter"
          aria-expanded={
            menu === 'filters' || (menu !== null && menu !== 'results')
          }
          onClick={openFilters}
        >
          <Filter className="ch-search-filter-icon" strokeWidth={2} />
        </button>
      </div>

      {menu === 'filters' ? (
        <div
          className="ch-search-menu"
          role="listbox"
          aria-label="Search filters"
          ref={menuScrollRef}
        >
          <div className="ch-search-menu-label">Add a filter</div>
          {FILTER_OPTIONS.map((option, index) => (
            <button
              key={option.id}
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              data-active-option={index === activeIndex ? 'true' : undefined}
              className={`ch-search-menu-row${index === activeIndex ? ' is-active' : ''}`}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => openFilterMode(option.id)}
            >
              <option.Icon className="ch-search-menu-icon" strokeWidth={2} />
              <span className="ch-search-menu-copy">
                <span className="ch-search-menu-title">{option.label}</span>
                <span className="ch-search-menu-hint">{option.hint}</span>
              </span>
            </button>
          ))}
        </div>
      ) : null}

      {menu === 'in' ||
      menu === 'from' ||
      menu === 'mentions' ||
      menu === 'has' ? (
        <div className="ch-search-menu" role="listbox">
          <div className="ch-search-menu-head">
            <button
              type="button"
              className="ch-search-back"
              onClick={() => {
                if (inlineFilter) {
                  onQueryChange(removeInlineFilterToken(query, inlineFilter));
                  setInlineFilter(null);
                }
                setPickerQuery('');
                setMenu('filters');
              }}
            >
              Filters
            </button>
            <span className="ch-search-menu-label is-inline">
              {chipKeyLabel(menu)}
            </span>
          </div>
          {!inlineFilter ? (
            <input
              className="ch-search-picker-input"
              value={pickerQuery}
              placeholder={
                menu === 'in'
                  ? 'Filter channels…'
                  : menu === 'has'
                    ? 'Filter types…'
                    : 'Filter people…'
              }
              autoFocus
              onChange={(event) => setPickerQuery(event.target.value)}
              onKeyDown={onKeyDown}
            />
          ) : null}
          <div className="ch-search-menu-scroll" ref={menuScrollRef}>
            {menu === 'in'
              ? channelChoices.map((name, index) => {
                  const entry = lookupChannelByName(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      role="option"
                      aria-selected={index === activeIndex}
                      data-active-option={
                        index === activeIndex ? 'true' : undefined
                      }
                      className={`ch-search-menu-row${index === activeIndex ? ' is-active' : ''}`}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => addChip('in', name, name)}
                    >
                      <ChannelGlyph
                        className="ch-search-menu-icon"
                        channel={{
                          name,
                          type: entry?.type ?? 'text',
                          iconKey: entry?.iconKey,
                        }}
                        size={16}
                      />
                      <span className="ch-search-menu-title">{name}</span>
                    </button>
                  );
                })
              : null}
            {menu === 'from' || menu === 'mentions'
              ? peopleChoices.map((member, index) => (
                  <button
                    key={member.id}
                    type="button"
                    role="option"
                    aria-selected={index === activeIndex}
                    data-active-option={
                      index === activeIndex ? 'true' : undefined
                    }
                    className={`ch-search-menu-row is-person${index === activeIndex ? ' is-active' : ''}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => addChip(menu, member.name, member.name)}
                  >
                    <UserAvatar
                      name={member.name}
                      email={member.email}
                      size={memberAvatar}
                      src={member.avatarSrc}
                    />
                    <span className="ch-search-menu-title">{member.name}</span>
                  </button>
                ))
              : null}
            {menu === 'has'
              ? hasChoices.map((option, index) => (
                  <button
                    key={option.id}
                    type="button"
                    role="option"
                    aria-selected={index === activeIndex}
                    data-active-option={
                      index === activeIndex ? 'true' : undefined
                    }
                    className={`ch-search-menu-row${index === activeIndex ? ' is-active' : ''}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => addChip('has', option.id, option.label)}
                  >
                    <option.Icon
                      className="ch-search-menu-icon"
                      strokeWidth={2}
                    />
                    <span className="ch-search-menu-title">{option.label}</span>
                  </button>
                ))
              : null}
          </div>
        </div>
      ) : null}

      {menu === 'results' ? (
        <div
          className="ch-search-menu is-results"
          role="listbox"
          aria-label="Search results"
        >
          <div className="ch-search-results-head">
            <h3 className="ch-search-results-title">
              {results.length === 0
                ? 'No results'
                : `${results.length} result${results.length === 1 ? '' : 's'}`}
            </h3>
            {chips.some((chip) => chip.key === 'in') ? (
              <p className="ch-search-results-scope">
                {chips
                  .filter((chip) => chip.key === 'in')
                  .map((chip) => chip.label)
                  .join(', ')}
              </p>
            ) : (
              <p className="ch-search-results-scope">{serverName}</p>
            )}
          </div>
          <div className="ch-search-menu-scroll is-hits" ref={menuScrollRef}>
            {results.length === 0 ? (
              <p className="ch-search-empty">
                Try another keyword, or add a filter to narrow it down.
              </p>
            ) : (
              results.map((hit, index) => {
                const author = members.find(
                  (member) => member.id === hit.authorId,
                );
                if (!author) return null;
                return (
                  <button
                    key={hit.id}
                    type="button"
                    role="option"
                    aria-selected={index === activeIndex}
                    data-active-option={
                      index === activeIndex ? 'true' : undefined
                    }
                    className={`ch-search-hit${index === activeIndex ? ' is-active' : ''}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => {
                      onGoToResult?.(hit.id);
                      setMenu(null);
                    }}
                  >
                    <UserAvatar
                      name={author.name}
                      email={author.email}
                      size={msgAvatar}
                      src={author.avatarSrc}
                    />
                    <span className="ch-search-hit-copy">
                      <span className="ch-search-hit-meta">
                        <span className="ch-search-hit-author">
                          {author.name}
                        </span>
                        <span className="ch-search-hit-time">{hit.time}</span>
                        <span className="ch-search-hit-chan">
                          <Hash
                            className="ch-search-hit-chan-icon"
                            strokeWidth={2.25}
                            aria-hidden
                          />
                          {hit.channel}
                        </span>
                      </span>
                      <span className="ch-search-hit-text">{hit.text}</span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
