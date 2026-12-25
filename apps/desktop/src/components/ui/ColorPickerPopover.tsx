import React from 'react';
import { Pipette, Plus, X } from 'lucide-react';
import { Color, colorToHex, hexToColor, Paint } from '../../types/studio';

export interface ColorVarOption {
  id: string;
  name: string;
  hex: string;
}

interface ColorPickerPopoverProps {
  anchorRect: DOMRect;
  paint: Paint;
  pageColors: string[];
  colorVars?: ColorVarOption[];
  onChangePaint: (next: Paint) => void;
  onBindVariable?: (varId: string | null) => void;
  onCreateVariable?: (hex: string) => void;
  onClose: () => void;
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d > 1e-6) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  const s = max <= 1e-6 ? 0 : d / max;
  return [h * 360, s, max];
}

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const hh = ((h % 360) + 360) % 360 / 60;
  const i = Math.floor(hh);
  const f = hh - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  switch (i % 6) {
    case 0: return [v, t, p];
    case 1: return [q, v, p];
    case 2: return [p, v, t];
    case 3: return [p, q, v];
    case 4: return [t, p, v];
    default: return [v, p, q];
  }
}

export const ColorPickerPopover: React.FC<ColorPickerPopoverProps> = ({
  anchorRect,
  paint,
  pageColors,
  colorVars = [],
  onChangePaint,
  onBindVariable,
  onCreateVariable,
  onClose,
}) => {
  const [tab, setTab] = React.useState<'custom' | 'libraries'>('custom');
  const [format, setFormat] = React.useState<'HEX' | 'RGB' | 'HSL'>('HEX');

  const activeColor: Color = React.useMemo(() => {
    if (paint.type === 'SOLID') return paint.color;
    if (paint.type === 'LINEAR_GRADIENT' || paint.type === 'RADIAL_GRADIENT') {
      return paint.stops[0]?.color ?? { r: 0.05, g: 0.6, b: 1, a: 1 };
    }
    return { r: 0.05, g: 0.6, b: 1, a: 1 };
  }, [paint]);

  const [hsv, setHsv] = React.useState<[number, number, number]>(() =>
    rgbToHsv(activeColor.r, activeColor.g, activeColor.b),
  );
  const [hexDraft, setHexDraft] = React.useState(() => colorToHex(activeColor).replace('#', ''));
  const svRef = React.useRef<HTMLDivElement>(null);
  const hueRef = React.useRef<HTMLDivElement>(null);
  const alphaRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setHexDraft(colorToHex(activeColor).replace('#', ''));
    const nextHsv = rgbToHsv(activeColor.r, activeColor.g, activeColor.b);
    setHsv((prev) => [nextHsv[1] < 0.001 ? prev[0] : nextHsv[0], nextHsv[1], nextHsv[2]]);
  }, [activeColor]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const emitColor = (nextColor: Color) => {
    if (paint.type === 'SOLID') {
      onChangePaint({ ...paint, color: nextColor, variable_id: null });
    } else if (paint.type === 'LINEAR_GRADIENT' || paint.type === 'RADIAL_GRADIENT') {
      const stops = paint.stops.map((st, idx) => (idx === 0 ? { ...st, color: nextColor } : st));
      onChangePaint({ ...paint, stops });
    }
  };

  const applyHsv = (h: number, s: number, v: number, a = activeColor.a) => {
    setHsv([h, s, v]);
    const [r, g, b] = hsvToRgb(h, s, v);
    emitColor({ r, g, b, a });
  };

  const startDrag = (
    e: React.PointerEvent,
    el: HTMLDivElement | null,
    onMove: (nx: number, ny: number) => void,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!el) return;
    const handle = (ev: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
      const ny = Math.max(0, Math.min(1, (ev.clientY - rect.top) / Math.max(1, rect.height)));
      onMove(nx, ny);
    };
    handle(e.nativeEvent);
    const up = () => {
      window.removeEventListener('pointermove', handle);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', handle);
    window.addEventListener('pointerup', up);
  };

  const left = Math.max(12, Math.min(anchorRect.left - 256, window.innerWidth - 260));
  const top = Math.max(12, Math.min(anchorRect.top - 40, window.innerHeight - 430));
  const [hue, sat, val] = hsv;
  const hueHex = (() => {
    const [r, g, b] = hsvToRgb(hue, 1, 1);
    return colorToHex({ r, g, b, a: 1 });
  })();
  const currentHex = colorToHex(activeColor);

  const r255 = Math.round(activeColor.r * 255);
  const g255 = Math.round(activeColor.g * 255);
  const b255 = Math.round(activeColor.b * 255);

  const handleEyeDropper = async () => {
    const win = window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } };
    if (win.EyeDropper) {
      try {
        const res = await new win.EyeDropper().open();
        emitColor(hexToColor(res.sRGBHex, activeColor.a));
      } catch {
        // canceled
      }
    }
  };

  return (
    <div
      className="color-picker-popover"
      role="dialog"
      aria-label="Color Picker"
      style={{ left, top }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Header Tabs */}
      <div className="cp-header">
        <div className="cp-tabs">
          <button
            type="button"
            className={`cp-tab${tab === 'custom' ? ' active' : ''}`}
            onClick={() => setTab('custom')}
          >
            Custom
          </button>
          <button
            type="button"
            className={`cp-tab${tab === 'libraries' ? ' active' : ''}`}
            onClick={() => setTab('libraries')}
          >
            Libraries
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {onCreateVariable && (
            <button
              type="button"
              className="icon-btn"
              title="Create color variable"
              onClick={() => onCreateVariable(currentHex)}
            >
              <Plus size={13} />
            </button>
          )}
          <button type="button" className="icon-btn" title="Close" onClick={onClose}>
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Paint Type Strip */}
      <div className="cp-mode-strip">
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button
            type="button"
            className={`icon-btn${paint.type === 'SOLID' ? ' active' : ''}`}
            title="Solid fill"
            onClick={() =>
              onChangePaint({ type: 'SOLID', color: activeColor, visible: paint.visible !== false })
            }
          >
            <span
              style={{
                width: 12,
                height: 12,
                borderRadius: 2,
                background: 'currentColor',
                display: 'inline-block',
              }}
            />
          </button>
          <button
            type="button"
            className={`icon-btn${paint.type === 'LINEAR_GRADIENT' ? ' active' : ''}`}
            title="Linear gradient"
            onClick={() =>
              onChangePaint({
                type: 'LINEAR_GRADIENT',
                start: [0, 0],
                end: [1, 1],
                stops: [
                  { offset: 0, color: activeColor },
                  { offset: 1, color: { ...activeColor, a: 0.2 } },
                ],
                visible: paint.visible !== false,
              })
            }
          >
            <span
              style={{
                width: 12,
                height: 12,
                borderRadius: 2,
                background: 'linear-gradient(135deg, currentColor, transparent)',
                border: '1px solid currentColor',
                display: 'inline-block',
              }}
            />
          </button>
          <button
            type="button"
            className={`icon-btn${paint.type === 'RADIAL_GRADIENT' ? ' active' : ''}`}
            title="Radial gradient"
            onClick={() =>
              onChangePaint({
                type: 'RADIAL_GRADIENT',
                center: [0.5, 0.5],
                radius: 0.7,
                stops: [
                  { offset: 0, color: activeColor },
                  { offset: 1, color: { ...activeColor, a: 0.2 } },
                ],
                visible: paint.visible !== false,
              })
            }
          >
            <span
              style={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                background: 'radial-gradient(circle, currentColor, transparent)',
                border: '1px solid currentColor',
                display: 'inline-block',
              }}
            />
          </button>
        </div>
        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
          {paint.type === 'SOLID' ? 'Solid' : paint.type === 'LINEAR_GRADIENT' ? 'Linear' : 'Radial'}
        </span>
      </div>

      {tab === 'libraries' ? (
        <div style={{ padding: 10, maxHeight: 290, overflowY: 'auto' }}>
          {colorVars.length === 0 ? (
            <div style={{ fontSize: 11, color: 'var(--text-muted)', padding: '12px 4px' }}>
              No color variables in this file yet. Click + above to save {currentHex} as a variable.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {colorVars.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className="icon-btn"
                  style={{ width: '100%', justifyContent: 'space-between', height: 28, padding: '0 8px' }}
                  onClick={() => {
                    onChangePaint({
                      type: 'SOLID',
                      color: hexToColor(v.hex, activeColor.a),
                      variable_id: v.id,
                      visible: paint.visible !== false,
                    });
                    onBindVariable?.(v.id);
                    onClose();
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: 3,
                        background: v.hex,
                        border: '1px solid var(--border-strong)',
                      }}
                    />
                    <span>{v.name}</span>
                  </span>
                  <span className="statusbar-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    {v.hex}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* 2D Saturation / Value Square */}
          <div
            ref={svRef}
            className="cp-sv-square"
            style={{ backgroundColor: hueHex }}
            onPointerDown={(e) =>
              startDrag(e, svRef.current, (nx, ny) => applyHsv(hue, nx, 1 - ny))
            }
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(to right, #ffffff, rgba(255,255,255,0))',
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(to bottom, rgba(0,0,0,0), #000000)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: `${sat * 100}%`,
                top: `${(1 - val) * 100}%`,
                width: 12,
                height: 12,
                borderRadius: '50%',
                border: '2.5px solid #ffffff',
                boxShadow: '0 0 0 1px rgba(0,0,0,0.45)',
                transform: 'translate(-50%, -50%)',
                pointerEvents: 'none',
              }}
            />
          </div>

          {/* Eyedropper + Hue + Alpha sliders */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="icon-btn"
              title="Eyedropper"
              onClick={() => void handleEyeDropper()}
            >
              <Pipette size={14} />
            </button>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div
                ref={hueRef}
                className="cp-slider-track"
                style={{
                  background:
                    'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
                }}
                onPointerDown={(e) =>
                  startDrag(e, hueRef.current, (nx) => applyHsv(nx * 360, sat, val))
                }
              >
                <div className="cp-slider-thumb" style={{ left: `${(hue / 360) * 100}%`, background: hueHex }} />
              </div>
              <div
                ref={alphaRef}
                className="cp-slider-track"
                style={{
                  backgroundImage: `linear-gradient(to right, transparent, ${currentHex}), repeating-conic-gradient(#808080 0% 25%, #cccccc 0% 50%)`,
                  backgroundSize: '100% 100%, 8px 8px',
                }}
                onPointerDown={(e) =>
                  startDrag(e, alphaRef.current, (nx) => applyHsv(hue, sat, val, Math.round(nx * 100) / 100))
                }
              >
                <div
                  className="cp-slider-thumb"
                  style={{ left: `${activeColor.a * 100}%`, background: currentHex }}
                />
              </div>
            </div>
          </div>

          {/* Format + Value + Opacity row */}
          <div style={{ display: 'grid', gridTemplateColumns: '64px minmax(0, 1fr) 54px', gap: 6 }}>
            <select
              className="field-select"
              value={format}
              onChange={(e) => setFormat(e.target.value as 'HEX' | 'RGB' | 'HSL')}
            >
              <option value="HEX">Hex</option>
              <option value="RGB">RGB</option>
              <option value="HSL">HSL</option>
            </select>
            {format === 'HEX' ? (
              <div className="field-box">
                <input
                  className="field-input"
                  value={hexDraft}
                  onChange={(e) => {
                    const clean = e.target.value.toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 6);
                    setHexDraft(clean);
                    if (clean.length === 6) {
                      emitColor(hexToColor(`#${clean}`, activeColor.a));
                    }
                  }}
                />
              </div>
            ) : (
              <div className="field-box">
                <input
                  readOnly
                  className="field-input"
                  value={
                    format === 'RGB'
                      ? `${r255}, ${g255}, ${b255}`
                      : `${Math.round(hue)}°, ${Math.round(sat * 100)}%, ${Math.round(val * 100)}%`
                  }
                />
              </div>
            )}
            <div className="field-box">
              <input
                className="field-input"
                type="number"
                min={0}
                max={100}
                value={Math.round(activeColor.a * 100)}
                onChange={(e) => {
                  const pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                  emitColor({ ...activeColor, a: pct / 100 });
                }}
              />
              <span className="field-label" style={{ cursor: 'default' }}>%</span>
            </div>
          </div>

          {/* Document Swatches ("On this page") */}
          {pageColors.length > 0 && (
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 8 }}>
              <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginBottom: 6 }}>
                On this page
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {pageColors.slice(0, 18).map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    title={sw}
                    onClick={() => emitColor(hexToColor(sw, activeColor.a))}
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 4,
                      background: sw,
                      border:
                        sw.toUpperCase() === currentHex.toUpperCase()
                          ? '2px solid var(--accent)'
                          : '1px solid rgba(128,128,128,0.35)',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
