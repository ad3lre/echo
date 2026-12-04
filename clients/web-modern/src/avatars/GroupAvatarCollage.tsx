import { Users } from 'lucide-react';
import { UserAvatar } from './UserAvatar';

/** Leo-bots `GroupAvatars` collage layouts (normalized 0–1). */
const COLLAGE_LAYOUTS: Record<
  number,
  { x: number; y: number; w: number; h: number }[]
> = {
  1: [{ x: 0, y: 0, w: 1, h: 1 }],
  2: [
    { x: 0, y: 0, w: 0.5, h: 1 },
    { x: 0.5, y: 0, w: 0.5, h: 1 },
  ],
  3: [
    { x: 0, y: 0, w: 0.5, h: 1 },
    { x: 0.5, y: 0, w: 0.5, h: 0.5 },
    { x: 0.5, y: 0.5, w: 0.5, h: 0.5 },
  ],
  4: [
    { x: 0, y: 0, w: 0.5, h: 0.5 },
    { x: 0.5, y: 0, w: 0.5, h: 0.5 },
    { x: 0, y: 0.5, w: 0.5, h: 0.5 },
    { x: 0.5, y: 0.5, w: 0.5, h: 0.5 },
  ],
};

export type GroupAvatarFace = {
  id: string;
  name: string;
  email: string;
  avatarSrc?: string;
};

type GroupAvatarCollageProps = {
  faces: GroupAvatarFace[];
  size?: number;
  className?: string;
  /** Gutter color between cells — match the row / header surface. */
  gutterColor?: string;
};

/**
 * Circular group pfp collage from leo-bots modern DMs (`GroupAvatars`).
 * Up to 4 faces; gutters scale with size.
 */
export function GroupAvatarCollage({
  faces,
  size = 40,
  className,
  gutterColor = 'var(--bg-panel)',
}: GroupAvatarCollageProps) {
  const others = faces.slice(0, 4);
  const cells = COLLAGE_LAYOUTS[others.length] ?? [];
  const line = Math.max(1, Math.round(size / 28));

  return (
    <span
      className={['dm-group-collage', className].filter(Boolean).join(' ')}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {others.length === 0 ? (
        <span className="dm-group-collage-empty">
          <Users strokeWidth={2} />
        </span>
      ) : null}
      {others.map((person, index) => {
        const cell = cells[index];
        if (!cell) return null;
        const width = cell.w * size;
        const height = cell.h * size;
        const side = Math.ceil(Math.max(width, height));
        return (
          <span
            key={person.id}
            className="dm-group-collage-cell"
            style={{
              left: cell.x * size,
              top: cell.y * size,
              width,
              height,
            }}
          >
            <span
              className="dm-group-collage-face"
              style={{
                left: (width - side) / 2,
                top: (height - side) / 2,
              }}
            >
              <UserAvatar
                name={person.name}
                email={person.email}
                size={side}
                src={person.avatarSrc}
                square
              />
            </span>
          </span>
        );
      })}
      {others.length > 1 ? (
        <span
          className="dm-group-collage-gutter is-vert"
          style={{ width: line, background: gutterColor }}
        />
      ) : null}
      {others.length === 3 ? (
        <span
          className="dm-group-collage-gutter is-horiz is-half"
          style={{ height: line, background: gutterColor }}
        />
      ) : null}
      {others.length === 4 ? (
        <span
          className="dm-group-collage-gutter is-horiz"
          style={{ height: line, background: gutterColor }}
        />
      ) : null}
    </span>
  );
}
