export type RolePermissionKey =
  | 'viewChannels'
  | 'manageChannels'
  | 'manageRoles'
  | 'assignRoles'
  | 'selfSelectable'
  | 'viewAuditLog'
  | 'viewServerStats'
  | 'manageServer'
  | 'addExpressions'
  | 'manageExpressions'
  | 'createInvite'
  | 'changeNickname'
  | 'manageNicknames'
  | 'manageApprovals'
  | 'kickMembers'
  | 'banMembers'
  | 'timeoutMembers'
  | 'sendMessages'
  | 'readMessageHistory'
  | 'manageMessages'
  | 'sendMedia'
  | 'mentionEveryone'
  | 'mentionActive'
  | 'createPolls'
  | 'commentOnPaper'
  | 'manageTickets'
  | 'connectToVoice'
  | 'video'
  | 'muteDeafenMembers'
  | 'moveMembers'
  | 'setVoiceChannelStatus'
  | 'administrator';

export type RolePermissionGroup =
  | 'General'
  | 'Expressions'
  | 'Invites'
  | 'Profile'
  | 'Moderation'
  | 'Messaging'
  | 'Media'
  | 'Mentions'
  | 'Polls'
  | 'Paper'
  | 'Voice'
  | 'Advanced';

export type RolePermissions = Record<RolePermissionKey, boolean>;

export type RolePermissionDef = {
  key: RolePermissionKey;
  label: string;
  group: RolePermissionGroup;
};

export const ROLE_PERMISSION_DEFS: RolePermissionDef[] = [
  { key: 'viewChannels', label: 'View channels', group: 'General' },
  { key: 'manageChannels', label: 'Manage Channels', group: 'General' },
  { key: 'manageRoles', label: 'Manage Roles', group: 'General' },
  { key: 'assignRoles', label: 'Assign Roles', group: 'General' },
  { key: 'selfSelectable', label: 'Self-selectable', group: 'General' },
  { key: 'viewAuditLog', label: 'View Audit Log', group: 'General' },
  { key: 'viewServerStats', label: 'View Server Stats', group: 'General' },
  {
    key: 'manageServer',
    label: 'Manage Server (overview & branding)',
    group: 'General',
  },
  { key: 'addExpressions', label: 'Add Expressions', group: 'Expressions' },
  {
    key: 'manageExpressions',
    label: 'Manage Expressions',
    group: 'Expressions',
  },
  { key: 'createInvite', label: 'Create Invite', group: 'Invites' },
  { key: 'changeNickname', label: 'Change Nickname', group: 'Profile' },
  { key: 'manageNicknames', label: 'Manage Nicknames', group: 'Profile' },
  { key: 'manageApprovals', label: 'Manage Approvals', group: 'Moderation' },
  { key: 'kickMembers', label: 'Kick Members', group: 'Moderation' },
  { key: 'banMembers', label: 'Ban Members', group: 'Moderation' },
  { key: 'timeoutMembers', label: 'Timeout Members', group: 'Moderation' },
  { key: 'manageTickets', label: 'Manage Tickets', group: 'Moderation' },
  { key: 'sendMessages', label: 'Send Messages', group: 'Messaging' },
  {
    key: 'readMessageHistory',
    label: 'Read Message History',
    group: 'Messaging',
  },
  { key: 'manageMessages', label: 'Manage Messages', group: 'Messaging' },
  { key: 'sendMedia', label: 'Send Media', group: 'Media' },
  { key: 'mentionEveryone', label: 'Mention all roles', group: 'Mentions' },
  { key: 'mentionActive', label: 'Mention @Active', group: 'Mentions' },
  { key: 'createPolls', label: 'Create Polls', group: 'Polls' },
  { key: 'commentOnPaper', label: 'Comment on paper', group: 'Paper' },
  { key: 'connectToVoice', label: 'Connect to Voice', group: 'Voice' },
  { key: 'video', label: 'Video', group: 'Voice' },
  {
    key: 'muteDeafenMembers',
    label: 'Mute & Deafen Members',
    group: 'Voice',
  },
  { key: 'moveMembers', label: 'Move Members', group: 'Voice' },
  {
    key: 'setVoiceChannelStatus',
    label: 'Set Voice channel Status',
    group: 'Voice',
  },
  {
    key: 'administrator',
    label: 'Administrator (God Perm)',
    group: 'Advanced',
  },
];

/** Echo server-settings UI subset. */
export const ECHO_ROLE_PERMISSION_KEYS: RolePermissionKey[] = [
  'viewChannels',
  'manageChannels',
  'manageRoles',
  'assignRoles',
  'selfSelectable',
  'createInvite',
  'sendMessages',
  'commentOnPaper',
  'mentionEveryone',
  'manageMessages',
  'manageServer',
  'kickMembers',
  'banMembers',
  'timeoutMembers',
  'administrator',
  'changeNickname',
  'manageNicknames',
  'addExpressions',
  'manageExpressions',
  'manageTickets',
  'connectToVoice',
  'video',
  'muteDeafenMembers',
  'moveMembers',
];

export const ROLE_PERMISSION_GROUP_ORDER: RolePermissionGroup[] = [
  'General',
  'Expressions',
  'Invites',
  'Profile',
  'Moderation',
  'Messaging',
  'Media',
  'Mentions',
  'Polls',
  'Paper',
  'Voice',
  'Advanced',
];

export function emptyRolePermissions(fill = false): RolePermissions {
  const out = {} as RolePermissions;
  for (const def of ROLE_PERMISSION_DEFS) {
    out[def.key] = fill;
  }
  return out;
}

export function defaultMemberPermissions(): RolePermissions {
  const out = emptyRolePermissions(false);
  out.viewChannels = true;
  out.sendMessages = true;
  out.readMessageHistory = true;
  out.connectToVoice = true;
  out.changeNickname = true;
  out.createInvite = true;
  out.sendMedia = true;
  out.addExpressions = true;
  return out;
}

export function applyPermissionToggle(
  current: RolePermissions,
  key: RolePermissionKey,
  next: boolean,
): RolePermissions {
  const permissions = { ...current, [key]: next };
  if (key === 'administrator' && next) {
    for (const def of ROLE_PERMISSION_DEFS) {
      permissions[def.key] = true;
    }
    return permissions;
  }
  if (key === 'administrator' && !next) {
    return permissions;
  }
  if (next) {
    const allOn = ROLE_PERMISSION_DEFS.every(
      (def) => def.key === 'administrator' || permissions[def.key],
    );
    if (allOn) permissions.administrator = true;
  } else {
    permissions.administrator = false;
  }
  if (key === 'mentionEveryone') {
    // mentionable mirrored by caller
  }
  return permissions;
}

export function groupedEchoPermissionDefs(): Array<{
  group: RolePermissionGroup;
  defs: RolePermissionDef[];
}> {
  const allow = new Set(ECHO_ROLE_PERMISSION_KEYS);
  const byGroup = new Map<RolePermissionGroup, RolePermissionDef[]>();
  for (const def of ROLE_PERMISSION_DEFS) {
    if (!allow.has(def.key)) continue;
    const list = byGroup.get(def.group) ?? [];
    list.push(def);
    byGroup.set(def.group, list);
  }
  return ROLE_PERMISSION_GROUP_ORDER.filter((group) => byGroup.has(group)).map(
    (group) => ({ group, defs: byGroup.get(group)! }),
  );
}
