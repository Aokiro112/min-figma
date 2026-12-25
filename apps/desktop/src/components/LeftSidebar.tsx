import React from 'react';
import {
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Code2,
  Component,
  Crop,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  Frame,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  MessageSquare,
  Minimize2,
  PanelLeftClose,
  PenTool,
  Play,
  Plus,
  Presentation,
  Redo2,
  Search,
  Sliders,
  SlidersHorizontal,
  Square,
  StickyNote,
  Trash2,
  Type,
  Undo2,
  Unlock,
  X,
} from 'lucide-react';
import {
  colorToHex,
  DocumentStats,
  NavRailTab,
  Page,
  StudioDocument,
  StudioMode,
  StudioNode,
} from '../types/studio';
import { ColorField, IconButton, PanelSection } from './ui/Controls';

interface LeftSidebarProps {
  activeTab: NavRailTab;
  mode?: StudioMode;
  document: StudioDocument;
  page: Page;
  filePath: string | null;
  stats?: DocumentStats;
  dirty: boolean;
  canUndo: boolean;
  canRedo: boolean;
  selectedIds: string[];
  renamingNodeId: string | null;
  onRenameDoc: (name: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSave: (saveAs?: boolean) => void;
  onOpenFileBrowser: (tab?: 'files' | 'history') => void;
  onOpenVariablesModal: () => void;
  onExportSvg: () => void;
  onExportPng: () => void;
  onExportTokens: () => void;
  onMinimizeUi: () => void;
  onStartRename: (nodeId: string) => void;
  onFinishRename: () => void;
  onRenameNode: (nodeId: string, name: string) => void;
  onReparentNode: (nodeId: string, newParentId: string | null, index?: number) => void;
  onSelect: (ids: string[]) => void;
  onContextMenuNode: (e: React.MouseEvent, nodeId: string) => void;
  onSelectPage: (pageId: string) => void;
  onAddPage: () => void;
  onDeletePage: (pageId: string) => void;
  onRenamePage: (pageId: string, name: string) => void;
  onToggleVisible: (nodeId: string, visible: boolean) => void;
  onToggleLock: (nodeId: string, locked: boolean) => void;
  onInstantiateComponent: (componentId: string) => void;
  onDeleteStyle: (styleId: string) => void;
  onInsertImage: () => void;
  onSetVariableMode: (collectionId: string, modeId: string) => void;
  onUpdateColorVariable: (collectionId: string, variableId: string, modeId: string, hex: string) => void;
  onAddVariable: (collectionId: string, name: string, hex: string) => void;
  onDeleteVariable: (collectionId: string, variableId: string) => void;
  onValidatePluginManifest: (raw: string) => Promise<unknown>;
  onDispatch: (cmd: unknown) => Promise<void>;
  onReplyComment: (threadId: string, text: string) => void;
  onResolveComment: (threadId: string, resolved: boolean) => void;
  onDeleteComment: (threadId: string) => void;
  onFocusCoords: (x: number, y: number) => void;
}

const SAMPLE_PLUGIN_MANIFEST = JSON.stringify(
  {
    id: 'minfigma-layer-auditor',
    name: 'Layer & Spacing Auditor',
    version: '0.1.0',
    entry: 'index.js',
    permissions: ['read_document', 'write_document'],
  },
  null,
  2,
);

const SAMPLE_PLUGIN_CODE = `// Runs inside capability-checked sandbox
const nodes = minfigma.listNodes();
minfigma.log("Scanned " + nodes.length + " layers on active page.");
const unnamed = nodes.filter(n => /^Rectangle|Frame$/i.test(n.name));
minfigma.log("Default-named layers: " + unnamed.length);
`;

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  activeTab,
  mode = 'design',
  document,
  page,
  filePath,
  dirty,
  canUndo,
  canRedo,
  selectedIds,
  renamingNodeId,
  onRenameDoc,
  onUndo,
  onRedo,
  onSave,
  onOpenFileBrowser,
  onOpenVariablesModal,
  onExportSvg,
  onExportPng,
  onExportTokens,
  onMinimizeUi,
  onStartRename,
  onFinishRename,
  onRenameNode,
  onReparentNode,
  onSelect,
  onContextMenuNode,
  onSelectPage,
  onAddPage,
  onDeletePage,
  onRenamePage,
  onToggleVisible,
  onToggleLock,
  onInstantiateComponent,
  onDeleteStyle,
  onInsertImage,
  onSetVariableMode,
  onUpdateColorVariable,
  onAddVariable,
  onDeleteVariable,
  onValidatePluginManifest,
  onDispatch,
  onReplyComment,
  onResolveComment,
  onDeleteComment,
  onFocusCoords,
}) => {
  const [nameDraft, setNameDraft] = React.useState(document.name);
  const [fileMenuOpen, setFileMenuOpen] = React.useState(false);
  const [pagesExpanded, setPagesExpanded] = React.useState(true);
  const [layersExpanded, setLayersExpanded] = React.useState(true);
  const [layerFilterOpen, setLayerFilterOpen] = React.useState(false);
  const [collapsedIds, setCollapsedIds] = React.useState<Record<string, boolean>>({});
  const [layerFilter, setLayerFilter] = React.useState('');
  const [assetQuery, setAssetQuery] = React.useState('');
  const [assetsExpanded, setAssetsExpanded] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [replaceQuery, setReplaceQuery] = React.useState('');
  const [renameDraft, setRenameDraft] = React.useState('');
  const [draggedLayerId, setDraggedLayerId] = React.useState<string | null>(null);
  const [dropOverLayerId, setDropOverLayerId] = React.useState<string | null>(null);
  const [newVarName, setNewVarName] = React.useState('');
  const [manifestDraft, setManifestDraft] = React.useState(SAMPLE_PLUGIN_MANIFEST);
  const [pluginCode, setPluginCode] = React.useState(SAMPLE_PLUGIN_CODE);
  const [manifestResult, setManifestResult] = React.useState<{ ok: boolean; msg: string } | null>(null);
  const [pluginLogs, setPluginLogs] = React.useState<string[]>([]);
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

  const components = React.useMemo(() => {
    const list = Object.values(page.nodes).filter((n) => n.kind === 'COMPONENT');
    const q = assetQuery.trim().toLowerCase();
    return q ? list.filter((c) => c.name.toLowerCase().includes(q)) : list;
  }, [page, assetQuery]);

  const readyForDevNodes = React.useMemo(
    () => Object.values(page.nodes).filter((n) => n.dev?.ready_for_dev),
    [page.nodes],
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
      .slice(0, 80);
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

  const runSandboxedPlugin = async () => {
    const logs: string[] = [];
    try {
      const manifest = (await onValidatePluginManifest(manifestDraft)) as {
        name: string;
        permissions: string[];
      };
      const perms = new Set(manifest.permissions);
      const api = {
        log: (msg: unknown) => logs.push(String(msg)),
        listNodes: () => {
          if (!perms.has('read_document')) {
            throw new Error('Permission denied: read_document required');
          }
          return Object.values(page.nodes).map((n) => ({
            id: n.id,
            name: n.name,
            kind: n.kind,
            x: n.x,
            y: n.y,
            width: n.width,
            height: n.height,
            text: n.text,
          }));
        },
        updateNodeName: async (nodeId: string, nextName: string) => {
          if (!perms.has('write_document')) {
            throw new Error('Permission denied: write_document required');
          }
          await onDispatch({
            type: 'UPDATE_NODE',
            node_id: nodeId,
            patch: { name: String(nextName) },
            record_history: true,
          });
        },
      };
      const fn = new Function('minfigma', `"use strict"; return (async () => { ${pluginCode} })();`);
      await fn(api);
      setManifestResult({ ok: true, msg: `Executed "${manifest.name}" successfully` });
      setPluginLogs(logs.length > 0 ? logs : ['Completed with no log output.']);
    } catch (err) {
      setManifestResult({ ok: false, msg: String(err) });
      setPluginLogs(logs);
    }
  };

  const kindIcon = (kind: StudioNode['kind']) => {
    switch (kind) {
      case 'FRAME':
        return <Frame size={12} strokeWidth={1.75} />;
      case 'SECTION':
        return <LayoutGrid size={12} strokeWidth={1.75} />;
      case 'SLICE':
        return <Crop size={12} strokeWidth={1.75} />;
      case 'COMPONENT':
      case 'COMPONENT_SET':
      case 'INSTANCE':
        return <Component size={12} strokeWidth={1.75} />;
      case 'ELLIPSE':
        return <Circle size={12} strokeWidth={1.75} />;
      case 'TEXT':
        return <Type size={12} strokeWidth={1.75} />;
      case 'IMAGE':
        return <ImageIcon size={12} strokeWidth={1.75} />;
      case 'VECTOR':
        return <PenTool size={12} strokeWidth={1.75} />;
      case 'STICKY_NOTE':
        return <StickyNote size={12} strokeWidth={1.75} />;
      case 'SLIDE':
        return <Presentation size={12} strokeWidth={1.75} />;
      case 'GROUP':
        return <Box size={12} strokeWidth={1.75} />;
      default:
        return <Square size={12} strokeWidth={1.75} />;
    }
  };

  const titleByTab: Record<NavRailTab, string> = {
    files: 'File & Pages',
    layers: 'Layers',
    assets: 'Assets',
    variables: 'Variables',
    plugins: 'Tools & Plugins',
    search: 'Find & Replace',
    comments: 'Comments',
  };

  const saveStatusText = dirty
    ? filePath
      ? 'Unsaved changes'
      : 'Unsaved draft'
    : filePath
      ? 'Saved locally'
      : 'Drafts';

  return (
    <aside className="sidebar" aria-label={titleByTab[activeTab]}>
      {/* UI3 File Header inside Left Sidebar */}
      <div className="sidebar-file-header">
        <div className="sidebar-file-row">
          <div className="doc-title-wrap">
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
            <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
              <IconButton
                title="File Options"
                onClick={(e) => {
                  e.stopPropagation();
                  setFileMenuOpen((v) => !v);
                }}
              >
                <ChevronDown size={12} />
              </IconButton>
              {fileMenuOpen && (
                <div
                  className="popover-menu"
                  style={{ top: 28, left: -80 }}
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
                    <span>Save local copy...</span>
                    <span className="menu-shortcut">Ctrl+Shift+S</span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      setFileMenuOpen(false);
                      onOpenFileBrowser('files');
                    }}
                  >
                    <span>File browser &amp; templates...</span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      setFileMenuOpen(false);
                      onOpenFileBrowser('history');
                    }}
                  >
                    <span>Show version history</span>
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
                    <span>Export page SVG...</span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      setFileMenuOpen(false);
                      onExportPng();
                    }}
                  >
                    <span>Export viewport PNG...</span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      setFileMenuOpen(false);
                      onExportTokens();
                    }}
                  >
                    <span>Export design tokens...</span>
                  </button>
                </div>
              )}
            </div>
          </div>
          <IconButton title="Minimize UI (Ctrl+\)" onClick={onMinimizeUi}>
            <PanelLeftClose size={14} strokeWidth={1.75} />
          </IconButton>
        </div>

        <div className="sidebar-meta-row">
          <span
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--text-muted)' }}
            title={filePath || 'Local document'}
          >
            <span>{saveStatusText}</span>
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
              <Undo2 size={11} />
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
              <Redo2 size={11} />
            </button>
          </span>
        </div>

        {mode === 'dev' && (
          <div
            style={{
              marginTop: 6,
              padding: '5px 8px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 11,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 500 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 18,
                  height: 18,
                  borderRadius: 4,
                  background: 'var(--dev-accent)',
                  color: '#fff',
                }}
              >
                <Code2 size={11} />
              </span>
              <span>Ready for dev</span>
            </span>
            <span className="statusbar-mono" style={{ color: 'var(--text-muted)', fontSize: 11 }}>
              {readyForDevNodes.length}
            </span>
          </div>
        )}
      </div>

      {(activeTab === 'layers' || activeTab === 'files') && (
        <div className="panel-scroll">
          {/* Pages Section */}
          <div className="panel-section" style={{ padding: pagesExpanded ? '8px 0 10px' : '8px 0 6px' }}>
            <div
              className="panel-header"
              style={{ marginBottom: pagesExpanded ? 4 : 0, padding: '0 10px 0 8px' }}
            >
              <button
                type="button"
                className="icon-btn"
                style={{ padding: '0 4px', height: 22, color: 'var(--text-primary)', fontWeight: 600 }}
                onClick={() => setPagesExpanded((v) => !v)}
              >
                {pagesExpanded ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                <span>Pages</span>
              </button>
              <IconButton title="Add Page" onClick={onAddPage}>
                <Plus size={13} />
              </IconButton>
            </div>
            {pagesExpanded && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {document.pages.map((p) => {
                  const isActive = p.id === document.active_page_id;
                  return (
                    <div
                      key={p.id}
                      className={`page-row${isActive ? ' active' : ''}`}
                      onClick={() => onSelectPage(p.id)}
                      onDoubleClick={() => {
                        const next = window.prompt('Rename page', p.name);
                        if (next && next.trim()) onRenamePage(p.id, next.trim());
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          minWidth: 0,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <FileText
                          size={12}
                          style={{
                            color: isActive ? 'var(--accent)' : 'var(--text-muted)',
                            flexShrink: 0,
                          }}
                        />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.name}
                        </span>
                      </span>
                      {document.pages.length > 1 && (
                        <button
                          type="button"
                          className="icon-btn page-delete-btn"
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
                  );
                })}
              </div>
            )}
          </div>

          {/* Layers Section */}
          <div
            style={{
              padding: '8px 10px 4px 8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <button
              type="button"
              className="icon-btn"
              style={{ padding: '0 4px', height: 22, color: 'var(--text-primary)', fontWeight: 600 }}
              onClick={() => setLayersExpanded((v) => !v)}
            >
              {layersExpanded ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
              <span>Layers</span>
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <IconButton
                active={layerFilterOpen}
                title="Filter Layers"
                onClick={() => {
                  setLayerFilterOpen((v) => {
                    if (v) setLayerFilter('');
                    return !v;
                  });
                }}
              >
                <Search size={12} />
              </IconButton>
              <IconButton title="Collapse All Layers" onClick={collapseAllLayers}>
                <Minimize2 size={12} />
              </IconButton>
            </div>
          </div>

          {layersExpanded && (
            <>
              {layerFilterOpen && (
                <div style={{ padding: '2px 10px 6px' }}>
                  <label className="field-box">
                    <Search size={12} style={{ color: 'var(--text-muted)' }} />
                    <input
                      autoFocus
                      className="field-input"
                      placeholder="Filter layers..."
                      value={layerFilter}
                      onChange={(e) => setLayerFilter(e.target.value)}
                    />
                    {layerFilter && (
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ height: 16, minWidth: 16, padding: 0 }}
                        onClick={() => setLayerFilter('')}
                      >
                        <X size={10} />
                      </button>
                    )}
                  </label>
                </div>
              )}

              <div
                style={{ paddingBottom: 18, minHeight: 80 }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedLayerId && e.target === e.currentTarget) {
                    onReparentNode(draggedLayerId, null);
                  }
                  setDraggedLayerId(null);
                  setDropOverLayerId(null);
                }}
              >
                {flatRows.length === 0 ? (
                  <div style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: 11 }}>
                    {Object.keys(page.nodes).length === 0
                      ? 'Empty page'
                      : 'No matching layers'}
                  </div>
                ) : (
                  flatRows.map(({ node, depth, hasChildren }) => {
                    const selected = selectedIds.includes(node.id);
                    const isComp =
                      node.kind === 'COMPONENT' ||
                      node.kind === 'COMPONENT_SET' ||
                      node.kind === 'INSTANCE';
                    const isRenaming = renamingNodeId === node.id;
                    const isCollapsed = Boolean(collapsedIds[node.id]);
                    const isContainer =
                      node.kind === 'FRAME' ||
                      node.kind === 'SECTION' ||
                      node.kind === 'GROUP' ||
                      node.kind === 'COMPONENT' ||
                      node.kind === 'COMPONENT_SET' ||
                      node.kind === 'SLIDE';

                    return (
                      <div
                        key={node.id}
                        draggable={!isRenaming}
                        onDragStart={(e) => {
                          e.stopPropagation();
                          setDraggedLayerId(node.id);
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (draggedLayerId && draggedLayerId !== node.id) {
                            setDropOverLayerId(node.id);
                          }
                        }}
                        onDragLeave={() => {
                          if (dropOverLayerId === node.id) setDropOverLayerId(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (draggedLayerId && draggedLayerId !== node.id) {
                            if (isContainer) {
                              onReparentNode(draggedLayerId, node.id);
                            } else {
                              const parentList = node.parent_id
                                ? page.nodes[node.parent_id]?.children ?? []
                                : page.root_ids;
                              const idx = parentList.indexOf(node.id);
                              onReparentNode(draggedLayerId, node.parent_id, idx >= 0 ? idx : undefined);
                            }
                          }
                          setDraggedLayerId(null);
                          setDropOverLayerId(null);
                        }}
                        className={`layer-row${selected ? ' selected' : ''}${isComp ? ' component' : ''}${
                          dropOverLayerId === node.id ? ' drop-target' : ''
                        }`}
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
                          onStartRename(node.id);
                        }}
                        onContextMenu={(e) => onContextMenuNode(e, node.id)}
                      >
                        {hasChildren ? (
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ height: 18, minWidth: 14, padding: 0, color: 'var(--text-muted)' }}
                            aria-label={isCollapsed ? 'Expand layer' : 'Collapse layer'}
                            onClick={(e) => {
                              e.stopPropagation();
                              setCollapsedIds((prev) => ({ ...prev, [node.id]: !prev[node.id] }));
                            }}
                          >
                            {isCollapsed ? <ChevronRight size={10} /> : <ChevronDown size={10} />}
                          </button>
                        ) : (
                          <span style={{ width: 14, flexShrink: 0 }} />
                        )}
                        <span
                          style={{
                            display: 'inline-flex',
                            color: isComp ? 'var(--component-accent)' : 'var(--text-muted)',
                            flexShrink: 0,
                          }}
                        >
                          {kindIcon(node.kind)}
                        </span>
                        {isRenaming ? (
                          <input
                            autoFocus
                            className="field-input"
                            style={{
                              background: 'var(--surface-1)',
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
                            style={{ height: 18, minWidth: 18, padding: 0 }}
                            title={node.locked ? 'Unlock' : 'Lock'}
                            onClick={() => onToggleLock(node.id, !node.locked)}
                          >
                            {node.locked ? <Lock size={10} /> : <Unlock size={10} />}
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ height: 18, minWidth: 18, padding: 0 }}
                            title={node.visible ? 'Hide' : 'Show'}
                            onClick={() => onToggleVisible(node.id, !node.visible)}
                          >
                            {node.visible ? <Eye size={10} /> : <EyeOff size={10} />}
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
          {/* Figma UI3 Assets Search Bar */}
          <div
            style={{
              padding: '10px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              borderBottom: '1px solid var(--border)',
            }}
          >
            <label className="field-box" style={{ flex: 1, height: 28, borderRadius: 6 }}>
              <Search size={12} style={{ color: 'var(--text-muted)' }} />
              <input
                className="field-input"
                placeholder="Search all libraries"
                value={assetQuery}
                onChange={(e) => setAssetQuery(e.target.value)}
              />
            </label>
            <IconButton title="Filter components" onClick={() => setAssetsExpanded((v) => !v)}>
              <SlidersHorizontal size={13} />
            </IconButton>
          </div>

          <div className="panel-section">
            <div
              className="panel-header"
              style={{ cursor: 'pointer', marginBottom: assetsExpanded ? 8 : 0 }}
              onClick={() => setAssetsExpanded((v) => !v)}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 600 }}>Created in this file</div>
                <div style={{ fontSize: 11, fontWeight: 400, color: 'var(--text-muted)' }}>
                  {components.length} component{components.length === 1 ? '' : 's'}
                </div>
              </div>
              {assetsExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            </div>

            {assetsExpanded && (
              <>
                {components.length === 0 ? (
                  <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                    Select any Frame or Layer and click &ldquo;Create Component&rdquo; in the right sidebar to reuse it here.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {components.map((comp) => {
                      const fill = comp.fills[0];
                      const previewBg =
                        fill?.type === 'SOLID' ? colorToHex(fill.color) : 'var(--surface-3)';
                      return (
                        <button
                          key={comp.id}
                          type="button"
                          onClick={() => onInstantiateComponent(comp.id)}
                          title={`Click to insert instance of ${comp.name}`}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 5,
                            padding: 6,
                            background: 'var(--surface-2)',
                            border: '1px solid transparent',
                            borderRadius: 'var(--radius-sm)',
                            cursor: 'pointer',
                            textAlign: 'left',
                            color: 'var(--text-primary)',
                          }}
                        >
                          <div
                            style={{
                              width: '100%',
                              height: 54,
                              borderRadius: 4,
                              background: 'var(--app-bg)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: 8,
                            }}
                          >
                            <div
                              style={{
                                width: '82%',
                                height: Math.max(14, Math.min(32, Math.round((comp.height / Math.max(1, comp.width)) * 54))),
                                borderRadius: Math.min(8, comp.corner_radii.top_left),
                                background: previewBg,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 9,
                                color: '#fff',
                                overflow: 'hidden',
                              }}
                            />
                          </div>
                          <div
                            style={{
                              fontSize: 11,
                              fontWeight: 500,
                              color: 'var(--component-accent)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              width: '100%',
                            }}
                          >
                            {comp.name}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>

          <PanelSection title={`Shared Styles (${(document.styles ?? []).length})`}>
            {(document.styles ?? []).length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                Save reusable Color, Text, or Effect styles from the right inspector when a layer is selected.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {(document.styles ?? []).map((st) => (
                  <div
                    key={st.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '4px 8px',
                      background: 'var(--surface-2)',
                      borderRadius: 'var(--radius-xs)',
                      fontSize: 11,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {st.kind.type === 'COLOR' && st.kind.paint.type === 'SOLID' && (
                        <span
                          style={{
                            width: 12,
                            height: 12,
                            borderRadius: '50%',
                            background: colorToHex(st.kind.paint.color),
                            border: '1px solid var(--border-strong)',
                          }}
                        />
                      )}
                      <span>{st.name}</span>
                    </div>
                    <IconButton title="Delete Style" onClick={() => onDeleteStyle(st.id)}>
                      <Trash2 size={11} />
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
          <PanelSection
            title="Variable Collections"
            action={
              <IconButton primary onClick={onOpenVariablesModal}>
                <Sliders size={11} />
                <span>Open Table</span>
              </IconButton>
            }
          >
            {document.collections.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                No variable collections in this document. Click &ldquo;Open Table&rdquo; to manage variables and modes.
              </div>
            ) : (
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                {document.collections.length} collection(s) active.
              </div>
            )}
          </PanelSection>

          {document.collections.map((col) => (
            <PanelSection
              key={col.id}
              title={col.name}
              action={
                <select
                  className="field-select"
                  style={{ width: 108, height: 22 }}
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
                  const hex = activeVal?.type === 'COLOR' ? colorToHex(activeVal.value) : '#0D99FF';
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
                      {activeVal?.type === 'COLOR' ? (
                        <ColorField
                          hex={hex}
                          onChange={(nextHex) =>
                            onUpdateColorVariable(col.id, v.id, col.active_mode_id, nextHex)
                          }
                        />
                      ) : (
                        <div className="statusbar-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                          {activeVal ? `${activeVal.type}: ${String(activeVal.value)}` : 'Unset'}
                        </div>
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
                      background: 'var(--surface-2)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '4px 6px',
                      height: 24,
                    }}
                  />
                  <IconButton
                    subtle
                    title="Add Color Variable"
                    onClick={() => {
                      if (newVarName.trim()) {
                        onAddVariable(col.id, newVarName.trim(), '#0D99FF');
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
          <PanelSection title="Sandboxed Plugin Host">
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Manifest (`read_document`, `write_document`, `export_assets`) validated in Rust before capability-checked execution:
            </div>
            <textarea
              rows={6}
              className="field-textarea statusbar-mono"
              value={manifestDraft}
              onChange={(e) => setManifestDraft(e.target.value)}
            />
            <div style={{ fontSize: 11, fontWeight: 600, marginTop: 8, marginBottom: 4 }}>Plugin Script</div>
            <textarea
              rows={5}
              className="field-textarea statusbar-mono"
              value={pluginCode}
              onChange={(e) => setPluginCode(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              <IconButton
                subtle
                onClick={async () => {
                  try {
                    const parsed = (await onValidatePluginManifest(manifestDraft)) as {
                      name: string;
                      permissions: string[];
                    };
                    setManifestResult({
                      ok: true,
                      msg: `Valid manifest: ${parsed.name} (${parsed.permissions.join(', ')})`,
                    });
                  } catch (err) {
                    setManifestResult({ ok: false, msg: String(err) });
                  }
                }}
              >
                <CheckCircle2 size={12} />
                <span>Validate</span>
              </IconButton>
              <IconButton primary onClick={() => void runSandboxedPlugin()}>
                <Play size={12} />
                <span>Run Plugin</span>
              </IconButton>
            </div>
            {manifestResult && (
              <div
                style={{
                  marginTop: 8,
                  padding: 8,
                  borderRadius: 'var(--radius-xs)',
                  background: 'var(--surface-2)',
                  border: `1px solid ${manifestResult.ok ? 'var(--success)' : 'var(--danger)'}`,
                  color: manifestResult.ok ? 'var(--success)' : 'var(--danger)',
                  fontSize: 11,
                }}
              >
                {manifestResult.msg}
              </div>
            )}
            {pluginLogs.length > 0 && (
              <div className="code-block" style={{ marginTop: 8 }}>
                {pluginLogs.join('\n')}
              </div>
            )}
          </PanelSection>

          <PanelSection title="MCP Server (Stdio)">
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Connect coding agents locally over stdio JSON-RPC:
            </div>
            <div className="code-block">min-figma mcp ./project.minfigma</div>
          </PanelSection>
        </div>
      )}

      {activeTab === 'search' && (
        <div className="panel-scroll">
          <PanelSection title="Find & Replace">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label className="field-box">
                <Search size={12} style={{ color: 'var(--text-muted)' }} />
                <input
                  autoFocus
                  className="field-input"
                  placeholder="Find layers or text..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </label>
              <div style={{ display: 'flex', gap: 4 }}>
                <input
                  className="field-input"
                  placeholder="Replace text with..."
                  value={replaceQuery}
                  onChange={(e) => setReplaceQuery(e.target.value)}
                  style={{
                    flex: 1,
                    background: 'var(--surface-2)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '4px 7px',
                    height: 24,
                  }}
                />
                <IconButton
                  subtle
                  disabled={!searchQuery.trim()}
                  onClick={() => {
                    const q = searchQuery.trim();
                    if (!q) return;
                    const updates = searchResults
                      .filter((n) => n.text && n.text.toLowerCase().includes(q.toLowerCase()))
                      .map((n) => [
                        n.id,
                        { text: n.text!.replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), replaceQuery) },
                      ]);
                    if (updates.length > 0) {
                      void onDispatch({ type: 'BATCH_UPDATE_NODES', updates, record_history: true });
                    }
                  }}
                >
                  Replace All
                </IconButton>
              </div>
            </div>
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
          <PanelSection title={`Comments (${(page.comments ?? []).length})`}>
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
                          background: 'var(--surface-1)',
                          borderRadius: 'var(--radius-sm)',
                          padding: '4px 6px',
                          height: 24,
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
