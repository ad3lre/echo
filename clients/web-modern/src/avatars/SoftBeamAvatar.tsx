import type { CSSProperties } from 'react';

type SoftBeamAvatarProps = {
  name: string;
  size?: number;
  colors?: string[];
  square?: boolean;
  className?: string;
};

/** Tiny deterministic beam mark — no third-party Avatar interop. */
export function SoftBeamAvatar({
  name,
  size = 32,
  colors = ['#eef1f5', '#b8c4d6', '#7c9deb', '#f0a58c', '#e8c361'],
  square = false,
  className,
}: SoftBeamAvatarProps) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  const a = colors[hash % colors.length] ?? colors[0]!;
  const b = colors[(hash >> 3) % colors.length] ?? colors[1] ?? a;
  const c = colors[(hash >> 6) % colors.length] ?? colors[2] ?? b;
  const letter = (name.trim().charAt(0) || '?').toLocaleUpperCase();
  const uid = `sb-${hash.toString(36)}`;

  const style: CSSProperties = {
    width: size,
    height: size,
    borderRadius: square ? 0 : '50%',
    display: 'block',
    flexShrink: 0,
  };

  return (
    <svg
      className={className}
      style={style}
      width={size}
      height={size}
      viewBox="0 0 80 80"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-hidden
    >
      <defs>
        <linearGradient id={`${uid}-a`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={a} />
          <stop offset="100%" stopColor={b} />
        </linearGradient>
        <linearGradient id={`${uid}-b`} x1="0.2" y1="1" x2="0.8" y2="0">
          <stop offset="0%" stopColor={c} />
          <stop offset="100%" stopColor={a} />
        </linearGradient>
      </defs>
      <rect width="80" height="80" fill={`url(#${uid}-a)`} />
      <circle cx="28" cy="22" r="22" fill={`url(#${uid}-b)`} opacity="0.9" />
      <circle cx="58" cy="54" r="28" fill={b} opacity="0.55" />
      <text
        x="40"
        y="46"
        textAnchor="middle"
        dominantBaseline="middle"
        fill="rgba(20,28,40,0.72)"
        fontSize="28"
        fontWeight="700"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        {letter}
      </text>
    </svg>
  );
}
