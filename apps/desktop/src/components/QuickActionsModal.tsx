import React from 'react';
import { Search, X } from 'lucide-react';
import { IconButton } from './ui/Controls';

export interface QuickActionItem {
  id: string;
  label: string;
  shortcut?: string;
  category: string;
  run: () => void;
}

interface QuickActionsModalProps {
  actions: QuickActionItem[];
  onClose: () => void;
}

export const QuickActionsModal: React.FC<QuickActionsModalProps> = ({ actions, onClose }) => {
  const [query, setQuery] = React.useState('');

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) => a.label.toLowerCase().includes(q) || a.category.toLowerCase().includes(q),
    );
  }, [actions, query]);

  return (
    <div className="modal-overlay" role="dialog" aria-label="Quick Actions" onClick={onClose}>
      <div className="modal-stage" style={{ alignItems: 'flex-start', paddingTop: 96 }}>
        <div
          className="modal-card"
          style={{ width: 'min(520px, 92vw)', padding: 12 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
            <Search size={15} style={{ color: 'var(--accent)' }} />
            <input
              autoFocus
              className="field-input"
              style={{ fontFamily: 'var(--font-ui)', fontSize: 13 }}
              placeholder="Type a command, tool, or view..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && filtered[0]) {
                  filtered[0].run();
                  onClose();
                }
              }}
            />
            <IconButton title="Close" onClick={onClose}>
              <X size={14} />
            </IconButton>
          </div>
          <div style={{ maxHeight: 340, overflowY: 'auto', marginTop: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
            {filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                className="menu-item"
                onClick={() => {
                  item.run();
                  onClose();
                }}
              >
                <span>
                  <span style={{ color: 'var(--text-muted)', marginRight: 8, fontSize: 10 }}>
                    {item.category}
                  </span>
                  {item.label}
                </span>
                {item.shortcut && <span className="menu-shortcut">{item.shortcut}</span>}
              </button>
            ))}
            {filtered.length === 0 && (
              <div style={{ padding: 16, color: 'var(--text-muted)', fontSize: 12 }}>
                No matching actions.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
