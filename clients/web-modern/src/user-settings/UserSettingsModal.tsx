import {
  Bell,
  CreditCard,
  FileText,
  Flag,
  Globe,
  Keyboard,
  Languages,
  Link2,
  LogOut,
  Mic,
  Puzzle,
  Settings,
  Shield,
  Sparkles,
  Sun,
  UserRound,
  Users,
  Volume2,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { DiscordMark } from '../brand/DiscordMark';
import { publicAsset } from '../media';
import {
  applyVoicePrefsToSettings,
  getVoicePrefs,
} from '../voice/voicePrefsStore';
import {
  AccessibilitySection,
  AccountSection,
  AdvancedSection,
  DataPrivacySection,
  DiscordSection,
  EchoPlusSection,
  FormattingGuideSection,
  FriendsSection,
  GoogleSection,
  KeybindsSection,
  LegalSection,
  LogOutSection,
  NotificationsSection,
  ProfileSection,
  ReportAbuseSection,
  SoundsSection,
  StyleSection,
  SubscriptionsSection,
  TimeLanguageSection,
  VoiceVideoSection,
} from './sections';
import {
  USER_SETTINGS_SECTION_COPY,
  USER_SETTINGS_SECTION_GROUPS,
  defaultUserSettings,
  type UserSettingsGroupLabel,
  type UserSettingsSection,
  type UserSettingsState,
} from './types';
import { isSettingsSectionVisibleForUser } from './visibility';
import '../channel-settings/channel-settings.css';
import '../server-settings/server-settings.css';
import './user-settings.css';

type UserSettingsModalProps = {
  open: boolean;
  initialSection?: UserSettingsSection;
  /** Demo: treat as subscribed when plan is plus/black. */
  hasActiveSubscription?: boolean;
  seed?: Partial<
    Pick<
      UserSettingsState,
      | 'displayName'
      | 'username'
      | 'email'
      | 'bio'
      | 'bannerSrc'
      | 'avatarSrc'
      | 'bannerColor'
      | 'customStatus'
    >
  >;
  value?: UserSettingsState | null;
  onClose: () => void;
  onSave: (next: UserSettingsState) => void;
  onLogOut?: () => void;
};

const SECTION_ICONS: Record<UserSettingsSection, ReactNode> = {
  Profile: <UserRound strokeWidth={2} />,
  Account: <Shield strokeWidth={2} />,
  Friends: <Users strokeWidth={2} />,
  Notifications: <Bell strokeWidth={2} />,
  Sounds: <Volume2 strokeWidth={2} />,
  'Data & Privacy': <FileText strokeWidth={2} />,
  Discord: <DiscordMark size={16} tone="blurple" />,
  Google: <Globe strokeWidth={2} />,
  Style: <Sun strokeWidth={2} />,
  Accessibility: <Settings strokeWidth={2} />,
  'Voice & Video': <Mic strokeWidth={2} />,
  Keybinds: <Keyboard strokeWidth={2} />,
  'Time & Language': <Languages strokeWidth={2} />,
  Advanced: <Puzzle strokeWidth={2} />,
  'Echo+': <Sparkles strokeWidth={2} />,
  Subscriptions: <CreditCard strokeWidth={2} />,
  'Terms & policies': <FileText strokeWidth={2} />,
  'Report abuse': <Flag strokeWidth={2} />,
  'Formatting guide': <Link2 strokeWidth={2} />,
  'Log out': <LogOut strokeWidth={2} />,
};

function groupForSection(section: UserSettingsSection): UserSettingsGroupLabel {
  for (const group of USER_SETTINGS_SECTION_GROUPS) {
    if (group.items.includes(section)) return group.label;
  }
  return 'User';
}

export function UserSettingsModal({
  open,
  initialSection = 'Profile',
  hasActiveSubscription,
  seed,
  value,
  onClose,
  onSave,
  onLogOut,
}: UserSettingsModalProps) {
  const [tab, setTab] = useState<UserSettingsSection>(initialSection);
  const [draft, setDraft] = useState<UserSettingsState | null>(null);
  const [baseline, setBaseline] = useState<UserSettingsState | null>(null);

  const visibilityUser = useMemo(
    () => ({
      hasActiveSubscription:
        hasActiveSubscription ??
        (draft?.plan === 'plus' || draft?.plan === 'black'),
    }),
    [hasActiveSubscription, draft?.plan],
  );

  const groups = useMemo(
    () =>
      USER_SETTINGS_SECTION_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) =>
          isSettingsSectionVisibleForUser(item, visibilityUser),
        ),
      })).filter((group) => group.items.length > 0),
    [visibilityUser],
  );

  useEffect(() => {
    if (!open) {
      setDraft(null);
      setBaseline(null);
      return;
    }
    const base =
      value ??
      defaultUserSettings({
        displayName: seed?.displayName,
        username: seed?.username,
        email: seed?.email,
        bio: seed?.bio,
        bannerSrc: seed?.bannerSrc ?? publicAsset('banner-echo.jpg'),
        avatarSrc: seed?.avatarSrc ?? publicAsset('profile-self.jpg'),
        bannerColor: seed?.bannerColor,
        customStatus: seed?.customStatus,
      });
    /* Prefer shared in-call / localStorage voice device prefs. */
    const next = applyVoicePrefsToSettings(base, getVoicePrefs());
    setDraft(next);
    setBaseline(next);
    if (
      next.inputDevice !== base.inputDevice ||
      next.outputDevice !== base.outputDevice ||
      next.cameraDevice !== base.cameraDevice ||
      next.echoCancellation !== base.echoCancellation ||
      next.noiseSuppression !== base.noiseSuppression ||
      next.autoGainControl !== base.autoGainControl ||
      next.useBVC !== base.useBVC
    ) {
      onSave(next);
    }

    const subscribed =
      hasActiveSubscription ?? (next.plan === 'plus' || next.plan === 'black');
    const user = { hasActiveSubscription: subscribed };
    let start = initialSection;
    if (!isSettingsSectionVisibleForUser(start, user)) {
      start = start === 'Subscriptions' ? 'Echo+' : 'Profile';
    }
    setTab(start);
    // Seed once per open — live onSave updates must not remount draft/tab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialSection]);

  useEffect(() => {
    if (!open || !draft) return;
    if (!isSettingsSectionVisibleForUser(tab, visibilityUser)) {
      setTab(tab === 'Subscriptions' ? 'Echo+' : 'Profile');
    }
  }, [open, draft, tab, visibilityUser]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !draft || !baseline) return null;

  const activeGroup = groupForSection(tab);
  const isLegal =
    tab === 'Terms & policies' ||
    tab === 'Report abuse' ||
    tab === 'Formatting guide';
  const isLogout = tab === 'Log out';

  /** Echo persists most prefs immediately via stores — no modal footer. */
  const patch = (partial: Partial<UserSettingsState>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...partial };
      setBaseline(next);
      onSave(next);
      return next;
    });
  };

  /** Profile edit mode: mutate draft without committing until Save. */
  const patchProfileDraft = (partial: Partial<UserSettingsState>) => {
    setDraft((prev) => (prev ? { ...prev, ...partial } : prev));
  };

  const commitProfile = () => {
    if (!draft) return;
    setBaseline(draft);
    onSave(draft);
  };

  const resetProfile = () => {
    if (!baseline) return;
    setDraft(baseline);
  };

  return createPortal(
    <div className="cs-root" role="presentation" onClick={onClose}>
      <div
        className="cs-modal ss-modal us-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="us-title"
        onClick={(event) => event.stopPropagation()}
      >
        <aside className="cs-sidebar">
          <p className="cs-kicker">User settings</p>
          <h2 id="us-title" className="cs-sidebar-title">
            Settings
          </h2>
          <p className="cs-sidebar-sub">Your account and app preferences</p>

          <div className="cs-nav" role="tablist" aria-label="Settings sections">
            {groups.map((group) => (
              <div
                key={group.label}
                className={`ss-nav-group ${group.label === 'Session' ? 'is-session' : ''}`}
              >
                <p
                  className={`cs-kicker ss-nav-group-label us-nav-group-label ${group.label === 'Session' ? 'is-danger' : ''}`}
                >
                  {group.label}
                </p>
                {group.items.map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={tab === id}
                    className={`cs-nav-item ${tab === id ? 'is-active' : ''} ${id === 'Log out' ? 'is-danger' : ''}`}
                    onClick={() => setTab(id)}
                  >
                    {SECTION_ICONS[id]}
                    <span>{id}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </aside>

        <div className="cs-content">
          <div className="cs-content-head us-content-head">
            <div className="us-head-copy">
              <p
                className={`us-group-kicker ${isLogout ? 'is-danger' : ''} ${isLegal ? 'is-legal' : ''}`}
                aria-hidden
              >
                {activeGroup}
              </p>
              <h3
                className={`cs-content-title us-section-title ${isLogout ? 'is-danger' : ''}`}
              >
                {tab}
              </h3>
              <p className="cs-content-desc">
                {USER_SETTINGS_SECTION_COPY[tab]}
              </p>
            </div>
            <button
              type="button"
              className="us-exit"
              aria-label="Exit"
              onClick={onClose}
            >
              Exit
            </button>
          </div>

          <div className="cs-content-body">
            {tab === 'Profile' ? (
              <ProfileSection
                draft={draft}
                baseline={baseline}
                onPatch={patchProfileDraft}
                onSave={commitProfile}
                onReset={resetProfile}
              />
            ) : null}
            {tab === 'Account' ? (
              <AccountSection draft={draft} onPatch={patch} />
            ) : null}
            {tab === 'Friends' ? (
              <FriendsSection draft={draft} onPatch={patch} />
            ) : null}
            {tab === 'Notifications' ? (
              <NotificationsSection draft={draft} onPatch={patch} />
            ) : null}
            {tab === 'Sounds' ? (
              <SoundsSection draft={draft} onPatch={patch} />
            ) : null}
            {tab === 'Data & Privacy' ? <DataPrivacySection /> : null}
            {tab === 'Discord' ? (
              <DiscordSection draft={draft} onPatch={patch} />
            ) : null}
            {tab === 'Google' ? (
              <GoogleSection draft={draft} onPatch={patch} />
            ) : null}
            {tab === 'Style' ? (
              <StyleSection draft={draft} onPatch={patch} />
            ) : null}
            {tab === 'Accessibility' ? (
              <AccessibilitySection draft={draft} onPatch={patch} />
            ) : null}
            {tab === 'Voice & Video' ? (
              <VoiceVideoSection draft={draft} onPatch={patch} />
            ) : null}
            {tab === 'Keybinds' ? (
              <KeybindsSection draft={draft} onPatch={patch} />
            ) : null}
            {tab === 'Time & Language' ? (
              <TimeLanguageSection draft={draft} onPatch={patch} />
            ) : null}
            {tab === 'Advanced' ? (
              <AdvancedSection draft={draft} onPatch={patch} />
            ) : null}
            {tab === 'Echo+' ? (
              <EchoPlusSection draft={draft} onPatch={patch} />
            ) : null}
            {tab === 'Subscriptions' ? (
              <SubscriptionsSection draft={draft} onPatch={patch} />
            ) : null}
            {tab === 'Terms & policies' ? <LegalSection /> : null}
            {tab === 'Report abuse' ? <ReportAbuseSection /> : null}
            {tab === 'Formatting guide' ? <FormattingGuideSection /> : null}
            {tab === 'Log out' ? (
              <LogOutSection
                onLogOut={() => {
                  onLogOut?.();
                  onClose();
                }}
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
