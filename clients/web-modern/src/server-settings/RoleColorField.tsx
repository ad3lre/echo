import { Moon, Sun } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  hexToHsv,
  hsvToHex,
  hsvToRgb,
  suggestLightAlternative,
} from './colorUtils';
import { ROLE_COLOR_PRESETS, type ManagedRole } from './managedRoles';
import { Switch } from './sections/shared';

const WHEEL_SIZE = 220;
const WHEEL_RING = 18;
const WHEEL_GAP = 4;

type ColorTarget = 'single' | 'dark' | 'light';

type RoleColorFieldProps = {
  role: ManagedRole;
  disabled?: boolean;
  onChange: (partial: Partial<ManagedRole>) => void;
};

function colorForTarget(role: ManagedRole, target: ColorTarget): string {
  if (target === 'dark') return role.darkColor || role.color;
  if (target === 'light') return role.lightColor || role.color;
  return role.color;
}

export function RoleColorField({
  role,
  disabled,
  onChange,
}: RoleColorFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [target, setTarget] = useState<ColorTarget>('single');
  const [hsv, setHsv] = useState(
    () => hexToHsv(role.color) ?? { h: 230, s: 0.7, v: 0.85 },
  );
  const dragRef = useRef<'sv' | 'v' | null>(null);

  const showSplit = role.roleType === 'mixed';
  const hideColor = role.roleType === 'authority';
  const activeColor = colorForTarget(role, target);

  useEffect(() => {
    const next = hexToHsv(activeColor);
    if (next) setHsv(next);
  }, [activeColor, role.id]);

  useEffect(() => {
    if (!customOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Backing store at device pixels so retina doesn't upscale a soft 220² bitmap.
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const cssSize = WHEEL_SIZE;
    const size = Math.round(cssSize * dpr);
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = size;
      canvas.height = size;
    }
    canvas.style.width = `${cssSize}px`;
    canvas.style.height = `${cssSize}px`;

    const cx = size / 2;
    const cy = size / 2;
    const ring = WHEEL_RING * dpr;
    const gap = WHEEL_GAP * dpr;
    const outerRadius = size / 2 - dpr;
    const innerRadius = outerRadius - ring - gap;
    const image = ctx.createImageData(size, size);
    const data = image.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const idx = (y * size + x) * 4;
        if (dist <= innerRadius) {
          const hue = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
          const sat = Math.min(dist / innerRadius, 1);
          const [r, g, b] = hsvToRgb(hue, sat, hsv.v);
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = 255;
        } else if (dist >= innerRadius + gap && dist <= outerRadius) {
          const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
          const value = 1 - angle / 360;
          const [r, g, b] = hsvToRgb(hsv.h, hsv.s, value);
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = 255;
        } else {
          data[idx + 3] = 0;
        }
      }
    }
    ctx.putImageData(image, 0, 0);

    const strokeMarker = (x: number, y: number, radius: number) => {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 3 * dpr;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 2 * dpr;
      ctx.stroke();
    };

    const svAngle = (hsv.h * Math.PI) / 180;
    const svDist = hsv.s * innerRadius;
    strokeMarker(
      cx + svDist * Math.cos(svAngle),
      cy + svDist * Math.sin(svAngle),
      7 * dpr,
    );

    const valueAngle = (1 - hsv.v) * 360;
    const va = (valueAngle * Math.PI) / 180;
    const vr = innerRadius + gap + ring / 2;
    strokeMarker(cx + vr * Math.cos(va), cy + vr * Math.sin(va), 6 * dpr);
  }, [customOpen, hsv.h, hsv.s, hsv.v]);

  const applyColor = (hex: string, nextTarget = target) => {
    if (role.roleType === 'visual') {
      onChange({
        color: hex,
        darkColor: hex,
        lightColor: hex,
        separateThemeColors: false,
      });
      return;
    }
    if (nextTarget === 'single') {
      onChange({
        color: hex,
        ...(role.separateThemeColors
          ? null
          : { darkColor: hex, lightColor: hex }),
      });
      return;
    }
    if (nextTarget === 'dark') onChange({ darkColor: hex });
    else onChange({ lightColor: hex });
  };

  const pickFromPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const outerRadius = cx - 1;
    const innerRadius = outerRadius - WHEEL_RING - WHEEL_GAP;
    const ringInner = innerRadius + WHEEL_GAP;
    const dx = (clientX - rect.left) * scale - cx;
    const dy = (clientY - rect.top) * scale - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;

    let mode = dragRef.current;
    if (!mode) {
      if (dist <= innerRadius) mode = 'sv';
      else if (dist >= ringInner && dist <= outerRadius) mode = 'v';
      else return;
      dragRef.current = mode;
    }

    const next =
      mode === 'sv'
        ? {
            ...hsv,
            h: angle,
            s: Math.min(dist / innerRadius, 1),
          }
        : {
            ...hsv,
            v: Math.max(0, Math.min(1, 1 - angle / 360)),
          };
    setHsv(next);
    applyColor(hsvToHex(next.h, next.s, next.v));
  };

  if (hideColor) {
    return (
      <p className="cs-hint">
        Authority roles stay unmarked — they grant power without a display
        color.
      </p>
    );
  }

  const renderSwatches = (forTarget: ColorTarget) => {
    const current = colorForTarget(role, forTarget);
    const customActive = customOpen && target === forTarget;
    return (
      <div className="ss-color-layout">
        <div className="ss-color-left">
          <button
            type="button"
            className={`ss-color-rect ss-color-rect-custom ${customActive ? 'is-active' : ''}`}
            disabled={disabled}
            title="Custom color"
            aria-pressed={customActive}
            onClick={() => {
              setTarget(forTarget);
              setCustomOpen((open) => !(open && target === forTarget));
            }}
          >
            Custom
          </button>
          <span
            className="ss-color-rect ss-color-selected"
            style={{ background: current }}
            title={current}
            aria-hidden
          />
        </div>
        <div
          className="ss-color-grid"
          role="listbox"
          aria-label="Role color presets"
        >
          {ROLE_COLOR_PRESETS.map((color) => {
            const active = current.toLowerCase() === color.toLowerCase();
            return (
              <button
                key={`${forTarget}-${color}`}
                type="button"
                role="option"
                aria-selected={active}
                aria-label={color}
                title={color}
                disabled={disabled}
                className={`ss-color-rect ss-color-swatch ${active ? 'is-active' : ''}`}
                style={{ background: color }}
                onClick={() => {
                  setTarget(forTarget);
                  setCustomOpen(false);
                  applyColor(color, forTarget);
                }}
              />
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="ss-role-color">
      {showSplit ? (
        <div className="ss-soft-toggle ss-role-split">
          <span className="ss-toggle-copy">
            <span className="ss-toggle-title">Split dark / light</span>
            <span className="ss-toggle-hint">
              Use different colors for dark and light themes.
            </span>
          </span>
          <Switch
            label="Split dark / light"
            on={role.separateThemeColors}
            disabled={disabled}
            onToggle={() => {
              const next = !role.separateThemeColors;
              if (next) {
                onChange({
                  separateThemeColors: true,
                  darkColor: role.color,
                  lightColor: suggestLightAlternative(role.color),
                });
                setTarget('dark');
              } else {
                onChange({
                  separateThemeColors: false,
                  darkColor: role.color,
                  lightColor: role.color,
                });
                setTarget('single');
              }
            }}
          />
        </div>
      ) : null}

      {role.separateThemeColors && showSplit ? (
        <>
          <p className="cs-field-label">
            <Moon size={12} aria-hidden /> Color dark
          </p>
          {renderSwatches('dark')}
          <p className="cs-field-label ss-gap-top">
            <Sun size={12} aria-hidden /> Color light
          </p>
          {renderSwatches('light')}
        </>
      ) : (
        <>
          <p className="cs-field-label">Role color</p>
          {renderSwatches('single')}
        </>
      )}

      {customOpen ? (
        <div className="ss-color-custom">
          <div className="ss-color-wheel-row">
            <canvas
              ref={canvasRef}
              className="ss-color-wheel"
              onMouseDown={(event) => {
                if (disabled) return;
                event.preventDefault();
                dragRef.current = null;
                pickFromPointer(event.clientX, event.clientY);
                const onMove = (move: MouseEvent) =>
                  pickFromPointer(move.clientX, move.clientY);
                const onUp = () => {
                  dragRef.current = null;
                  window.removeEventListener('mousemove', onMove);
                  window.removeEventListener('mouseup', onUp);
                };
                window.addEventListener('mousemove', onMove);
                window.addEventListener('mouseup', onUp);
              }}
            />
            <div className="ss-color-input-col">
              <label className="ss-color-input-label" htmlFor="ss-role-hex">
                Hex
              </label>
              <input
                id="ss-role-hex"
                className="ss-hex-input"
                value={activeColor}
                maxLength={7}
                disabled={disabled}
                spellCheck={false}
                aria-label="Hex color"
                onChange={(event) => {
                  const value = event.target.value;
                  const hsvNext = hexToHsv(value);
                  if (!hsvNext) return;
                  setHsv(hsvNext);
                  applyColor(hsvToHex(hsvNext.h, hsvNext.s, hsvNext.v));
                }}
              />
              <p className="ss-color-wheel-hint">
                Center picks hue & saturation. Outer ring sets brightness.
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
