import React from 'react';
import { Paint, colorToHex, hexToColor } from '../../types/studio';
import { ColorPickerPopover, ColorVarOption } from './ColorPickerPopover';

export const IconButton: React.FC<{
  active?: boolean;
  primary?: boolean;
  subtle?: boolean;
  share?: boolean;
  disabled?: boolean;
  title?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  children: React.ReactNode;
}> = ({ active, primary, subtle, share, disabled, title, onClick, children }) => (
  <button
    type="button"
    className={`icon-btn${active ? ' active' : ''}${primary ? ' primary' : ''}${subtle ? ' subtle' : ''}${share ? ' share-btn' : ''}`}
    disabled={disabled}
    title={title}
    aria-label={title}
    onClick={onClick}
  >
    {children}
  </button>
);

export const PanelSection: React.FC<{
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, action, children }) => (
  <section className="panel-section">
    <div className="panel-header">
      <span>{title}</span>
      {action}
    </div>
    {children}
  </section>
);

export const NumberField: React.FC<{
  label: React.ReactNode;
  value: number;
  suffix?: string;
  step?: number;
  min?: number;
  max?: number;
  title?: string;
  onChange: (val: number) => void;
}> = ({ label, value, suffix, step = 1, min, max, title, onChange }) => {
  const [draft, setDraft] = React.useState(String(Math.round(value * 100) / 100));

  React.useEffect(() => {
    setDraft(String(Math.round(value * 100) / 100));
  }, [value]);

  const clamp = (n: number) => {
    let out = n;
    if (min !== undefined) out = Math.max(min, out);
    if (max !== undefined) out = Math.min(max, out);
    return out;
  };

  const commit = () => {
    const parsed = Number(draft);
    if (!Number.isNaN(parsed)) {
      onChange(clamp(parsed));
    } else {
      setDraft(String(Math.round(value * 100) / 100));
    }
  };

  // Figma-style horizontal label scrubbing
  const handleScrub = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const startX = e.clientX;
    const startVal = value;
    let moved = false;
    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      if (Math.abs(dx) > 2) moved = true;
      if (moved) {
        const next = clamp(Math.round((startVal + dx * step) * 100) / 100);
        setDraft(String(next));
        onChange(next);
      }
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <label className="field-box" title={title}>
      <span className="field-label" onPointerDown={handleScrub}>
        {label}
      </span>
      <input
        className="field-input"
        type="number"
        step={step}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            commit();
            (e.target as HTMLInputElement).blur();
          }
        }}
      />
      {suffix && (
        <span className="field-label" style={{ cursor: 'default' }}>
          {suffix}
        </span>
      )}
    </label>
  );
};

export const ColorField: React.FC<{
  label?: string;
  hex: string;
  opacity?: number;
  pageColors?: string[];
  colorVars?: ColorVarOption[];
  onChange: (hex: string, opacity?: number) => void;
  onChangePaint?: (paint: Paint) => void;
  paint?: Paint;
  onCreateVariable?: (hex: string) => void;
}> = ({
  label = 'HEX',
  hex,
  opacity = 1,
  pageColors = [],
  colorVars = [],
  onChange,
  onChangePaint,
  paint,
  onCreateVariable,
}) => {
  const [pickerRect, setPickerRect] = React.useState<DOMRect | null>(null);
  const [hexDraft, setHexDraft] = React.useState(hex.replace('#', '').toUpperCase());

  React.useEffect(() => {
    setHexDraft(hex.replace('#', '').toUpperCase());
  }, [hex]);

  React.useEffect(() => {
    if (!pickerRect) return;
    const close = () => setPickerRect(null);
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [pickerRect]);

  const activePaint: Paint = paint ?? {
    type: 'SOLID',
    color: hexToColor(hex, opacity),
    visible: true,
  };

  const swatchBg =
    activePaint.type === 'LINEAR_GRADIENT'
      ? `linear-gradient(135deg, ${activePaint.stops.map((s) => `${colorToHex(s.color)} ${Math.round(s.offset * 100)}%`).join(', ')})`
      : activePaint.type === 'RADIAL_GRADIENT'
        ? `radial-gradient(circle, ${activePaint.stops.map((s) => `${colorToHex(s.color)} ${Math.round(s.offset * 100)}%`).join(', ')})`
        : hex;

  return (
    <div className="paint-pill">
      <button
        type="button"
        className="paint-swatch-btn"
        aria-label={`${label} color picker`}
        style={{ background: swatchBg }}
        onClick={(e) => {
          e.stopPropagation();
          setPickerRect(pickerRect ? null : e.currentTarget.getBoundingClientRect());
        }}
      />
      <input
        className="paint-hex-input"
        aria-label={`${label} hex value`}
        value={activePaint.type === 'SOLID' ? hexDraft : activePaint.type === 'LINEAR_GRADIENT' ? 'Linear' : 'Radial'}
        readOnly={activePaint.type !== 'SOLID'}
        onChange={(e) => {
          const clean = e.target.value.toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 6);
          setHexDraft(clean);
          if (clean.length === 6) onChange(`#${clean}`, opacity);
        }}
      />
      <div className="paint-opacity-wrap">
        <input
          className="field-input"
          aria-label={`${label} opacity`}
          type="number"
          min={0}
          max={100}
          value={Math.round(opacity * 100)}
          onChange={(e) => {
            const pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
            onChange(hex, pct / 100);
          }}
        />
        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>%</span>
      </div>

      {pickerRect && (
        <ColorPickerPopover
          anchorRect={pickerRect}
          paint={activePaint}
          pageColors={pageColors}
          colorVars={colorVars}
          onChangePaint={(next) => {
            if (onChangePaint) {
              onChangePaint(next);
            } else if (next.type === 'SOLID') {
              onChange(colorToHex(next.color), next.color.a);
            }
          }}
          onCreateVariable={onCreateVariable}
          onClose={() => setPickerRect(null)}
        />
      )}
    </div>
  );
};
