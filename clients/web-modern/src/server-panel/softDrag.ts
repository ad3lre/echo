import type { DragEvent } from 'react';

export type SoftDragKind = 'category' | 'channel';

export type SoftDragPayload = {
  kind: SoftDragKind;
  id: string;
  categoryId?: string;
};

export const SOFT_DRAG_MIME = 'application/x-echo-panel-reorder';

export type SoftDndBind = {
  enabled: boolean;
  dragging: boolean;
  dropTarget: boolean;
  onDragStart: (event: DragEvent) => void;
  onDragOver: (event: DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (event: DragEvent) => void;
  onDragEnd: () => void;
};

export function writeSoftDrag(
  event: DragEvent,
  payload: SoftDragPayload,
): void {
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData(SOFT_DRAG_MIME, JSON.stringify(payload));
  event.dataTransfer.setData('text/plain', payload.id);
}

export function readSoftDrag(event: DragEvent): SoftDragPayload | null {
  const raw =
    event.dataTransfer.getData(SOFT_DRAG_MIME) ||
    event.dataTransfer.getData('text/plain');
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SoftDragPayload;
    if (parsed?.kind === 'category' || parsed?.kind === 'channel') {
      return parsed;
    }
  } catch {
    /* plain id fallback — insufficient without kind */
  }
  return null;
}

/** Reorder `list` so `fromId` lands at the index of `toId`. */
export function moveIdBefore(
  list: string[],
  fromId: string,
  toId: string,
): string[] {
  if (fromId === toId) return list;
  const without = list.filter((id) => id !== fromId);
  const at = without.indexOf(toId);
  if (at < 0) return list;
  const next = [...without];
  next.splice(at, 0, fromId);
  return next;
}

export function orderByIds<T>(
  items: T[],
  order: string[] | undefined,
  idOf: (item: T) => string,
): T[] {
  if (!order?.length) return items;
  const byId = new Map(items.map((item) => [idOf(item), item]));
  const out: T[] = [];
  for (const id of order) {
    const hit = byId.get(id);
    if (hit) {
      out.push(hit);
      byId.delete(id);
    }
  }
  for (const rest of byId.values()) out.push(rest);
  return out;
}
