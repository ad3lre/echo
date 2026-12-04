export type LocaleId = 'en' | 'de';

export type ChromeDict = {
  railServers: string;
  railServerList: string;
  railDirectMessages: string;
  railExplore: string;
  railAddServer: string;
  railYourProfile: string;
  phoneServers: string;
  phoneChannels: string;
  phoneChat: string;
  dualShowChannels: string;
  dualShowChat: string;
  connected: string;
  reconnecting: string;
  settingsStyle: string;
  settingsLanguage: string;
  settingsAdvanced: string;
  liveDemo: string;
  liveDemoHint: string;
  serverDownTitle: string;
  serverDownBody: string;
  serverDownRetry: string;
  welcomeBack: string;
  dismiss: string;
  passkeyContinue: string;
  passkeyWaiting: string;
  passkeySuccess: string;
  newDeviceTitle: string;
  newDeviceBody: string;
  bootBrand: string;
  bootConnecting: string;
  bootWorkspace: string;
  bootErrorTitle: string;
  bootRetry: string;
};

const en: ChromeDict = {
  railServers: 'Servers',
  railServerList: 'Server list',
  railDirectMessages: 'Direct messages',
  railExplore: 'Explore',
  railAddServer: 'Add a server',
  railYourProfile: 'Your profile',
  phoneServers: 'Servers',
  phoneChannels: 'Channels',
  phoneChat: 'Chat',
  dualShowChannels: 'Channels',
  dualShowChat: 'Chat',
  connected: 'Connected',
  reconnecting: 'Reconnecting…',
  settingsStyle: 'Style',
  settingsLanguage: 'Time & Language',
  settingsAdvanced: 'Advanced',
  liveDemo: 'Live demo',
  liveDemoHint:
    'Simulate realtime: faster typing, ping pulse, one reconnect flash.',
  serverDownTitle: 'Echo is taking a soft break',
  serverDownBody:
    'We’re refreshing the stage. Your chats will be right here when we’re back.',
  serverDownRetry: 'Try again',
  welcomeBack: 'Welcome back, {name}. Your soft shell is ready.',
  dismiss: 'Dismiss',
  passkeyContinue: 'Continue with passkey',
  passkeyWaiting: 'Touch your passkey…',
  passkeySuccess: 'Passkey verified',
  newDeviceTitle: 'New device signed in',
  newDeviceBody: 'Chrome on this machine just joined your Echo session.',
  bootBrand: 'Echo',
  bootConnecting: 'Starting Echo…',
  bootWorkspace: 'Loading your workspace…',
  bootErrorTitle: 'Couldn’t open Echo',
  bootRetry: 'Try again',
};

const de: ChromeDict = {
  railServers: 'Server',
  railServerList: 'Serverliste',
  railDirectMessages: 'Direktnachrichten',
  railExplore: 'Entdecken',
  railAddServer: 'Server hinzufügen',
  railYourProfile: 'Dein Profil',
  phoneServers: 'Server',
  phoneChannels: 'Kanäle',
  phoneChat: 'Chat',
  dualShowChannels: 'Kanäle',
  dualShowChat: 'Chat',
  connected: 'Verbunden',
  reconnecting: 'Verbindung wird wiederhergestellt…',
  settingsStyle: 'Stil',
  settingsLanguage: 'Zeit & Sprache',
  settingsAdvanced: 'Erweitert',
  liveDemo: 'Live-Demo',
  liveDemoHint:
    'Echtzeit simulieren: schneller tippen, Ping-Puls, ein Reconnect.',
  serverDownTitle: 'Echo macht eine kurze Pause',
  serverDownBody:
    'Wir frischen die Bühne auf. Deine Chats sind gleich wieder da.',
  serverDownRetry: 'Erneut versuchen',
  welcomeBack: 'Willkommen zurück, {name}. Deine Soft-Shell ist bereit.',
  dismiss: 'Schließen',
  passkeyContinue: 'Mit Passkey fortfahren',
  passkeyWaiting: 'Passkey berühren…',
  passkeySuccess: 'Passkey bestätigt',
  newDeviceTitle: 'Neues Gerät angemeldet',
  newDeviceBody:
    'Chrome auf diesem Gerät ist deiner Echo-Sitzung beigetreten (Demo).',
  bootBrand: 'Echo',
  bootConnecting: 'Echo wird gestartet…',
  bootWorkspace: 'Workspace wird geladen…',
  bootErrorTitle: 'Echo konnte nicht geöffnet werden',
  bootRetry: 'Erneut versuchen',
};

export const DICTIONARIES: Record<LocaleId, ChromeDict> = { en, de };

export function localeFromLanguage(language: string): LocaleId {
  const base = language.trim().toLowerCase().split('-')[0] ?? 'en';
  return base === 'de' ? 'de' : 'en';
}

export function formatChrome(
  template: string,
  vars: Record<string, string>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? '');
}
