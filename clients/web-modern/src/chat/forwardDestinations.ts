import { allowDemoFallback, getLiveEchoState } from '../live';
import { SERVER_PANELS } from '../server-panel/demoData';
import { memberById } from './demoChat';

export type ForwardDmDestination = {
  channelId: string;
  label: string;
  avatarSrc?: string;
};

export type ForwardChannelDestination = {
  id: string;
  name: string;
};

export type ForwardServerDestination = {
  id: string;
  name: string;
  textChannels: ForwardChannelDestination[];
};

export type ForwardDestinations = {
  dms: ForwardDmDestination[];
  servers: ForwardServerDestination[];
};

/** Channel / DM destinations for ForwardMessageModal. */
export function buildForwardDestinations(
  excludeChannelId?: string,
): ForwardDestinations {
  const dms: ForwardDmDestination[] = [];
  const servers: ForwardServerDestination[] = [];
  const seenDm = new Set<string>();
  const panels = allowDemoFallback()
    ? Object.values(SERVER_PANELS)
    : Object.values(getLiveEchoState().panels);

  for (const panel of panels) {
    servers.push({
      id: panel.id,
      name: panel.name,
      textChannels: panel.textChannels
        .filter((channel) => channel.id !== excludeChannelId)
        .map((channel) => ({ id: channel.id, name: channel.name })),
    });

    for (const dm of panel.dms) {
      if (seenDm.has(dm.id) || dm.id === excludeChannelId) continue;
      seenDm.add(dm.id);
      const member = memberById(dm.id.replace(/^s\d+-dm-/, ''));
      dms.push({
        channelId: dm.id,
        label: dm.name,
        avatarSrc: member?.avatarSrc,
      });
    }
  }

  return {
    dms: dms.slice(0, 8),
    servers: servers.filter((server) => server.textChannels.length > 0),
  };
}

export function labelForForwardDestination(
  channelId: string,
  destinations: ForwardDestinations,
): string {
  const dm = destinations.dms.find((row) => row.channelId === channelId);
  if (dm) return `@${dm.label}`;
  for (const server of destinations.servers) {
    const channel = server.textChannels.find((row) => row.id === channelId);
    if (channel) return `#${channel.name}`;
  }
  return 'destination';
}
