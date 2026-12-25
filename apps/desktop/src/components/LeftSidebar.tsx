import React from 'react';
import {
  Box,
  Circle,
  Component,
  Eye,
  EyeOff,
  Frame,
  Lock,
  PenTool,
  Plus,
  Presentation,
  Square,
  StickyNote,
  Type,
  Unlock,
} from 'lucide-react';
import { colorToHex, hexToColor, Page, StudioDocument, StudioNode } from '../types/studio';
import { ColorField, IconButton, PanelSection } from './ui/Controls';

interface LeftSidebarProps {
  document: StudioDocument;
  page: Page;
  selectedIds: string[];
  onSelect: (ids: string[]) => void;
  onSelectPage: (pageId: string) => void;
  onAddPage: () => void;
  onToggleVisible: (nodeId: string, visible: boolean) => void;
  onToggleLock: (nodeId: string, locked: boolean) => void;
  onInstantiateComponent: (componentId: string) => void;
  onSetVariableMode: (collectionId: string, modeId: string) => void;
  onUpdateColorVariable: (collectionId: string, variableId: string, modeId: string, hex: string) => void;
  onAddVariable: (collectionId: string, name: string, hex: string) => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  document,
  page,
  selectedIds,
  onSelect,
  onSelectPage,
  onAddPage,
  onToggleVisible,
  onToggleLock,
  onInstantiateComponent,
  onSetVariableMode,
  onUpdateColorVariable,
  onAddVariable,
}) => {
  const [tab, setTab] = React.useState<'layers' | 'assets' | 'variables'>('layers');
  const [newVarName, setNewVarName] = React.useState('');

  const flatRows = React.useMemo(() => {
    const out: Array<{ node: StudioNode; depth: number }> = [];
    const visit = (id: string, depth: number) => {
      const n = page.nodes[id];
      if (!n) return;
      out.push({ node: n, depth });
      for (let i = n.children.length - 1; i >= 0; i -= 1) {
        visit(n.children[i], depth + 1);
      }
    };
    for (let i = page.root_ids.length - 1; i >= 0; i -= 1) {
      visit(page.root_ids[i], 0);
    }
    return out;
  }, [page]);

  const components = React.useMemo(
    () => Object.values(page.nodes).filter((n) => n.kind === 'COMPONENT'),
    [page],
  );

  const kindIcon = (kind: StudioNode['kind']) => {
    switch (kind) {
      case 'FRAME':
        return <Frame size={12} />;
      case 'COMPONENT':
      case 'COMPONENT_SET':
      case 'INSTANCE':
        return <Component size={12} />;
      case 'ELLIPSE':
        return <Circle size={12} />;
      case 'TEXT':
        return <Type size={12} />;
      case 'VECTOR':
        return <PenTool size={12} />;
      case 'STICKY_NOTE':
        return <StickyNote size={12} />;
      case 'SLIDE':
        return <Presentation size={12} />;
      case 'GROUP':
        return <Box size={12} />;
      default:
        return <Square size={12} />;
    }
  };

  return (
    <aside className="sidebar" aria-label="Document Structure">
      <div className="sidebar-tabs">
        {(['layers', 'assets', 'variables'] as const).map((t) => (
          <button
            key={t}
            type="button"
            className={`sidebar-tab${tab === t ? ' active' : ''}`}
            onClick={() => setTab(t)}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'layers' && (
        <div className="panel-scroll">
          <PanelSection
            title="Pages"
            action={
              <IconButton title="Add Page" onClick={onAddPage}>
                <Plus size={12} />
              </IconButton>
            }
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {document.pages.map((p) => (
                <div
                  key={p.id}
                  className={`page-row${p.id === document.active_page_id ? ' active' : ''}`}
                  onClick={() => onSelectPage(p.id)}
                >
                  <span>{p.name}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>
                    {Object.keys(p.nodes).length}
                  </span>
                </div>
              ))}
            </div>
          </PanelSection>

          <div style={{ padding: '8px 12px 4px', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
            Layers ({flatRows.length})
          </div>
          <div>
            {flatRows.map(({ node, depth }) => {
              const selected = selectedIds.includes(node.id);
              const isComp = node.kind === 'COMPONENT' || node.kind === 'INSTANCE';
              return (
                <div
                  key={node.id}
                  className={`layer-row${selected ? ' selected' : ''}${isComp ? ' component' : ''}`}
                  style={{ paddingLeft: 10 + depth * 14, opacity: node.visible ? 1 : 0.45 }}
                  onClick={(e) => {
                    if (e.shiftKey) {
                      onSelect(selected ? selectedIds.filter((x) => x !== node.id) : [...selectedIds, node.id]);
                    } else {
                      onSelect([node.id]);
                    }
                  }}
                >
                  {kindIcon(node.kind)}
                  <span className="layer-name">{node.name}</span>
                  <div className="layer-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ height: 20, minWidth: 20, padding: 0 }}
                      title={node.locked ? 'Unlock' : 'Lock'}
                      onClick={() => onToggleLock(node.id, !node.locked)}
                    >
                      {node.locked ? <Lock size={11} /> : <Unlock size={11} />}
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ height: 20, minWidth: 20, padding: 0 }}
                      title={node.visible ? 'Hide' : 'Show'}
                      onClick={() => onToggleVisible(node.id, !node.visible)}
                    >
                      {node.visible ? <Eye size={11} /> : <EyeOff size={11} />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'assets' && (
        <div className="panel-scroll">
          <PanelSection title={`Components (${components.length})`}>
            {components.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                Select any Frame or Layer and click &ldquo;Make Component&rdquo; in the inspector to reuse it here.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {components.map((comp) => (
                  <div
                    key={comp.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 8,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div>
                      <div style={{ color: 'var(--accent-component)', fontWeight: 600 }}>{comp.name}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>
                        {Math.round(comp.width)} × {Math.round(comp.height)}
                      </div>
                    </div>
                    <IconButton primary onClick={() => onInstantiateComponent(comp.id)}>
                      <Plus size={12} />
                      <span>Insert</span>
                    </IconButton>
                  </div>
                ))}
              </div>
            )}
          </PanelSection>
        </div>
      )}

      {tab === 'variables' && (
        <div className="panel-scroll">
          {document.collections.map((col) => (
            <PanelSection
              key={col.id}
              title={col.name}
              action={
                <select
                  className="field-select"
                  style={{ width: 118, height: 22 }}
                  value={col.active_mode_id}
                  onChange={(e) => onSetVariableMode(col.id, e.target.value)}
                >
                  {col.modes.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              }
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {col.variables.map((v) => {
                  const activeVal = v.values_by_mode[col.active_mode_id];
                  const hex = activeVal?.type === 'COLOR' ? colorToHex(activeVal.value) : '#D99B52';
                  return (
                    <div key={v.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)' }}>
                        {v.name}
                      </div>
                      {activeVal?.type === 'COLOR' && (
                        <ColorField
                          hex={hex}
                          onChange={(nextHex) => {
                            void hexToColor;
                            onUpdateColorVariable(col.id, v.id, col.active_mode_id, nextHex);
                          }}
                        />
                      )}
                    </div>
                  );
                })}
                <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                  <input
                    className="field-input"
                    placeholder="token/name"
                    value={newVarName}
                    onChange={(e) => setNewVarName(e.target.value)}
                    style={{
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-xs)',
                      padding: '4px 6px',
                    }}
                  />
                  <IconButton
                    onClick={() => {
                      if (newVarName.trim()) {
                        onAddVariable(col.id, newVarName.trim(), '#D99B52');
                        setNewVarName('');
                      }
                    }}
                  >
                    <Plus size={12} />
                  </IconButton>
                </div>
              </div>
            </PanelSection>
          ))}
        </div>
      )}
    </aside>
  );
};
