import React from 'react';
import { Hash, Palette, Plus, Search, ToggleLeft, Trash2, Type, X } from 'lucide-react';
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
  const [selectedGroup, setSelectedGroup] = React.useState<string>('ALL');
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

  const groups = React.useMemo(() => {
    if (!activeCol) return [];
    const map = new Map<string, number>();
    for (const v of activeCol.variables) {
      const idx = v.name.indexOf('/');
      if (idx > 0) {
        const g = v.name.slice(0, idx);
        map.set(g, (map.get(g) ?? 0) + 1);
      }
    }
    return Array.from(map.entries());
  }, [activeCol]);

  const filteredVars = React.useMemo(() => {
    if (!activeCol) return [];
    const q = search.trim().toLowerCase();
    return activeCol.variables.filter((v) => {
      if (selectedGroup !== 'ALL' && !v.name.startsWith(`${selectedGroup}/`)) return false;
      if (q && !v.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [activeCol, search, selectedGroup]);

  const makeDefaultValue = (): VariableValue => {
    switch (newVarType) {
      case 'NUMBER':
        return { type: 'NUMBER', value: 16 };
      case 'STRING':
        return { type: 'STRING', value: 'Label' };
      case 'BOOLEAN':
        return { type: 'BOOLEAN', value: true };
      default:
        return { type: 'COLOR', value: hexToColor('#0D99FF') };
    }
  };

  const typeIcon = (t?: VariableValue['type']) => {
    switch (t) {
      case 'NUMBER':
        return <Hash size={12} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />;
      case 'STRING':
        return <Type size={12} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />;
      case 'BOOLEAN':
        return <ToggleLeft size={12} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />;
      default:
        return <Palette size={12} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />;
    }
  };

  return (
    <div className="modal-overlay" role="dialog" aria-label="Variables Manager" onClick={onClose}>
      <div className="modal-stage" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-card"
          style={{
            width: 'min(900px, 94vw)',
            height: 'min(620px, 86vh)',
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Figma UI3 Variables Header */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '216px minmax(0, 1fr)',
              borderBottom: '1px solid var(--border)',
              background: 'var(--surface-1)',
              height: 44,
              alignItems: 'center',
            }}
          >
            <div
              style={{
                padding: '0 14px',
                borderRight: '1px solid var(--border)',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontWeight: 600,
                fontSize: 12,
              }}
            >
              <span>Variables</span>
            </div>
            <div
              style={{
                padding: '0 12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 8,
              }}
            >
              <label className="field-box" style={{ width: 220, height: 26 }}>
                <Search size={12} style={{ color: 'var(--text-muted)' }} />
                <input
                  className="field-input"
                  placeholder="Search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              <IconButton title="Close" onClick={onClose}>
                <X size={14} />
              </IconButton>
            </div>
          </div>

          {/* Body: Collections + Groups sidebar & Variables table */}
          <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
            <div
              style={{
                width: 216,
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
                  padding: '10px 12px 6px',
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
              <div style={{ padding: '0 0 8px', borderBottom: '1px solid var(--border)' }}>
                {collections.length === 0 ? (
                  <div style={{ padding: '6px 12px', fontSize: 11, color: 'var(--text-muted)' }}>
                    No collections yet.
                  </div>
                ) : (
                  collections.map((col) => (
                    <div
                      key={col.id}
                      className={`page-row${col.id === activeCol?.id ? ' active' : ''}`}
                      onClick={() => {
                        setSelectedColId(col.id);
                        setSelectedGroup('ALL');
                      }}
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
                          className="icon-btn page-delete-btn"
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

              {/* Groups section matching Figma Variables UI */}
              <div style={{ padding: '10px 12px 6px', fontSize: 11, fontWeight: 600 }}>Groups</div>
              <div style={{ flex: 1, overflowY: 'auto' }}>
                {activeCol && (
                  <>
                    <div
                      className={`page-row${selectedGroup === 'ALL' ? ' active' : ''}`}
                      style={
                        selectedGroup === 'ALL'
                          ? { background: 'var(--selection-soft)', color: 'var(--text-primary)' }
                          : undefined
                      }
                      onClick={() => setSelectedGroup('ALL')}
                    >
                      <span>All</span>
                      <span className="statusbar-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                        {activeCol.variables.length}
                      </span>
                    </div>
                    {groups.map(([gName, count]) => (
                      <div
                        key={gName}
                        className={`page-row${selectedGroup === gName ? ' active' : ''}`}
                        style={
                          selectedGroup === gName
                            ? { background: 'var(--selection-soft)', color: 'var(--text-primary)' }
                            : undefined
                        }
                        onClick={() => setSelectedGroup(gName)}
                      >
                        <span>{gName}</span>
                        <span className="statusbar-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                          {count}
                        </span>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>

            {/* Table area */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, background: 'var(--surface-1)' }}>
              {!activeCol ? (
                <div style={{ display: 'grid', placeItems: 'center', flex: 1, color: 'var(--text-muted)' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ marginBottom: 10 }}>
                      Create a variable collection to manage colors, numbers, strings, and modes.
                    </div>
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
                      gridTemplateColumns: `220px repeat(${activeCol.modes.length}, minmax(150px, 1fr)) 46px`,
                      borderBottom: '1px solid var(--border)',
                      background: 'var(--surface-1)',
                      fontSize: 11,
                      fontWeight: 600,
                      alignItems: 'center',
                      height: 34,
                    }}
                  >
                    <div style={{ padding: '0 12px', borderRight: '1px solid var(--border)', height: '100%', display: 'flex', alignItems: 'center' }}>
                      Name
                    </div>
                    {activeCol.modes.map((m) => (
                      <div
                        key={m.id}
                        style={{
                          padding: '0 10px',
                          borderRight: '1px solid var(--border)',
                          height: '100%',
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
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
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
                    {filteredVars.map((v) => {
                      const firstVal = v.values_by_mode[activeCol.active_mode_id] ?? Object.values(v.values_by_mode)[0];
                      return (
                        <div
                          key={v.id}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: `220px repeat(${activeCol.modes.length}, minmax(150px, 1fr)) 46px`,
                            borderBottom: '1px solid var(--border)',
                            alignItems: 'center',
                            minHeight: 34,
                            fontSize: 11,
                          }}
                        >
                          <div
                            style={{
                              padding: '4px 12px',
                              borderRight: '1px solid var(--border)',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              height: '100%',
                            }}
                          >
                            {typeIcon(firstVal?.type)}
                            <input
                              className="field-input"
                              style={{ fontSize: 11 }}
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
                                style={{
                                  padding: '4px 10px',
                                  borderRight: '1px solid var(--border)',
                                  height: '100%',
                                  display: 'flex',
                                  alignItems: 'center',
                                }}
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
                                      style={{
                                        width: 16,
                                        height: 16,
                                        padding: 0,
                                        border: '1px solid var(--border-strong)',
                                        borderRadius: 3,
                                        background: 'none',
                                        cursor: 'pointer',
                                      }}
                                    />
                                    <span className="statusbar-mono" style={{ fontSize: 11 }}>
                                      {colorToHex(val.value).replace('#', '')}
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
                              <Trash2 size={11} />
                            </IconButton>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Add Variable Footer */}
                  <div
                    style={{
                      padding: '8px 12px',
                      borderTop: '1px solid var(--border)',
                      background: 'var(--surface-1)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <select
                      className="field-select"
                      style={{ width: 96 }}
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
                        background: 'var(--surface-2)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '0 8px',
                        height: 24,
                      }}
                    />
                    <IconButton
                      subtle
                      onClick={() => {
                        const name =
                          newVarName.trim() || `${newVarType.toLowerCase()}-${activeCol.variables.length + 1}`;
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
