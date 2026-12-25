import React from 'react';
import { Plus, Search, Trash2, X } from 'lucide-react';
import { colorToHex, hexToColor, VariableCollection, VariableValue } from '../types/studio';
import { IconButton } from './ui/Controls';

interface VariablesModalProps {
  collections: VariableCollection[];
  onDispatch: (cmd: unknown) => Promise<void>;
  onClose: () => void;
}

export const VariablesModal: React.FC<VariablesModalProps> = ({
  collections,
  onDispatch,
  onClose,
}) => {
  const [selectedColId, setSelectedColId] = React.useState<string>(collections[0]?.id ?? '');
  const [search, setSearch] = React.useState('');
  const [newVarName, setNewVarName] = React.useState('');
  const [newVarType, setNewVarType] = React.useState<'COLOR' | 'NUMBER' | 'STRING' | 'BOOLEAN'>('COLOR');

  React.useEffect(() => {
    if (!collections.some((c) => c.id === selectedColId)) {
      setSelectedColId(collections[0]?.id ?? '');
    }
  }, [collections, selectedColId]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activeCol = collections.find((c) => c.id === selectedColId) ?? collections[0] ?? null;

  const filteredVars = React.useMemo(() => {
    if (!activeCol) return [];
    const q = search.trim().toLowerCase();
    if (!q) return activeCol.variables;
    return activeCol.variables.filter((v) => v.name.toLowerCase().includes(q));
  }, [activeCol, search]);

  const makeDefaultValue = (): VariableValue => {
    switch (newVarType) {
      case 'NUMBER':
        return { type: 'NUMBER', value: 16 };
      case 'STRING':
        return { type: 'STRING', value: 'Label' };
      case 'BOOLEAN':
        return { type: 'BOOLEAN', value: true };
      default:
        return { type: 'COLOR', value: hexToColor('#7668F2') };
    }
  };

  return (
    <div className="modal-overlay" role="dialog" aria-label="Variables Manager" onClick={onClose}>
      <div className="modal-stage" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-card"
          style={{
            width: 'min(920px, 94vw)',
            height: 'min(640px, 86vh)',
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div className="modal-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontWeight: 600, fontSize: 14 }}>Local Variables</span>
              <span className="statusbar-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {collections.length} collection{collections.length === 1 ? '' : 's'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label className="field-box" style={{ width: 210 }}>
                <Search size={12} style={{ color: 'var(--text-muted)' }} />
                <input
                  className="field-input"
                  style={{ fontFamily: 'var(--font-ui)' }}
                  placeholder="Search variables..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              <IconButton primary onClick={onClose}>
                <X size={14} />
                <span>Done</span>
              </IconButton>
            </div>
          </div>

          {/* Body: Collections sidebar + Variables table */}
          <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
            <div
              style={{
                width: 220,
                borderRight: '1px solid var(--border)',
                background: 'var(--surface-1)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderBottom: '1px solid var(--border)',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              >
                <span>Collections</span>
                <IconButton
                  title="New Collection"
                  onClick={() =>
                    void onDispatch({
                      type: 'ADD_VARIABLE_COLLECTION',
                      name: `Collection ${collections.length + 1}`,
                    })
                  }
                >
                  <Plus size={12} />
                </IconButton>
              </div>
              <div style={{ flex: 1, overflowY: 'auto', padding: 6 }}>
                {collections.length === 0 ? (
                  <div style={{ padding: 10, fontSize: 11, color: 'var(--text-muted)' }}>
                    No variable collections yet. Click + to create one.
                  </div>
                ) : (
                  collections.map((col) => (
                    <div
                      key={col.id}
                      className={`page-row${col.id === activeCol?.id ? ' active' : ''}`}
                      onClick={() => setSelectedColId(col.id)}
                      onDoubleClick={() => {
                        const next = window.prompt('Rename collection', col.name);
                        if (next?.trim()) {
                          void onDispatch({
                            type: 'RENAME_VARIABLE_COLLECTION',
                            collection_id: col.id,
                            name: next.trim(),
                          });
                        }
                      }}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {col.name}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span className="statusbar-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                          {col.variables.length}
                        </span>
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ height: 18, minWidth: 18, padding: 0 }}
                          title="Delete collection"
                          onClick={(e) => {
                            e.stopPropagation();
                            void onDispatch({ type: 'DELETE_VARIABLE_COLLECTION', collection_id: col.id });
                          }}
                        >
                          <Trash2 size={10} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Table area */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, background: 'var(--app-bg)' }}>
              {!activeCol ? (
                <div style={{ display: 'grid', placeItems: 'center', flex: 1, color: 'var(--text-muted)' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ marginBottom: 10 }}>Create a variable collection to manage colors, numbers, strings, and modes.</div>
                    <IconButton
                      primary
                      onClick={() =>
                        void onDispatch({ type: 'ADD_VARIABLE_COLLECTION', name: 'Tokens' })
                      }
                    >
                      <Plus size={13} />
                      <span>Create Collection</span>
                    </IconButton>
                  </div>
                </div>
              ) : (
                <>
                  {/* Table Header */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: `200px repeat(${activeCol.modes.length}, minmax(150px, 1fr)) 68px`,
                      borderBottom: '1px solid var(--border)',
                      background: 'var(--surface-2)',
                      fontSize: 11,
                      fontWeight: 600,
                      alignItems: 'center',
                    }}
                  >
                    <div style={{ padding: '8px 12px', borderRight: '1px solid var(--border)' }}>
                      Name
                    </div>
                    {activeCol.modes.map((m) => (
                      <div
                        key={m.id}
                        style={{
                          padding: '6px 10px',
                          borderRight: '1px solid var(--border)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 4,
                          background: m.id === activeCol.active_mode_id ? 'var(--accent-soft)' : 'transparent',
                          color: m.id === activeCol.active_mode_id ? 'var(--accent)' : 'var(--text-primary)',
                          cursor: 'pointer',
                        }}
                        title="Click to activate mode, double-click to rename"
                        onClick={() =>
                          void onDispatch({
                            type: 'SET_VARIABLE_MODE',
                            collection_id: activeCol.id,
                            mode_id: m.id,
                          })
                        }
                        onDoubleClick={() => {
                          const next = window.prompt('Rename mode', m.name);
                          if (next?.trim()) {
                            void onDispatch({
                              type: 'RENAME_VARIABLE_MODE',
                              collection_id: activeCol.id,
                              mode_id: m.id,
                              name: next.trim(),
                            });
                          }
                        }}
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {m.name} {m.id === activeCol.active_mode_id ? '•' : ''}
                        </span>
                        {activeCol.modes.length > 1 && (
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ height: 18, minWidth: 18, padding: 0 }}
                            title="Delete mode"
                            onClick={(e) => {
                              e.stopPropagation();
                              void onDispatch({
                                type: 'DELETE_VARIABLE_MODE',
                                collection_id: activeCol.id,
                                mode_id: m.id,
                              });
                            }}
                          >
                            <Trash2 size={10} />
                          </button>
                        )}
                      </div>
                    ))}
                    <div style={{ padding: '4px 8px', display: 'flex', justifyContent: 'center' }}>
                      <IconButton
                        title="Add Mode"
                        onClick={() =>
                          void onDispatch({
                            type: 'ADD_VARIABLE_MODE',
                            collection_id: activeCol.id,
                            name: `Mode ${activeCol.modes.length + 1}`,
                          })
                        }
                      >
                        <Plus size={12} />
                      </IconButton>
                    </div>
                  </div>

                  {/* Variable Rows */}
                  <div style={{ flex: 1, overflowY: 'auto' }}>
                    {filteredVars.map((v) => (
                      <div
                        key={v.id}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: `200px repeat(${activeCol.modes.length}, minmax(150px, 1fr)) 68px`,
                          borderBottom: '1px solid var(--border)',
                          alignItems: 'center',
                          fontSize: 12,
                        }}
                      >
                        <div style={{ padding: '6px 10px', borderRight: '1px solid var(--border)' }}>
                          <input
                            className="field-input"
                            style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}
                            value={v.name}
                            onChange={(e) =>
                              void onDispatch({
                                type: 'RENAME_VARIABLE',
                                collection_id: activeCol.id,
                                variable_id: v.id,
                                name: e.target.value,
                              })
                            }
                          />
                        </div>

                        {activeCol.modes.map((m) => {
                          const val = v.values_by_mode[m.id];
                          return (
                            <div
                              key={m.id}
                              style={{ padding: '6px 10px', borderRight: '1px solid var(--border)' }}
                            >
                              {val?.type === 'COLOR' && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <input
                                    type="color"
                                    value={colorToHex(val.value)}
                                    onChange={(e) =>
                                      void onDispatch({
                                        type: 'SET_VARIABLE_VALUE',
                                        collection_id: activeCol.id,
                                        variable_id: v.id,
                                        mode_id: m.id,
                                        value: { type: 'COLOR', value: hexToColor(e.target.value) },
                                      })
                                    }
                                    style={{ width: 18, height: 18, padding: 0, border: 'none', background: 'none', cursor: 'pointer' }}
                                  />
                                  <span className="statusbar-mono" style={{ fontSize: 11 }}>
                                    {colorToHex(val.value)}
                                  </span>
                                </div>
                              )}
                              {val?.type === 'NUMBER' && (
                                <input
                                  type="number"
                                  className="field-input"
                                  value={val.value}
                                  onChange={(e) => {
                                    const num = Number(e.target.value);
                                    if (!Number.isNaN(num)) {
                                      void onDispatch({
                                        type: 'SET_VARIABLE_VALUE',
                                        collection_id: activeCol.id,
                                        variable_id: v.id,
                                        mode_id: m.id,
                                        value: { type: 'NUMBER', value: num },
                                      });
                                    }
                                  }}
                                />
                              )}
                              {val?.type === 'STRING' && (
                                <input
                                  className="field-input"
                                  style={{ fontFamily: 'var(--font-ui)' }}
                                  value={val.value}
                                  onChange={(e) =>
                                    void onDispatch({
                                      type: 'SET_VARIABLE_VALUE',
                                      collection_id: activeCol.id,
                                      variable_id: v.id,
                                      mode_id: m.id,
                                      value: { type: 'STRING', value: e.target.value },
                                    })
                                  }
                                />
                              )}
                              {val?.type === 'BOOLEAN' && (
                                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 11 }}>
                                  <input
                                    type="checkbox"
                                    checked={val.value}
                                    onChange={(e) =>
                                      void onDispatch({
                                        type: 'SET_VARIABLE_VALUE',
                                        collection_id: activeCol.id,
                                        variable_id: v.id,
                                        mode_id: m.id,
                                        value: { type: 'BOOLEAN', value: e.target.checked },
                                      })
                                    }
                                  />
                                  <span>{val.value ? 'true' : 'false'}</span>
                                </label>
                              )}
                            </div>
                          );
                        })}

                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                          <IconButton
                            title="Delete variable"
                            onClick={() =>
                              void onDispatch({
                                type: 'DELETE_VARIABLE',
                                collection_id: activeCol.id,
                                variable_id: v.id,
                              })
                            }
                          >
                            <Trash2 size={12} />
                          </IconButton>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add Variable Footer */}
                  <div
                    style={{
                      padding: '10px 12px',
                      borderTop: '1px solid var(--border)',
                      background: 'var(--surface-1)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <select
                      className="field-select"
                      style={{ width: 110 }}
                      value={newVarType}
                      onChange={(e) => setNewVarType(e.target.value as typeof newVarType)}
                    >
                      <option value="COLOR">Color</option>
                      <option value="NUMBER">Number</option>
                      <option value="STRING">String</option>
                      <option value="BOOLEAN">Boolean</option>
                    </select>
                    <input
                      className="field-input"
                      placeholder="variable/name"
                      value={newVarName}
                      onChange={(e) => setNewVarName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newVarName.trim()) {
                          void onDispatch({
                            type: 'ADD_VARIABLE',
                            collection_id: activeCol.id,
                            name: newVarName.trim(),
                            value: makeDefaultValue(),
                          });
                          setNewVarName('');
                        }
                      }}
                      style={{
                        flex: 1,
                        background: 'var(--app-bg)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-xs)',
                        padding: '5px 8px',
                      }}
                    />
                    <IconButton
                      primary
                      onClick={() => {
                        const name = newVarName.trim() || `${newVarType.toLowerCase()}-${activeCol.variables.length + 1}`;
                        void onDispatch({
                          type: 'ADD_VARIABLE',
                          collection_id: activeCol.id,
                          name,
                          value: makeDefaultValue(),
                        });
                        setNewVarName('');
                      }}
                    >
                      <Plus size={12} />
                      <span>Create variable</span>
                    </IconButton>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
