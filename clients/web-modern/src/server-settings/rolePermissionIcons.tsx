import type { LucideIcon } from 'lucide-react';
import {
  AtSign,
  Ban,
  BarChart3,
  ClipboardList,
  Eye,
  FileText,
  Hash,
  Headphones,
  IdCard,
  ImagePlus,
  MessageSquare,
  MicOff,
  MonitorPlay,
  Move,
  Paperclip,
  Phone,
  ScrollText,
  Shield,
  ShieldAlert,
  Smile,
  Sparkles,
  Ticket,
  Timer,
  UserCheck,
  UserCog,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import type { RolePermissionKey } from './rolePermissions';

const ICONS: Record<RolePermissionKey, LucideIcon> = {
  viewChannels: Eye,
  manageChannels: Hash,
  manageRoles: Shield,
  assignRoles: UserCheck,
  selfSelectable: Sparkles,
  viewAuditLog: ScrollText,
  viewServerStats: BarChart3,
  manageServer: UserCog,
  addExpressions: Smile,
  manageExpressions: ImagePlus,
  createInvite: UserPlus,
  changeNickname: IdCard,
  manageNicknames: IdCard,
  manageApprovals: ClipboardList,
  kickMembers: UserMinus,
  banMembers: Ban,
  timeoutMembers: Timer,
  sendMessages: MessageSquare,
  readMessageHistory: FileText,
  manageMessages: FileText,
  sendMedia: Paperclip,
  mentionEveryone: AtSign,
  mentionActive: AtSign,
  createPolls: BarChart3,
  commentOnPaper: FileText,
  manageTickets: Ticket,
  connectToVoice: Phone,
  video: MonitorPlay,
  muteDeafenMembers: MicOff,
  moveMembers: Move,
  setVoiceChannelStatus: Headphones,
  administrator: ShieldAlert,
};

export function RolePermissionIcon({
  permKey,
}: {
  permKey: RolePermissionKey;
}) {
  const Icon = ICONS[permKey] ?? Shield;
  return <Icon strokeWidth={2} aria-hidden />;
}
