import type { DragEvent } from 'react';

export const RAIL_DRAG_MIME = 'application/x-echo-rail-server';

export function writeRailDrag(event: DragEvent, serverId: string): void {
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData(RAIL_DRAG_MIME, serverId);
  event.dataTransfer.setData('text/plain', serverId);
}

export function readRailDrag(event: DragEvent): string | null {
  const id =
    event.dataTransfer.getData(RAIL_DRAG_MIME) ||
    event.dataTransfer.getData('text/plain');
  return id?.trim() || null;
}
