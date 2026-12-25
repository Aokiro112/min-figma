import React from 'react';

export const IconButton: React.FC<{
  active?: boolean;
  primary?: boolean;
  disabled?: boolean;
  title?: string;
  onClick?: () => void;
  children: React.ReactNode;
}> = ({ active, primary, disabled, title, onClick, children }) => (
  <button
    type="button"
    className={`icon-btn${active ? ' active' : ''}${primary ? ' primary' : ''}`}
    disabled={disabled}
    title={title}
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
  label: string;
  value: number;
  step?: number;
  min?: number;
  max?: number;
  onChange: (val: number) => void;
}> = ({ label, value, step = 1, min, max, onChange }) => {
  const [draft, setDraft] = React.useState(String(Math.round(value * 100) / 100));

  React.useEffect(() => {
    setDraft(String(Math.round(value * 100) / 100));
  }, [value]);

  const commit = () => {
    const parsed = Number(draft);
    if (!Number.isNaN(parsed)) {
      let clamped = parsed;
      if (min !== undefined) clamped = Math.max(min, clamped);
      if (max !== undefined) clamped = Math.min(max, clamped);
      onChange(clamped);
    } else {
      setDraft(String(Math.round(value * 100) / 100));
    }
  };

  return (
    <label className="field-box">
      <span className="field-label">{label}</span>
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
    </label>
  );
};

export const ColorField: React.FC<{
  label?: string;
  hex: string;
  onChange: (hex: string) => void;
}> = ({ label = 'HEX', hex, onChange }) => (
  <div className="field-box" style={{ gap: 6 }}>
    <input
      type="color"
      value={/^#[0-9A-Fa-f]{6}$/.test(hex) ? hex : '#D99B52'}
      onChange={(e) => onChange(e.target.value.toUpperCase())}
      style={{
        width: 16,
        height: 16,
        padding: 0,
        border: '1px solid var(--border-strong)',
        borderRadius: 3,
        background: 'transparent',
        cursor: 'pointer',
      }}
    />
    <span className="field-label">{label}</span>
    <input
      className="field-input"
      value={hex}
      onChange={(e) => {
        const val = e.target.value.toUpperCase();
        if (/^#[0-9A-F]{6}$/.test(val)) onChange(val);
      }}
    />
  </div>
);
