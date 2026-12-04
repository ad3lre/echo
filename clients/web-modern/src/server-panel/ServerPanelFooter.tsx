import { UserAvatar } from '../avatars';
import { publicAsset } from '../media';
import { lookupRegisteredMember } from '../seed/memberRegistry';
import { densityAvatars, useDensity } from '../theme';
import { IconHeadphones, IconSettings } from './icons';

type ServerPanelFooterProps = {
  name: string;
  email: string;
  avatarSrc?: string;
  onOpenUserSettings?: () => void;
  onOpenVoiceSettings?: () => void;
};

/** Kept as a reusable section — off by default in the composed panel. */
export function ServerPanelFooter({
  name,
  email,
  avatarSrc,
  onOpenUserSettings,
  onOpenVoiceSettings,
}: ServerPanelFooterProps) {
  const face =
    avatarSrc ??
    lookupRegisteredMember('self')?.avatarSrc ??
    publicAsset('profile-self.jpg');
  const footerAvatar = densityAvatars(useDensity()).footer;
  return (
    <footer className="sp-footer">
      <div className="sp-footer-user">
        <UserAvatar name={name} email={email} size={footerAvatar} src={face} />
        <span className="sp-footer-name">{name}</span>
      </div>
      <div className="sp-footer-actions">
        <button
          type="button"
          className="sp-footer-btn"
          aria-label="Voice settings"
          onClick={onOpenVoiceSettings}
        >
          <IconHeadphones className="sp-icon" />
        </button>
        <button
          type="button"
          className="sp-footer-btn"
          aria-label="User settings"
          onClick={onOpenUserSettings}
        >
          <IconSettings className="sp-icon" />
        </button>
      </div>
    </footer>
  );
}
