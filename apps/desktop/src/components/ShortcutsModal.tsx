import React from 'react';
import { X } from 'lucide-react';
import { SHORTCUT_LIST } from '../utils/shortcuts';
import { IconButton } from './ui/Controls';

interface ShortcutsModalProps {
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ onClose }) => {
  const categories = ['Tools', 'Edit', 'Arrange', 'View', 'File'] as const;

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" role="dialog" aria-label="Keyboard Shortcuts" onClick={onClose}>
      <div className="modal-stage">
        <div className="modal-card" onClick={(e) => e.stopPropagation()}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ margin: 0, fontSize: 16 }}>Keyboard Shortcuts</h2>
            <IconButton primary onClick={onClose}>
              <X size={14} />
              <span>Close</span>
            </IconButton>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {categories.map((cat) => (
              <div key={cat}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: 'var(--accent)',
                    marginBottom: 8,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                  }}
                >
                  {cat}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {SHORTCUT_LIST.filter((s) => s.category === cat).map((s) => (
                    <div
                      key={s.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: 12,
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span>{s.label}</span>
                      <kbd
                        className="statusbar-mono"
                        style={{
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: 'var(--surface-2)',
                          border: '1px solid var(--border)',
                          color: 'var(--text-primary)',
                          fontSize: 10,
                        }}
                      >
                        {s.keys}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
