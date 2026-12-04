import {
  Calendar,
  ChevronDown,
  Hash,
  Headphones,
  Home,
  MessageCircle,
  Mic,
  Plus,
  ScrollText,
  Search,
  Settings,
  type LucideIcon,
  type LucideProps,
} from 'lucide-react';

const stroke = 2;

type IconProps = LucideProps;

function wrap(Icon: LucideIcon) {
  return function SpIcon({ className, ...props }: IconProps) {
    return (
      <Icon className={className} strokeWidth={stroke} aria-hidden {...props} />
    );
  };
}

export const IconSearch = wrap(Search);
export const IconChevronDown = wrap(ChevronDown);
export const IconHome = wrap(Home);
export const IconEvents = wrap(Calendar);
export const IconRules = wrap(ScrollText);
export const IconHash = wrap(Hash);
export const IconSpeaker = wrap(Mic);
export const IconPlus = wrap(Plus);
export const IconHeadphones = wrap(Headphones);
export const IconChat = wrap(MessageCircle);
export const IconSettings = wrap(Settings);
