import React from 'react';
import {
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Component,
  Eye,
  EyeOff,
  FolderKanban,
  Frame,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  MessageSquare,
  Minimize2,
  PanelLeftClose,
  PenTool,
  Plus,
  Presentation,
  Redo2,
  Search,
  Square,
  StickyNote,
  Trash2,
  Type,
  Undo2,
  Unlock,
} from 'lucide-react';
import {
  colorToHex,
  NavRailTab,
  Page,
  StudioDocument,
  StudioNode,
} from '../types/studio';
import { ColorField, IconButton, PanelSection } from './ui/Controls';

interface LeftSidebarProps {
  activeTab: NavRailTab;
  document: StudioDocument;
  page: Page;
  dirty: boolean;
  canUndo: boolean;
  canRedo: boolean;
  selectedIds: string[];
  renamingNodeId: string | null;
  onRenameDoc: (name: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSave: (saveAs?: boolean) => void;
  onExportSvg: () => void;
  onExportPng: () => void;
  onExportTokens: () => void;
  onMinimizeUi: () => void;
  onFinishRename: () => void;
  onRenameNode: (nodeId: string, name: string) => void;
  onSelect: (ids: string[]) => void;
  onContextMenuNode: (e: React.MouseEvent, nodeId: string) => void;
  onSelectPage: (pageId: string) => void;
  onAddPage: () => void;
  onDeletePage: (pageId: string) => void;
  onRenamePage: (pageId: string, name: string) => void;
  onToggleVisible: (nodeId: string, visible: boolean) => void;
  onToggleLock: (nodeId: string, locked: boolean) => void;
  onInstantiateComponent: (componentId: string) => void;
  onInsertImage: () => void;
  onSetVariableMode: (collectionId: string, modeId: string) => void;
  onUpdateColorVariable: (collectionId: string, variableId: string, modeId: string, hex: string) => void;
  onAddVariable: (collectionId: string, name: string, hex: string) => void;
  onDeleteVariable: (collectionId: string, variableId: string) => void;
  onValidatePluginManifest: (raw: string) => Promise<unknown>;
  onReplyComment: (threadId: string, text: string) => void;
  onResolveComment: (threadId: string, resolved: boolean) => void;
  onDeleteComment: (threadId: string) => void;
  onFocusCoords: (x: number, y: number) => void;
}

const SAMPLE_PLUGIN_MANIFEST = JSON.stringify(
  {
    id: 'minfigma-contrast-audit',
    name: 'Contrast & Token Auditor',
    version: '0.1.0',
    entry: 'index.js',
    permissions: ['read_document'],
  },
  null,
  2,
);

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  activeTab,
  document,
  page,
  dirty,
  canUndo,
  canRedo,
  selectedIds,
  renamingNodeId,
  onRenameDoc,
  onUndo,
  onRedo,
  onSave,
  onExportSvg,
  onExportPng,
  onExportTokens,
  onMinimizeUi,
  onFinishRename,
  onRenameNode,
  onSelect,
  onContextMenuNode,
  onSelectPage,
  onAddPage,
  onDeletePage,
  onRenamePage,
  onToggleVisible,
  onToggleLock,
  onInstantiateComponent,
  onInsertImage,
  onSetVariableMode,
  onUpdateColorVariable,
  onAddVariable,
  onDeleteVariable,
  onValidatePluginManifest,
  onReplyComment,
  onResolveComment,
  onDeleteComment,
  onFocusCoords,
}) => {
  const [nameDraft, setNameDraft] = React.useState(document.name);
  const [fileMenuOpen, setFileMenuOpen] = React.useState(false);
  const [pagesExpanded, setPagesExpanded] = React.useState(true);
  const [layersExpanded, setLayersExpanded] = React.useState(true);
  const [collapsedIds, setCollapsedIds] = React.useState<Record<string, boolean>>({});
  const [layerFilter, setLayerFilter] = React.useState('');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [renameDraft, setRenameDraft] = React.useState('');
  const [newVarName, setNewVarName] = React.useState('');
  const [manifestDraft, setManifestDraft] = React.useState(SAMPLE_PLUGIN_MANIFEST);
  const [manifestResult, setManifestResult] = React.useState<{ ok: boolean; msg: string } | null>(null);
  const [replyDrafts, setReplyDrafts] = React.useState<Record<string, string>>({});

  React.useEffect(() => setNameDraft(document.name), [document.name]);

  React.useEffect(() => {
    if (!fileMenuOpen) return;
    const close = () => setFileMenuOpen(false);
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [fileMenuOpen]);

  React.useEffect(() => {
    if (renamingNodeId && page.nodes[renamingNodeId]) {
      setRenameDraft(page.nodes[renamingNodeId].name);
    }
  }, [renamingNodeId, page.nodes]);

  const flatRows = React.useMemo(() => {
    const q = layerFilter.trim().toLowerCase();
    const out: Array<{ node: StudioNode; depth: number; hasChildren: boolean }> = [];
    const visit = (id: string, depth: number) => {
      const n = page.nodes[id];
      if (!n) return;
      const hasChildren = n.children.length > 0;
      const matches = !q || n.name.toLowerCase().includes(q) || n.kind.toLowerCase().includes(q);
      if (matches) {
        out.push({ node: n, depth, hasChildren });
      }
      if (!collapsedIds[id] || q) {
        for (let i = n.children.length - 1; i >= 0; i -= 1) {
          visit(n.children[i], depth + 1);
        }
      }
    };
    for (let i = page.root_ids.length - 1; i >= 0; i -= 1) {
      visit(page.root_ids[i], 0);
    }
    return out;
  }, [page, collapsedIds, layerFilter]);

  const components = React.useMemo(
    () => Object.values(page.nodes).filter((n) => n.kind === 'COMPONENT'),
    [page],
  );

  const searchResults = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return Object.values(page.nodes)
      .filter(
        (n) =>
          n.name.toLowerCase().includes(q) ||
          n.kind.toLowerCase().includes(q) ||
          (n.text?.toLowerCase().includes(q) ?? false),
      )
      .slice(0, 60);
  }, [page.nodes, searchQuery]);

  const collapseAllLayers = () => {
    const next: Record<string, boolean> = {};
    for (const n of Object.values(page.nodes)) {
      if (n.children.length > 0 && !selectedIds.includes(n.id)) {
        next[n.id] = true;
      }
    }
    setCollapsedIds(next);
  };

  const kindIcon = (kind: StudioNode['kind']) => {
    switch (kind) {
      case 'FRAME':
        return <Frame size={12} />;
      case 'SECTION':
        return <LayoutGrid size={12} />;
      case 'COMPONENT':
      case 'COMPONENT_SET':
      case 'INSTANCE':
        return <Component size={12} />;
      case 'ELLIPSE':
        return <Circle size={12} />;
      case 'TEXT':
        return <Type size={12} />;
      case 'IMAGE':
        return <ImageIcon size={12} />;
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

  const titleByTab: Record<NavRailTab, string> = {
    files: 'File & Pages',
    layers: 'Layers',
    assets: 'Assets',
    variables: 'Variables',
    plugins: 'Tools & Plugins',
    search: 'Find',
    comments: 'Comments',
  };

  return (
    <aside className="sidebar" aria-label={titleByTab[activeTab]}>
      {/* UI3 File Header inside Left Sidebar */}
      <div className="sidebar-file-header">
        <div className="sidebar-file-row">
          <input
            className="doc-title-input"
            aria-label="Document Name"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={() => {
              if (nameDraft.trim() && nameDraft !== document.name) onRenameDoc(nameDraft.trim());
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            }}
          />
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 2 }}>
            <IconButton
              title="File Options"
              onClick={(e) => {
                e.stopPropagation();
                setFileMenuOpen((v) => !v);
              }}
            >
              <ChevronDown size={13} />
            </IconButton>
            {fileMenuOpen && (
              <div
                className="popover-menu"
                style={{ top: 32, left: -120 }}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  className="menu-item"
                  onClick={() => {
                    setFileMenuOpen(false);
                    onSave(false);
                  }}
                >
                  <span>Save .minfigma</span>
                  <span className="menu-shortcut">Ctrl+S</span>
                </button>
                <button
                  type="button"
                  className="menu-item"
                  onClick={() => {
                    setFileMenuOpen(false);
                    onSave(true);
                  }}
                >
                  <span>Save As...</span>
                  <span className="menu-shortcut">Ctrl+Shift+S</span>
                </button>
                <div className="menu-sep" />
                <button
                  type="button"
                  className="menu-item"
                  onClick={() => {
                    setFileMenuOpen(false);
                    onExportSvg();
                  }}
                >
                  <span>Export Page SVG...</span>
                </button>
                <button
                  type="button"
                  className="menu-item"
                  onClick={() => {
                    setFileMenuOpen(false);
                    onExportPng();
                  }}
                >
                  <span>Export Viewport PNG...</span>
                </button>
                <button
                  type="button"
                  className="menu-item"
                  onClick={() => {
                    setFileMenuOpen(false);
                    onExportTokens();
                  }}
                >
                  <span>Export Design Tokens...</span>
                </button>
              </div>
            )}
            <IconButton title="Minimize UI (Ctrl+\)" onClick={onMinimizeUi}>
              <PanelLeftClose size={14} />
            </IconButton>
          </div>
        </div>

        <div className="sidebar-meta-row">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span className={`status-dot${dirty ? ' unsaved' : ''}`} />
            <span>{dirty ? 'Unsaved draft' : 'Saved locally'}</span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
            <button
              type="button"
              className="icon-btn"
              style={{ height: 20, minWidth: 20, padding: 0 }}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo (Ctrl+Z)"
              onClick={onUndo}
            >
              <Undo2 size={12} />
            </button>
            <button
              type="button"
              className="icon-btn"
              style={{ height: 20, minWidth: 20, padding: 0 }}
              disabled={!canRedo}
              title="Redo (Ctrl+Shift+Z)"
              aria-label="Redo (Ctrl+Shift+Z)"
              onClick={onRedo}
            >
              <Redo2 size={12} />
            </button>
          </span>
        </div>
      </div>

      {(activeTab === 'layers' || activeTab === 'files') && (
        <div className="panel-scroll">
          {/* Pages Section */}
          <div className="panel-section" style={{ paddingBottom: pagesExpanded ? 10 : 6 }}>
            <div className="panel-header" style={{ marginBottom: pagesExpanded ? 6 : 0 }}>
              <button
                type="button"
                className="icon-btn"
                style={{ padding: '0 4px', height: 22, color: 'var(--text-primary)', fontWeight: 600 }}
                onClick={() => setPagesExpanded((v) => !v)}
              >
                {pagesExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                <span>Pages</span>
              </button>
              <IconButton title="Add Page" onClick={onAddPage}>
                <Plus size={12} />
              </IconButton>
            </div>
            {pagesExpanded && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {document.pages.map((p) => (
                  <div
                    key={p.id}
                    className={`page-row${p.id === document.active_page_id ? ' active' : ''}`}
                    onClick={() => onSelectPage(p.id)}
                    onDoubleClick={() => {
                      const next = window.prompt('Rename page', p.name);
                      if (next && next.trim()) onRenamePage(p.id, next.trim());
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.name}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span className="statusbar-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                        {Object.keys(p.nodes).length}
                      </span>
                      {document.pages.length > 1 && (
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ height: 18, minWidth: 18, padding: 0 }}
                          title="Delete Page"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeletePage(p.id);
                          }}
                        >
                          <Trash2 size={10} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Layers Section */}
          <div style={{ padding: '8px 10px 4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <button
              type="button"
              className="icon-btn"
              style={{ padding: '0 4px', height: 22, color: 'var(--text-primary)', fontWeight: 600 }}
              onClick={() => setLayersExpanded((v) => !v)}
            >
              {layersExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              <span>Layers</span>
            </button>
            <IconButton title="Collapse All Layers" onClick={collapseAllLayers}>
              <Minimize2 size={12} />
            </IconButton>
          </div>

          {layersExpanded && (
            <>
              <div style={{ padding: '2px 10px 6px' }}>
                <label className="field-box">
                  <Search size={12} style={{ color: 'var(--text-muted)' }} />
                  <input
                    className="field-input"
                    style={{ fontFamily: 'var(--font-ui)' }}
                    placeholder="Filter layers..."
                    value={layerFilter}
                    onChange={(e) => setLayerFilter(e.target.value)}
                  />
                </label>
              </div>

              <div style={{ paddingBottom: 12 }}>
                {flatRows.length === 0 ? (
                  <div style={{ padding: 14, color: 'var(--text-muted)', fontSize: 11 }}>
                    No layers match this filter.
                  </div>
                ) : (
                  flatRows.map(({ node, depth, hasChildren }) => {
                    const selected = selectedIds.includes(node.id);
                    const isComp = node.kind === 'COMPONENT' || node.kind === 'INSTANCE';
                    const isRenaming = renamingNodeId === node.id;
                    const isCollapsed = Boolean(collapsedIds[node.id]);

                    return (
                      <div
                        key={node.id}
                        className={`layer-row${selected ? ' selected' : ''}${isComp ? ' component' : ''}`}
                        style={{ paddingLeft: 4 + depth * 14, opacity: node.visible ? 1 : 0.45 }}
                        onClick={(e) => {
                          if (e.shiftKey || e.ctrlKey || e.metaKey) {
                            onSelect(
                              selected ? selectedIds.filter((x) => x !== node.id) : [...selectedIds, node.id],
                            );
                          } else {
                            onSelect([node.id]);
                          }
                        }}
                        onDoubleClick={() => {
                          setRenameDraft(node.name);
                          onSelect([node.id]);
                          onRenameNode(node.id, node.name);
                        }}
                        onContextMenu={(e) => onContextMenuNode(e, node.id)}
                      >
                        {hasChildren ? (
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ height: 18, minWidth: 16, padding: 0 }}
                            aria-label={isCollapsed ? 'Expand layer' : 'Collapse layer'}
                            onClick={(e) => {
                              e.stopPropagation();
                              setCollapsedIds((prev) => ({ ...prev, [node.id]: !prev[node.id] }));
                            }}
                          >
                            {isCollapsed ? <ChevronRight size={11} /> : <ChevronDown size={11} />}
                          </button>
                        ) : (
                          <span style={{ width: 16, flexShrink: 0 }} />
                        )}
                        {kindIcon(node.kind)}
                        {isRenaming ? (
                          <input
                            autoFocus
                            className="field-input"
                            style={{
                              fontFamily: 'var(--font-ui)',
                              background: 'var(--app-bg)',
                              border: '1px solid var(--accent)',
                              borderRadius: 3,
                              padding: '1px 4px',
                            }}
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            onBlur={() => {
                              if (renameDraft.trim()) onRenameNode(node.id, renameDraft.trim());
                              onFinishRename();
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                if (renameDraft.trim()) onRenameNode(node.id, renameDraft.trim());
                                onFinishRename();
                              } else if (e.key === 'Escape') {
                                onFinishRename();
                              }
                            }}
                            onClick={(e) => e.stopPropagation()}
                          />
                        ) : (
                          <span className="layer-name" title={node.name}>
                            {node.name}
                          </span>
                        )}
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
                  })
                )}
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'assets' && (
        <div className="panel-scroll">
          <PanelSection title={`Created in this file (${components.length})`}>
            {components.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                Select any Frame or Layer and click &ldquo;Create Component&rdquo; in the right sidebar to reuse it here.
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
                      background: 'var(--surface-2)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ color: 'var(--component-accent)', fontWeight: 600 }}>{comp.name}</div>
                      <div className="statusbar-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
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

          <PanelSection
            title={`Image Assets (${Object.keys(document.assets ?? {}).length})`}
            action={
              <IconButton title="Insert Image from Disk" onClick={onInsertImage}>
                <Plus size={12} />
              </IconButton>
            }
          >
            {Object.keys(document.assets ?? {}).length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                Import PNG, JPG, WebP, or SVG images to embed them locally inside this document.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {Object.values(document.assets ?? {}).map((asset) => (
                  <div
                    key={asset.id}
                    style={{
                      padding: 4,
                      background: 'var(--surface-2)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-xs)',
                    }}
                  >
                    <img
                      src={`data:${asset.mime_type};base64,${asset.data_base64}`}
                      alt={asset.id}
                      style={{ width: '100%', height: 56, objectFit: 'cover', borderRadius: 3 }}
                    />
                    <div className="statusbar-mono" style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 2 }}>
                      {asset.width}×{asset.height}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </PanelSection>
        </div>
      )}

      {activeTab === 'variables' && (
        <div className="panel-scroll">
          {document.collections.map((col) => (
            <PanelSection
              key={col.id}
              title={col.name}
              action={
                <select
                  className="field-select"
                  style={{ width: 114, height: 22 }}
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
                  const hex = activeVal?.type === 'COLOR' ? colorToHex(activeVal.value) : '#7668F2';
                  return (
                    <div key={v.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="statusbar-mono" style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                          {v.name}
                        </span>
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ height: 18, minWidth: 18, padding: 0 }}
                          title="Delete variable"
                          onClick={() => onDeleteVariable(col.id, v.id)}
                        >
                          <Trash2 size={10} />
                        </button>
                      </div>
                      {activeVal?.type === 'COLOR' && (
                        <ColorField
                          hex={hex}
                          onChange={(nextHex) =>
                            onUpdateColorVariable(col.id, v.id, col.active_mode_id, nextHex)
                          }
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
                      fontFamily: 'var(--font-mono)',
                      background: 'var(--app-bg)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-xs)',
                      padding: '4px 6px',
                    }}
                  />
                  <IconButton
                    subtle
                    title="Add Color Variable"
                    onClick={() => {
                      if (newVarName.trim()) {
                        onAddVariable(col.id, newVarName.trim(), '#7668F2');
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

      {activeTab === 'plugins' && (
        <div className="panel-scroll">
          <PanelSection title="Plugin Manifest Validator">
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 8 }}>
              Validate plugin manifests against MIN-FIGMA&apos;s sandboxed capability model (`read_document`, `write_document`, `export_assets`).
            </div>
            <textarea
              rows={8}
              className="field-textarea statusbar-mono"
              value={manifestDraft}
              onChange={(e) => setManifestDraft(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              <IconButton
                primary
                onClick={async () => {
                  try {
                    const parsed = (await onValidatePluginManifest(manifestDraft)) as {
                      name: string;
                      permissions: string[];
                    };
                    setManifestResult({
                      ok: true,
                      msg: `Valid: ${parsed.name} (${parsed.permissions.join(', ')})`,
                    });
                  } catch (err) {
                    setManifestResult({ ok: false, msg: String(err) });
                  }
                }}
              >
                <CheckCircle2 size={12} />
                <span>Validate Manifest</span>
              </IconButton>
            </div>
            {manifestResult && (
              <div
                style={{
                  marginTop: 8,
                  padding: 8,
                  borderRadius: 'var(--radius-xs)',
                  background: 'var(--app-bg)',
                  border: `1px solid ${manifestResult.ok ? 'var(--success)' : 'var(--danger)'}`,
                  color: manifestResult.ok ? 'var(--success)' : 'var(--danger)',
                  fontSize: 11,
                }}
              >
                {manifestResult.msg}
              </div>
            )}
          </PanelSection>

          <PanelSection title="MCP Server (Stdio)">
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Connect coding agents locally over stdio JSON-RPC without cloud uploads:
            </div>
            <div className="code-block">min-figma mcp ./project.minfigma</div>
          </PanelSection>
        </div>
      )}

      {activeTab === 'search' && (
        <div className="panel-scroll">
          <PanelSection title="Find on Active Page">
            <label className="field-box">
              <Search size={12} style={{ color: 'var(--text-muted)' }} />
              <input
                autoFocus
                className="field-input"
                style={{ fontFamily: 'var(--font-ui)' }}
                placeholder="Search layers, text, kinds..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </label>
          </PanelSection>
          <div>
            {searchResults.map((n) => (
              <div
                key={n.id}
                className={`layer-row${selectedIds.includes(n.id) ? ' selected' : ''}`}
                style={{ paddingLeft: 12 }}
                onClick={() => {
                  onSelect([n.id]);
                  onFocusCoords(n.x + n.width / 2, n.y + n.height / 2);
                }}
              >
                {kindIcon(n.kind)}
                <span className="layer-name">{n.name}</span>
                <span className="statusbar-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                  {n.kind}
                </span>
              </div>
            ))}
            {searchQuery.trim() && searchResults.length === 0 && (
              <div style={{ padding: 12, color: 'var(--text-muted)', fontSize: 11 }}>
                <FolderKanban size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                No matching nodes on this page.
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'comments' && (
        <div className="panel-scroll">
          <PanelSection title={`Threads (${(page.comments ?? []).length})`}>
            {(page.comments ?? []).length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                Select the Comment tool (C) in the bottom toolbar and click anywhere on the canvas to leave a review note.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(page.comments ?? []).map((thread, idx) => (
                  <div
                    key={thread.id}
                    style={{
                      padding: 8,
                      background: 'var(--surface-2)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                      opacity: thread.resolved ? 0.65 : 1,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 6,
                      }}
                    >
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ padding: '0 4px', height: 22 }}
                        onClick={() => onFocusCoords(thread.x, thread.y)}
                      >
                        <MessageSquare size={12} />
                        <span>#{idx + 1}</span>
                      </button>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <IconButton onClick={() => onResolveComment(thread.id, !thread.resolved)}>
                          <span>{thread.resolved ? 'Reopen' : 'Resolve'}</span>
                        </IconButton>
                        <IconButton onClick={() => onDeleteComment(thread.id)}>
                          <Trash2 size={11} />
                        </IconButton>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 6 }}>
                      {thread.messages.map((m) => (
                        <div key={m.id} style={{ fontSize: 11, color: 'var(--text-primary)' }}>
                          <span style={{ fontWeight: 600, color: 'var(--accent)' }}>{m.author}: </span>
                          <span>{m.text}</span>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'flex', gap: 4 }}>
                      <input
                        className="field-input"
                        placeholder="Reply..."
                        value={replyDrafts[thread.id] || ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [thread.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && (replyDrafts[thread.id] || '').trim()) {
                            onReplyComment(thread.id, replyDrafts[thread.id].trim());
                            setReplyDrafts((prev) => ({ ...prev, [thread.id]: '' }));
                          }
                        }}
                        style={{
                          fontFamily: 'var(--font-ui)',
                          background: 'var(--app-bg)',
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--radius-xs)',
                          padding: '4px 6px',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </PanelSection>
        </div>
      )}
    </aside>
  );
};
