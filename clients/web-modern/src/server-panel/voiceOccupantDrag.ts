import type { DragEvent } from 'react';

export const VOICE_OCCUPANT_MIME = 'application/x-echo-voice-occupant';

export type VoiceOccupantPayload = {
  userId: string;
  fromChannelId: string;
  serverId: string;
};

export function writeVoiceOccupantDrag(
  event: DragEvent,
  payload: VoiceOccupantPayload,
): void {
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData(VOICE_OCCUPANT_MIME, JSON.stringify(payload));
  event.dataTransfer.setData('text/plain', payload.userId);
}

export function readVoiceOccupantDrag(
  event: DragEvent,
): VoiceOccupantPayload | null {
  const raw = event.dataTransfer.getData(VOICE_OCCUPANT_MIME);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as VoiceOccupantPayload;
    if (
      parsed?.userId &&
      parsed?.fromChannelId &&
      parsed?.serverId &&
      typeof parsed.userId === 'string'
    ) {
      return parsed;
    }
  } catch {
    /* ignore */
  }
  return null;
}

/** True when the drag carries a voice-occupant payload (types list is sparse mid-drag). */
export function isVoiceOccupantDrag(event: DragEvent): boolean {
  return event.dataTransfer.types.includes(VOICE_OCCUPANT_MIME);
}
