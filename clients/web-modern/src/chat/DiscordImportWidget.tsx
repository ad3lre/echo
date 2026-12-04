import { DiscordMark } from '../brand/DiscordMark';
import { demoDiscordSyncInfo } from '../discord-bridge';

type DiscordImportWidgetProps = {
  channelId: string;
  channelName: string;
};

/** Soft read-only Discord import strip — chrome only, no real bridge. */
export function DiscordImportWidget({
  channelId,
  channelName,
}: DiscordImportWidgetProps) {
  const info = demoDiscordSyncInfo(channelId);

  return (
    <div className="ch-discord-import" role="status">
      <span className="ch-discord-import-mark" aria-hidden>
        <DiscordMark size={18} tone="blurple" />
      </span>
      <div className="ch-discord-import-copy">
        <p className="ch-discord-import-title">Discord sync · #{channelName}</p>
        <p className="ch-discord-import-meta">
          {info.linked
            ? `${info.messageCount} mirrored · last sync ${info.lastSyncLabel}`
            : 'Bridge idle — demo chrome only'}
        </p>
      </div>
      <span className="ch-discord-import-chip">
        {info.status === 'synced' ? 'Synced' : 'Paused'}
      </span>
    </div>
  );
}
