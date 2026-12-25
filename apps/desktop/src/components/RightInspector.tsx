import React from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignJustify,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowRight,
  Check,
  ChevronDown,
  Code2,
  Component,
  Copy,
  CornerUpLeft,
  Download,
  Droplet,
  Eye,
  EyeOff,
  FlipHorizontal,
  FlipVertical,
  LayoutGrid,
  Link2,
  Lock,
  Maximize2,
  Minus,
  MoreHorizontal,
  Play,
  Plus,
  Presentation,
  RotateCw,
  Scan,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Unlink,
  Unlock,
} from 'lucide-react';
import {
  AutoLayoutMode,
  AxisSizing,
  BlendMode,
  colorToHex,
  ConstraintAxis,
  DevInspection,
  Effect,
  hexToColor,
  ImageScaleMode,
  InspectorTab,
  Interaction,
  LayoutAlign,
  Page,
  Paint,
  Stroke,
  StudioDocument,
  StudioMode,
  StudioNode,
  TextAutoResize,
  TextDecoration,
  ToolKind,
} from '../types/studio';
import { ColorVarOption } from './ui/ColorPickerPopover';
import { ColorField, IconButton, NumberField, PanelSection } from './ui/Controls';

interface RightInspectorProps {
  mode: StudioMode;
  tool: ToolKind;
  inspectorTab: InspectorTab;
  onSetInspectorTab: (tab: InspectorTab) => void;
  onToggleDevMode: () => void;
  document: StudioDocument;
  page: Page;
  selectedNodes: StudioNode[];
  inspection: DevInspection | null;
  tokensJson: string;
  zoom: number;
  propertyLabels: boolean;
  showRulers: boolean;
  onTogglePropertyLabels: () => void;
  onToggleRulers: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoom100: () => void;
  onFitCanvas: () => void;
  onPatchNode: (nodeId: string, patch: Record<string, unknown>) => void;
  onBatchPatchNodes: (updates: Array<[string, Record<string, unknown>]>) => void;
  onDispatch: (cmd: unknown) => Promise<void>;
  onSetPageBackground: (hex: string) => void;
  onAlign: (align: string) => void;
  onAlignToParent: (nodeId: string, align: string) => void;
  onDistribute: (axis: 'HORIZONTAL' | 'VERTICAL') => void;
  onMakeComponent: (nodeId: string) => void;
  onOpenVariablesModal: () => void;
  onSaveAs: () => void;
  onExportSvg: () => void;
  onExportNodeSvg: (nodeId: string, name: string) => void;
  onExportPng: () => void;
  onExportTokens: () => void;
  onPlayPrototype: () => void;
  onPresentSlides: () => void;
  onInsertPresetFrame: (name: string, w: number, h: number) => void;
}

const FRAME_PRESETS: Array<{ group: string; items: Array<{ name: string; w: number; h: number }> }> = [
  {
    group: 'Phone',
    items: [
      { name: 'iPhone 16', w: 393, h: 852 },
      { name: 'iPhone 16 Pro Max', w: 440, h: 956 },
      { name: 'Android Compact', w: 412, h: 915 },
    ],
  },
  {
    group: 'Tablet & Desktop',
    items: [
      { name: 'iPad Pro 11"', w: 834, h: 1194 },
      { name: 'MacBook Air', w: 1280, h: 832 },
      { name: 'Desktop', w: 1440, h: 1024 },
    ],
  },
  {
    group: 'Presentation & Social',
    items: [
      { name: 'Slide 16:9', w: 1920, h: 1080 },
      { name: 'Instagram Post', w: 1080, h: 1080 },
    ],
  },
];

function collectPageColors(page: Page): string[] {
  const seen = new Set<string>();
  for (const n of Object.values(page.nodes)) {
    for (const f of n.fills) {
      if (f.type === 'SOLID') seen.add(colorToHex(f.color).toUpperCase());
    }
    for (const s of n.strokes) {
      if (s.paint.type === 'SOLID') seen.add(colorToHex(s.paint.color).toUpperCase());
    }
  }
  return Array.from(seen);
}

export const RightInspector: React.FC<RightInspectorProps> = ({
  mode,
  tool,
  inspectorTab,
  onSetInspectorTab,
  onToggleDevMode,
  document,
  page,
  selectedNodes,
  inspection,
  tokensJson,
  zoom,
  propertyLabels,
  showRulers,
  onTogglePropertyLabels,
  onToggleRulers,
  onZoomIn,
  onZoomOut,
  onZoom100,
  onFitCanvas,
  onPatchNode,
  onBatchPatchNodes,
  onDispatch,
  onSetPageBackground,
  onAlign,
  onAlignToParent,
  onDistribute,
  onMakeComponent,
  onOpenVariablesModal,
  onSaveAs,
  onExportSvg,
  onExportNodeSvg,
  onExportPng,
  onExportTokens,
  onPlayPrototype,
  onPresentSlides,
  onInsertPresetFrame,
}) => {
  const [copied, setCopied] = React.useState(false);
  const [zoomMenuOpen, setZoomMenuOpen] = React.useState(false);
  const [shareMenuOpen, setShareMenuOpen] = React.useState(false);
  const [independentCorners, setIndependentCorners] = React.useState(false);
  const [independentPadding, setIndependentPadding] = React.useState(false);
  const [showConstraints, setShowConstraints] = React.useState(false);
  const [showBlendMode, setShowBlendMode] = React.useState(false);
  const [showTypeSettings, setShowTypeSettings] = React.useState(false);
  const [exportScale, setExportScale] = React.useState<'1x' | '2x' | '3x'>('1x');
  const [exportFormat, setExportFormat] = React.useState<'PNG' | 'SVG' | 'JSON'>('PNG');
  const [devViewMode, setDevViewMode] = React.useState<'code' | 'list'>('code');
  const [devLang, setDevLang] = React.useState<'CSS' | 'Swift' | 'Android'>('CSS');
  const [devPluginsTab, setDevPluginsTab] = React.useState<'inspect' | 'plugins'>('inspect');
  const [newVariantKey, setNewVariantKey] = React.useState('');
  const [newVariantVal, setNewVariantVal] = React.useState('');
  const [newLinkLabel, setNewLinkLabel] = React.useState('');
  const [newLinkUrl, setNewLinkUrl] = React.useState('');

  React.useEffect(() => {
    if (!zoomMenuOpen && !shareMenuOpen) return;
    const close = () => {
      setZoomMenuOpen(false);
      setShareMenuOpen(false);
    };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [zoomMenuOpen, shareMenuOpen]);

  const node = selectedNodes.length === 1 ? selectedNodes[0] : null;
  const pageColors = React.useMemo(() => collectPageColors(page), [page]);

  const frames = React.useMemo(
    () =>
      Object.values(page.nodes).filter(
        (n) => n.kind === 'FRAME' || n.kind === 'SLIDE' || n.kind === 'COMPONENT',
      ),
    [page],
  );
  const components = React.useMemo(
    () => Object.values(page.nodes).filter((n) => n.kind === 'COMPONENT'),
    [page],
  );
  const allVariables = React.useMemo(
    () =>
      document.collections.flatMap((c) =>
        c.variables.map((v) => ({
          ...v,
          collectionId: c.id,
          collectionName: c.name,
          activeVal: v.values_by_mode[c.active_mode_id],
        })),
      ),
    [document.collections],
  );
  const colorVars: ColorVarOption[] = React.useMemo(
    () =>
      allVariables
        .filter((v) => v.activeVal?.type === 'COLOR')
        .map((v) => ({
          id: v.id,
          name: v.name,
          hex: colorToHex((v.activeVal as { type: 'COLOR'; value: ReturnType<typeof hexToColor> }).value),
        })),
    [allVariables],
  );
  const numberVars = React.useMemo(
    () => allVariables.filter((v) => v.activeVal?.type === 'NUMBER'),
    [allVariables],
  );
  const stringVars = React.useMemo(
    () => allVariables.filter((v) => v.activeVal?.type === 'STRING'),
    [allVariables],
  );

  const createColorVar = (hex: string) => {
    const col = document.collections[0];
    if (col) {
      void onDispatch({
        type: 'ADD_VARIABLE',
        collection_id: col.id,
        name: `color/${col.variables.length + 1}`,
        value: { type: 'COLOR', value: hexToColor(hex) },
      });
    } else {
      onOpenVariablesModal();
    }
  };

  const triggerExport = (targetNode?: StudioNode | null) => {
    if (exportFormat === 'SVG') {
      if (targetNode) onExportNodeSvg(targetNode.id, targetNode.name);
      else onExportSvg();
    } else if (exportFormat === 'JSON') {
      onExportTokens();
    } else {
      onExportPng();
    }
  };

  const renderHeader = () => (
    <>
      <div className="inspector-top-row">
        <div
          style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
          title="100% local-first workspace"
        >
          <span className="workspace-avatar">L</span>
          <ChevronDown size={11} style={{ color: 'var(--text-muted)' }} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, position: 'relative' }}>
          {mode === 'slides' ? (
            <IconButton title="Present Slide Deck" onClick={onPresentSlides}>
              <Presentation size={13} />
            </IconButton>
          ) : (
            <IconButton title="Present Prototype (Ctrl+Enter)" onClick={onPlayPrototype}>
              <Play size={13} />
              <ChevronDown size={10} style={{ color: 'var(--text-muted)' }} />
            </IconButton>
          )}

          <IconButton
            primary
            share
            title="Share & Export"
            onClick={(e) => {
              e.stopPropagation();
              setZoomMenuOpen(false);
              setShareMenuOpen((v) => !v);
            }}
          >
            <span>Share</span>
          </IconButton>

          {shareMenuOpen && (
            <div
              className="popover-menu"
              style={{ top: 32, right: 0 }}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setShareMenuOpen(false);
                  onSaveAs();
                }}
              >
                <span>Save portable .minfigma...</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setShareMenuOpen(false);
                  onExportSvg();
                }}
              >
                <span>Export page SVG...</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setShareMenuOpen(false);
                  onExportPng();
                }}
              >
                <span>Export PNG snapshot...</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setShareMenuOpen(false);
                  onExportTokens();
                }}
              >
                <span>Export W3C tokens JSON...</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="inspector-tabs-row">
        {inspectorTab === 'dev' ? (
          <div className="ui3-pill-tabs" role="tablist" aria-label="Dev Mode Tabs">
            <button
              type="button"
              role="tab"
              aria-selected={devPluginsTab === 'inspect'}
              className={`ui3-pill-tab${devPluginsTab === 'inspect' ? ' active' : ''}`}
              onClick={() => setDevPluginsTab('inspect')}
            >
              Inspect
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={devPluginsTab === 'plugins'}
              className={`ui3-pill-tab${devPluginsTab === 'plugins' ? ' active' : ''}`}
              onClick={() => setDevPluginsTab('plugins')}
            >
              Plugins
            </button>
          </div>
        ) : (
          <div className="ui3-pill-tabs" role="tablist" aria-label="Inspector Mode">
            {(['design', 'prototype'] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={inspectorTab === t}
                className={`ui3-pill-tab${inspectorTab === t ? ' active' : ''}`}
                onClick={() => onSetInspectorTab(t)}
              >
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        )}

        <div style={{ position: 'relative' }}>
          <IconButton
            title="Zoom & View Options"
            onClick={(e) => {
              e.stopPropagation();
              setShareMenuOpen(false);
              setZoomMenuOpen((v) => !v);
            }}
          >
            <span className="statusbar-mono" style={{ fontSize: 11 }}>{Math.round(zoom * 100)}%</span>
            <ChevronDown size={10} />
          </IconButton>

          {zoomMenuOpen && (
            <div
              className="popover-menu"
              style={{ top: 28, right: 0 }}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onZoomIn();
                  setZoomMenuOpen(false);
                }}
              >
                <span>Zoom in</span>
                <span className="menu-shortcut">Ctrl++</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onZoomOut();
                  setZoomMenuOpen(false);
                }}
              >
                <span>Zoom out</span>
                <span className="menu-shortcut">Ctrl+-</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onZoom100();
                  setZoomMenuOpen(false);
                }}
              >
                <span>Zoom to 100%</span>
                <span className="menu-shortcut">Ctrl+0</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onFitCanvas();
                  setZoomMenuOpen(false);
                }}
              >
                <span>Zoom to fit</span>
                <span className="menu-shortcut">Shift+1</span>
              </button>
              <div className="menu-sep" />
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onToggleRulers();
                  setZoomMenuOpen(false);
                }}
              >
                <span>Rulers</span>
                <span className="menu-shortcut">{showRulers ? 'On' : 'Off'}</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onTogglePropertyLabels();
                  setZoomMenuOpen(false);
                }}
              >
                <span>Property labels</span>
                <span className="menu-shortcut">{propertyLabels ? 'On' : 'Off'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {node && (
        <div className="inspector-object-header">
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span>
                {node.kind.replace('_', ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}
              </span>
              <ChevronDown size={11} style={{ color: 'var(--text-muted)' }} />
            </div>
            {inspectorTab === 'dev' && node.auto_layout.mode !== 'NONE' && (
              <div style={{ fontSize: 11, fontWeight: 400, color: 'var(--text-muted)', marginTop: 2 }}>
                Frame with auto layout
              </div>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {inspectorTab !== 'dev' &&
              node.kind !== 'COMPONENT' &&
              node.kind !== 'INSTANCE' &&
              node.kind !== 'COMPONENT_SET' && (
                <IconButton title="Create Component" onClick={() => onMakeComponent(node.id)}>
                  <Component size={13} />
                </IconButton>
              )}
            <IconButton
              active={inspectorTab === 'dev'}
              title="Toggle Dev Mode Inspect (Shift+D)"
              onClick={onToggleDevMode}
            >
              <Code2 size={13} />
            </IconButton>
            <IconButton title="More actions" onClick={onTogglePropertyLabels}>
              <MoreHorizontal size={13} />
            </IconButton>
          </div>
        </div>
      )}
    </>
  );

  // DEV MODE INSPECTOR
  if (inspectorTab === 'dev') {
    const devSnippet = (() => {
      if (!inspection) return '';
      if (devLang === 'Swift') {
        return `// ${inspection.name}\n.frame(width: ${Math.round(inspection.width)}, height: ${Math.round(inspection.height)})`;
      }
      if (devLang === 'Android') {
        return `<!-- ${inspection.name} -->\nandroid:layout_width="${Math.round(inspection.width)}dp"\nandroid:layout_height="${Math.round(inspection.height)}dp"`;
      }
      return inspection.css;
    })();

    return (
      <aside className="inspector" aria-label="Developer Mode Inspector">
        {renderHeader()}
        <div className="panel-scroll">
          {devPluginsTab === 'plugins' ? (
            <PanelSection title="Dev Mode Plugins & Tokens" action={<IconButton onClick={onExportTokens}><Download size={12} /></IconButton>}>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 8 }}>
                Live W3C Design Tokens synced from Rust core:
              </div>
              <div className="code-block" style={{ maxHeight: 360, overflow: 'auto' }}>
                {tokensJson}
              </div>
            </PanelSection>
          ) : !inspection || !node ? (
            <PanelSection title="Inspect & Handoff">
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                Select any layer or frame to inspect box model spacing, CSS/Swift/Android specs, and token bindings.
              </div>
            </PanelSection>
          ) : (
            <>
              <PanelSection
                title="Status"
                action={
                  <IconButton
                    active={node.dev.ready_for_dev}
                    onClick={() =>
                      onPatchNode(node.id, {
                        dev: { ...node.dev, ready_for_dev: !node.dev.ready_for_dev },
                      })
                    }
                  >
                    <Check size={12} />
                    <span>{node.dev.ready_for_dev ? 'Ready for dev' : 'Mark ready'}</span>
                  </IconButton>
                }
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                  <span style={{ fontWeight: 500 }}>{inspection.name}</span>
                  <span className="statusbar-mono" style={{ color: 'var(--text-muted)' }}>
                    {Math.round(inspection.width)} × {Math.round(inspection.height)}
                  </span>
                </div>
              </PanelSection>

              {/* Figma Dev Mode Box Model + List/Code + Language Selector */}
              <PanelSection title="Layer properties">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="box-model-outer">
                    <span style={{ position: 'absolute', top: 3, left: 6, fontSize: 9, color: 'var(--text-muted)' }}>
                      Margin
                    </span>
                    <span style={{ position: 'absolute', top: 2, left: '50%', transform: 'translateX(-50%)', color: 'var(--accent)' }}>
                      {Math.round(node.y)}
                    </span>
                    <span style={{ position: 'absolute', left: 5, top: '50%', transform: 'translateY(-50%)', color: 'var(--accent)' }}>
                      {Math.round(node.x)}
                    </span>
                    <div className="box-model-border">
                      <span style={{ position: 'absolute', top: 2, left: 6, fontSize: 9, color: 'var(--text-muted)' }}>
                        Border {node.strokes[0]?.weight ?? 0}
                      </span>
                      <div className="box-model-padding">
                        <div style={{ fontSize: 9, color: 'var(--text-muted)', marginBottom: 2 }}>
                          Padding {node.auto_layout.mode !== 'NONE' ? `${node.auto_layout.padding_top} / ${node.auto_layout.padding_left}` : '0'}
                        </div>
                        <div style={{ fontWeight: 600, fontSize: 11 }}>
                          {Math.round(inspection.width)} × {Math.round(inspection.height)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <div className="ui3-seg-bar" style={{ width: 96 }}>
                      <button
                        type="button"
                        className={`ui3-seg-btn${devViewMode === 'list' ? ' active' : ''}`}
                        onClick={() => setDevViewMode('list')}
                      >
                        <span style={{ fontSize: 11 }}>List</span>
                      </button>
                      <button
                        type="button"
                        className={`ui3-seg-btn${devViewMode === 'code' ? ' active' : ''}`}
                        onClick={() => setDevViewMode('code')}
                      >
                        <span style={{ fontSize: 11 }}>Code</span>
                      </button>
                    </div>
                    <select
                      className="field-select"
                      style={{ width: 88 }}
                      value={devLang}
                      onChange={(e) => setDevLang(e.target.value as 'CSS' | 'Swift' | 'Android')}
                    >
                      <option value="CSS">CSS</option>
                      <option value="Swift">Swift</option>
                      <option value="Android">Android</option>
                    </select>
                  </div>

                  {devViewMode === 'code' ? (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <span style={{ fontSize: 11, fontWeight: 600 }}>Style</span>
                        <IconButton
                          title="Copy Code"
                          onClick={() => {
                            void navigator.clipboard?.writeText(devSnippet);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 1200);
                          }}
                        >
                          <Copy size={11} />
                          <span>{copied ? 'Copied' : 'Copy'}</span>
                        </IconButton>
                      </div>
                      <div className="code-block">{devSnippet}</div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Width</span>
                        <span className="statusbar-mono">{Math.round(inspection.width)}px</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Height</span>
                        <span className="statusbar-mono">{Math.round(inspection.height)}px</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Opacity</span>
                        <span className="statusbar-mono">{Math.round(node.opacity * 100)}%</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Radius</span>
                        <span className="statusbar-mono">{node.corner_radii.top_left}px</span>
                      </div>
                    </div>
                  )}
                </div>
              </PanelSection>

              {node.fills.length > 0 && (
                <PanelSection title="Colors">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {node.fills.map((f, i) =>
                      f.type === 'SOLID' ? (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <span
                              style={{
                                width: 14,
                                height: 14,
                                borderRadius: 3,
                                background: colorToHex(f.color),
                                border: '1px solid var(--border-strong)',
                              }}
                            />
                            <span className="statusbar-mono">{colorToHex(f.color).replace('#', '')}</span>
                          </span>
                          <span className="statusbar-mono" style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                            {Math.round(f.color.a * 100)}%
                          </span>
                        </div>
                      ) : null,
                    )}
                    {inspection.tokens.length > 0 && (
                      <div style={{ fontSize: 10, color: 'var(--dev-accent)', marginTop: 2 }}>
                        Tokens: {inspection.tokens.join(', ')}
                      </div>
                    )}
                  </div>
                </PanelSection>
              )}

              <PanelSection title="Annotations & Resources">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <textarea
                    rows={2}
                    className="field-textarea"
                    value={node.dev.notes}
                    placeholder="Add handoff guidance or ticket references..."
                    onChange={(e) =>
                      onPatchNode(node.id, {
                        dev: { ...node.dev, notes: e.target.value },
                      })
                    }
                  />
                  {node.dev.links.map((lk, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '4px 6px',
                        background: 'var(--surface-2)',
                        borderRadius: 'var(--radius-xs)',
                        fontSize: 11,
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Link2 size={11} />
                        <span>{lk.label}</span>
                      </span>
                      <IconButton
                        onClick={() =>
                          onPatchNode(node.id, {
                            dev: {
                              ...node.dev,
                              links: node.dev.links.filter((_, i) => i !== idx),
                            },
                          })
                        }
                      >
                        <Trash2 size={10} />
                      </IconButton>
                    </div>
                  ))}
                  <div className="prop-grid-2">
                    <input
                      className="field-input"
                      placeholder="Label"
                      value={newLinkLabel}
                      onChange={(e) => setNewLinkLabel(e.target.value)}
                      style={{
                        background: 'var(--surface-2)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '0 6px',
                        height: 24,
                      }}
                    />
                    <div style={{ display: 'flex', gap: 4 }}>
                      <input
                        className="field-input"
                        placeholder="https://..."
                        value={newLinkUrl}
                        onChange={(e) => setNewLinkUrl(e.target.value)}
                        style={{
                          background: 'var(--surface-2)',
                          borderRadius: 'var(--radius-sm)',
                          padding: '0 6px',
                          height: 24,
                        }}
                      />
                      <IconButton
                        subtle
                        onClick={() => {
                          if (newLinkLabel.trim() && newLinkUrl.trim()) {
                            onPatchNode(node.id, {
                              dev: {
                                ...node.dev,
                                links: [
                                  ...node.dev.links,
                                  { label: newLinkLabel.trim(), url: newLinkUrl.trim() },
                                ],
                              },
                            });
                            setNewLinkLabel('');
                            setNewLinkUrl('');
                          }
                        }}
                      >
                        <Plus size={11} />
                      </IconButton>
                    </div>
                  </div>
                </div>
              </PanelSection>

              <PanelSection title="Export">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 24px', gap: 6, alignItems: 'center' }}>
                    <select
                      className="field-select"
                      value={exportScale}
                      onChange={(e) => setExportScale(e.target.value as '1x' | '2x' | '3x')}
                    >
                      <option value="1x">1x</option>
                      <option value="2x">2x</option>
                      <option value="3x">3x</option>
                    </select>
                    <select
                      className="field-select"
                      value={exportFormat}
                      onChange={(e) => setExportFormat(e.target.value as 'PNG' | 'SVG' | 'JSON')}
                    >
                      <option value="PNG">PNG</option>
                      <option value="SVG">SVG</option>
                      <option value="JSON">JSON</option>
                    </select>
                    <IconButton onClick={onExportTokens} title="Tokens JSON">
                      <MoreHorizontal size={12} />
                    </IconButton>
                  </div>
                  <button
                    type="button"
                    className="icon-btn subtle"
                    style={{ width: '100%', height: 28 }}
                    onClick={() => triggerExport(node)}
                  >
                    <span>Export {node.name}</span>
                  </button>
                </div>
              </PanelSection>
            </>
          )}
        </div>
      </aside>
    );
  }

  // PROTOTYPE TAB
  if (inspectorTab === 'prototype') {
    const protoSettings = page.prototype_settings ?? {
      device: 'NONE',
      orientation: 'PORTRAIT',
      background: hexToColor('#1E1E1E'),
      starting_frame_id: null,
    };
    const flowStarts = frames.filter(
      (f) => f.interactions.length > 0 || f.id === protoSettings.starting_frame_id,
    );

    return (
      <aside className="inspector" aria-label="Prototype Inspector">
        {renderHeader()}
        <div className="panel-scroll">
          {!node ? (
            <>
              <PanelSection title="Prototype settings">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '78px minmax(0, 1fr)', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Device</span>
                    <select
                      className="field-select"
                      value={protoSettings.device}
                      onChange={(e) =>
                        void onDispatch({
                          type: 'SET_PAGE_PROTOTYPE_SETTINGS',
                          settings: { ...protoSettings, device: e.target.value },
                        })
                      }
                    >
                      <option value="NONE">None</option>
                      <option value="IPHONE_15">iPhone 15</option>
                      <option value="ANDROID">Android Compact</option>
                      <option value="DESKTOP">Desktop</option>
                    </select>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '78px minmax(0, 1fr)', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Orientation</span>
                    <div className="ui3-seg-bar">
                      <button
                        type="button"
                        className={`ui3-seg-btn${protoSettings.orientation !== 'LANDSCAPE' ? ' active' : ''}`}
                        title="Portrait"
                        onClick={() =>
                          void onDispatch({
                            type: 'SET_PAGE_PROTOTYPE_SETTINGS',
                            settings: { ...protoSettings, orientation: 'PORTRAIT' },
                          })
                        }
                      >
                        <span style={{ width: 7, height: 11, border: '1.3px solid currentColor', borderRadius: 1.5 }} />
                      </button>
                      <button
                        type="button"
                        className={`ui3-seg-btn${protoSettings.orientation === 'LANDSCAPE' ? ' active' : ''}`}
                        title="Landscape"
                        onClick={() =>
                          void onDispatch({
                            type: 'SET_PAGE_PROTOTYPE_SETTINGS',
                            settings: { ...protoSettings, orientation: 'LANDSCAPE' },
                          })
                        }
                      >
                        <span style={{ width: 12, height: 8, border: '1.3px solid currentColor', borderRadius: 1.5 }} />
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '78px minmax(0, 1fr)', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Background</span>
                    <ColorField
                      label="BG"
                      hex={colorToHex(protoSettings.background)}
                      pageColors={pageColors}
                      colorVars={colorVars}
                      onChange={(hex) =>
                        void onDispatch({
                          type: 'SET_PAGE_PROTOTYPE_SETTINGS',
                          settings: { ...protoSettings, background: hexToColor(hex) },
                        })
                      }
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '78px minmax(0, 1fr)', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Start</span>
                    <select
                      className="field-select"
                      value={protoSettings.starting_frame_id || ''}
                      onChange={(e) =>
                        void onDispatch({
                          type: 'SET_PAGE_PROTOTYPE_SETTINGS',
                          settings: { ...protoSettings, starting_frame_id: e.target.value || null },
                        })
                      }
                    >
                      <option value="">Auto (First Frame)</option>
                      {frames.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Device Preview Box matching Figma UI3 Prototype Settings */}
                  <div
                    style={{
                      height: 112,
                      borderRadius: 6,
                      background: colorToHex(protoSettings.background),
                      border: '1px solid var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginTop: 2,
                    }}
                  >
                    <div
                      style={{
                        width: protoSettings.orientation === 'LANDSCAPE' ? 92 : protoSettings.device === 'DESKTOP' ? 104 : 44,
                        height: protoSettings.orientation === 'LANDSCAPE' ? 44 : protoSettings.device === 'DESKTOP' ? 68 : 88,
                        borderRadius: protoSettings.device === 'DESKTOP' ? 5 : 9,
                        background: '#ffffff',
                        border: '2px solid #8c8c8c',
                        position: 'relative',
                        display: 'flex',
                        justifyContent: 'center',
                      }}
                    >
                      {protoSettings.device === 'IPHONE_15' && (
                        <span
                          style={{
                            width: 14,
                            height: 3.5,
                            borderRadius: 3,
                            background: '#1e1e1e',
                            marginTop: 4,
                          }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </PanelSection>
              <PanelSection title={`Flows (${flowStarts.length})`}>
                {flowStarts.length === 0 ? (
                  <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                    Select a layer or drag a prototype noodle from any selected node onto a destination Frame.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {flowStarts.map((f) => (
                      <div
                        key={f.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '4px 8px',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: 11,
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <Play size={11} style={{ color: 'var(--text-secondary)' }} />
                          <span>{f.name}</span>
                        </span>
                        <IconButton onClick={onPlayPrototype} title="Play Flow">
                          <Play size={11} />
                        </IconButton>
                      </div>
                    ))}
                  </div>
                )}
              </PanelSection>
            </>
          ) : (
            <PanelSection
              title="Interactions"
              action={
                frames.length > 0 ? (
                  <IconButton
                    title="Add Interaction"
                    onClick={() =>
                      onPatchNode(node.id, {
                        interactions: [
                          ...node.interactions,
                          {
                            id: `int_${Date.now()}`,
                            trigger: 'ON_CLICK',
                            action: { type: 'NAVIGATE', target_frame_id: frames[0].id },
                            transition: 'DISSOLVE',
                            duration_ms: 240,
                          },
                        ],
                      })
                    }
                  >
                    <Plus size={13} />
                  </IconButton>
                ) : undefined
              }
            >
              {node.interactions.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                  No interactions on &ldquo;{node.name}&rdquo;. Click + or drag the circular port on the canvas to connect a frame.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {node.interactions.map((inter, idx) => (
                    <div
                      key={inter.id}
                      style={{
                        padding: 8,
                        background: 'var(--surface-2)',
                        borderRadius: 'var(--radius-sm)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <select
                          className="field-select"
                          style={{ width: 110, background: 'var(--surface-1)' }}
                          value={inter.trigger}
                          onChange={(e) => {
                            const next = [...node.interactions];
                            next[idx] = { ...inter, trigger: e.target.value as Interaction['trigger'] };
                            onPatchNode(node.id, { interactions: next });
                          }}
                        >
                          <option value="ON_CLICK">On Click</option>
                          <option value="ON_HOVER">On Hover</option>
                          <option value="ON_DRAG">On Drag</option>
                        </select>
                        <IconButton
                          title="Remove Interaction"
                          onClick={() =>
                            onPatchNode(node.id, {
                              interactions: node.interactions.filter((_, i) => i !== idx),
                            })
                          }
                        >
                          <Minus size={12} />
                        </IconButton>
                      </div>

                      <select
                        className="field-select"
                        style={{ background: 'var(--surface-1)' }}
                        value={inter.action.type}
                        onChange={(e) => {
                          const t = e.target.value;
                          const next = [...node.interactions];
                          if (t === 'BACK') next[idx] = { ...inter, action: { type: 'BACK' } };
                          else if (t === 'CLOSE_OVERLAY')
                            next[idx] = { ...inter, action: { type: 'CLOSE_OVERLAY' } };
                          else if (t === 'OPEN_OVERLAY' && frames[0])
                            next[idx] = {
                              ...inter,
                              action: {
                                type: 'OPEN_OVERLAY',
                                target_frame_id: frames[0].id,
                                backdrop_opacity: 0.45,
                              },
                            };
                          else if (frames[0])
                            next[idx] = {
                              ...inter,
                              action: { type: 'NAVIGATE', target_frame_id: frames[0].id },
                            };
                          onPatchNode(node.id, { interactions: next });
                        }}
                      >
                        <option value="NAVIGATE">Navigate to</option>
                        <option value="OPEN_OVERLAY">Open overlay</option>
                        <option value="CLOSE_OVERLAY">Close overlay</option>
                        <option value="BACK">Back</option>
                      </select>

                      {(inter.action.type === 'NAVIGATE' || inter.action.type === 'OPEN_OVERLAY') && (
                        <select
                          className="field-select"
                          style={{ background: 'var(--surface-1)' }}
                          value={inter.action.target_frame_id}
                          onChange={(e) => {
                            const next = [...node.interactions];
                            const act = inter.action;
                            if (act.type === 'NAVIGATE') {
                              next[idx] = {
                                ...inter,
                                action: { type: 'NAVIGATE', target_frame_id: e.target.value },
                              };
                            } else if (act.type === 'OPEN_OVERLAY') {
                              next[idx] = {
                                ...inter,
                                action: { ...act, target_frame_id: e.target.value },
                              };
                            }
                            onPatchNode(node.id, { interactions: next });
                          }}
                        >
                          {frames.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name}
                            </option>
                          ))}
                        </select>
                      )}

                      <div className="prop-grid-2">
                        <select
                          className="field-select"
                          style={{ background: 'var(--surface-1)' }}
                          value={inter.transition}
                          onChange={(e) => {
                            const next = [...node.interactions];
                            next[idx] = { ...inter, transition: e.target.value as Interaction['transition'] };
                            onPatchNode(node.id, { interactions: next });
                          }}
                        >
                          <option value="INSTANT">Instant</option>
                          <option value="DISSOLVE">Dissolve</option>
                          <option value="SLIDE_LEFT">Slide Left</option>
                          <option value="SLIDE_RIGHT">Slide Right</option>
                          <option value="SMART_ANIMATE">Smart Animate</option>
                        </select>
                        <NumberField
                          label="ms"
                          min={0}
                          max={2000}
                          step={20}
                          value={inter.duration_ms}
                          onChange={(ms) => {
                            const next = [...node.interactions];
                            next[idx] = { ...inter, duration_ms: ms };
                            onPatchNode(node.id, { interactions: next });
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </PanelSection>
          )}

          <PanelSection title="Flow Preview">
            <IconButton primary onClick={onPlayPrototype}>
              <Play size={12} />
              <span>Play Prototype</span>
            </IconButton>
          </PanelSection>
        </div>
      </aside>
    );
  }

  // EMPTY SELECTION -> FRAME PRESETS (when Frame tool active) + PAGE SETTINGS, VARIABLES, STYLES, EXPORT
  if (selectedNodes.length === 0) {
    return (
      <aside className="inspector" aria-label="Properties Inspector">
        {renderHeader()}
        <div className="panel-scroll">
          {tool === 'frame' && (
            <PanelSection title="Frame Presets">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {FRAME_PRESETS.map((grp) => (
                  <div key={grp.group} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)' }}>
                      {grp.group}
                    </div>
                    {grp.items.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        className="icon-btn"
                        style={{ justifyContent: 'space-between', width: '100%' }}
                        onClick={() => onInsertPresetFrame(p.name, p.w, p.h)}
                      >
                        <span>{p.name}</span>
                        <span className="statusbar-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                          {p.w} × {p.h}
                        </span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </PanelSection>
          )}

          <PanelSection title="Page">
            <ColorField
              label="BG"
              hex={colorToHex(page.background)}
              opacity={page.background.a}
              pageColors={pageColors}
              colorVars={colorVars}
              onChange={(hex) => onSetPageBackground(hex)}
            />
          </PanelSection>

          <PanelSection
            title="Variables"
            action={
              <IconButton title="Open Variables Table" onClick={onOpenVariablesModal}>
                <SlidersHorizontal size={12} />
              </IconButton>
            }
          >
            {allVariables.length === 0 ? (
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                No local variables yet. Click the sliders icon to open Variables Manager.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {allVariables.slice(0, 10).map((v) => (
                  <div
                    key={v.id}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}
                  >
                    <span className="statusbar-mono" style={{ color: 'var(--text-secondary)' }}>
                      {v.name}
                    </span>
                    {v.activeVal?.type === 'COLOR' ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <span
                          style={{
                            width: 11,
                            height: 11,
                            borderRadius: 2,
                            background: colorToHex(v.activeVal.value),
                            border: '1px solid var(--border-strong)',
                          }}
                        />
                        <span className="statusbar-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                          {colorToHex(v.activeVal.value).replace('#', '')}
                        </span>
                      </span>
                    ) : (
                      <span className="statusbar-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                        {v.activeVal ? String(v.activeVal.value) : ''}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </PanelSection>

          <PanelSection title={`Styles (${(document.styles ?? []).length})`}>
            {(document.styles ?? []).length === 0 ? (
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>No local styles saved yet.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {(document.styles ?? []).map((s) => (
                  <div key={s.id} style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                    {s.name}
                  </div>
                ))}
              </div>
            )}
          </PanelSection>

          <PanelSection title="Export">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 24px', gap: 6, alignItems: 'center' }}>
                <select
                  className="field-select"
                  value={exportScale}
                  onChange={(e) => setExportScale(e.target.value as '1x' | '2x' | '3x')}
                >
                  <option value="1x">1x</option>
                  <option value="2x">2x</option>
                  <option value="3x">3x</option>
                </select>
                <select
                  className="field-select"
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value as 'PNG' | 'SVG' | 'JSON')}
                >
                  <option value="PNG">PNG</option>
                  <option value="SVG">SVG</option>
                  <option value="JSON">JSON</option>
                </select>
                <IconButton onClick={onExportTokens} title="Tokens JSON">
                  <MoreHorizontal size={12} />
                </IconButton>
              </div>
              <button
                type="button"
                className="icon-btn subtle"
                style={{ width: '100%', height: 28 }}
                onClick={() => triggerExport(null)}
              >
                <span>Export {page.name}</span>
              </button>
            </div>
          </PanelSection>
        </div>
      </aside>
    );
  }

  // MULTI-SELECTION INSPECTOR (Bulk Edits + Alignment + Variants)
  if (!node) {
    const allComponents = selectedNodes.every((n) => n.kind === 'COMPONENT');
    const firstFill = selectedNodes[0].fills[0];
    const commonFillHex = firstFill?.type === 'SOLID' ? colorToHex(firstFill.color) : '#0D99FF';
    const avgOpacity = Math.round(
      (selectedNodes.reduce((s, n) => s + n.opacity, 0) / selectedNodes.length) * 100,
    );
    const avgRadius = Math.round(
      selectedNodes.reduce((s, n) => s + n.corner_radii.top_left, 0) / selectedNodes.length,
    );

    return (
      <aside className="inspector" aria-label="Multi-Selection Inspector">
        {renderHeader()}
        <div className="inspector-object-header">
          <span>Mixed ({selectedNodes.length})</span>
          <IconButton title="Group Selection (Ctrl+G)" onClick={() => void onDispatch({ type: 'GROUP_NODES', node_ids: selectedNodes.map((n) => n.id) })}>
            <LayoutGrid size={13} />
          </IconButton>
        </div>
        <div className="panel-scroll">
          <PanelSection
            title="Position"
            action={
              allComponents ? (
                <IconButton
                  primary
                  onClick={() =>
                    void onDispatch({
                      type: 'CREATE_COMPONENT_SET',
                      component_ids: selectedNodes.map((n) => n.id),
                      name: 'Variants',
                    })
                  }
                >
                  <Sparkles size={11} />
                  <span>Combine as variants</span>
                </IconButton>
              ) : undefined
            }
          >
            <div className="prop-grid-2" style={{ marginBottom: 8 }}>
              <div className="ui3-seg-bar">
                <button type="button" className="ui3-seg-btn" title="Align Left" onClick={() => onAlign('LEFT')}>
                  <AlignStartHorizontal size={12} />
                </button>
                <button
                  type="button"
                  className="ui3-seg-btn"
                  title="Align Center Horizontal"
                  onClick={() => onAlign('CENTER_H')}
                >
                  <AlignCenterHorizontal size={12} />
                </button>
                <button type="button" className="ui3-seg-btn" title="Align Right" onClick={() => onAlign('RIGHT')}>
                  <AlignEndHorizontal size={12} />
                </button>
              </div>
              <div className="ui3-seg-bar">
                <button type="button" className="ui3-seg-btn" title="Align Top" onClick={() => onAlign('TOP')}>
                  <AlignStartVertical size={12} />
                </button>
                <button
                  type="button"
                  className="ui3-seg-btn"
                  title="Align Center Vertical"
                  onClick={() => onAlign('CENTER_V')}
                >
                  <AlignCenterVertical size={12} />
                </button>
                <button type="button" className="ui3-seg-btn" title="Align Bottom" onClick={() => onAlign('BOTTOM')}>
                  <AlignEndVertical size={12} />
                </button>
              </div>
            </div>
            {selectedNodes.length >= 3 && (
              <div className="prop-grid-2">
                <IconButton subtle onClick={() => onDistribute('HORIZONTAL')}>
                  Distribute H
                </IconButton>
                <IconButton subtle onClick={() => onDistribute('VERTICAL')}>
                  Distribute V
                </IconButton>
              </div>
            )}
          </PanelSection>

          <PanelSection title="Appearance">
            <div className="prop-grid-2">
              <NumberField
                label={<Droplet size={10} />}
                suffix="%"
                min={0}
                max={100}
                value={avgOpacity}
                onChange={(v) =>
                  onBatchPatchNodes(selectedNodes.map((n) => [n.id, { opacity: v / 100 }]))
                }
              />
              <NumberField
                label={<CornerUpLeft size={10} />}
                min={0}
                value={avgRadius}
                onChange={(v) =>
                  onBatchPatchNodes(
                    selectedNodes.map((n) => [
                      n.id,
                      {
                        corner_radii: {
                          top_left: v,
                          top_right: v,
                          bottom_right: v,
                          bottom_left: v,
                        },
                      },
                    ]),
                  )
                }
              />
            </div>
          </PanelSection>

          <PanelSection title="Fill">
            <ColorField
              hex={commonFillHex}
              pageColors={pageColors}
              colorVars={colorVars}
              onChange={(hex, alpha = 1) =>
                onBatchPatchNodes(
                  selectedNodes.map((n) => [
                    n.id,
                    { fills: [{ type: 'SOLID', color: hexToColor(hex, alpha), variable_id: null, visible: true }] },
                  ]),
                )
              }
            />
          </PanelSection>
        </div>
      </aside>
    );
  }

  // SINGLE NODE CONTEXTUAL INSPECTOR
  const isContainer =
    node.kind === 'FRAME' ||
    node.kind === 'SECTION' ||
    node.kind === 'COMPONENT' ||
    node.kind === 'COMPONENT_SET' ||
    node.kind === 'INSTANCE' ||
    node.kind === 'SLIDE';

  const parentNode = node.parent_id ? page.nodes[node.parent_id] : null;
  const siblingComponents =
    node.kind === 'INSTANCE' && node.component_id
      ? (() => {
          const comp = page.nodes[node.component_id];
          if (comp?.parent_id && page.nodes[comp.parent_id]?.kind === 'COMPONENT_SET') {
            return page.nodes[comp.parent_id].children
              .map((cid) => page.nodes[cid])
              .filter((c): c is StudioNode => Boolean(c));
          }
          return components;
        })()
      : components;

  const updateFillAt = (idx: number, nextPaint: Paint) => {
    const next = node.fills.map((f, i) => (i === idx ? nextPaint : f));
    onPatchNode(node.id, { fills: next });
  };

  const updateStrokeAt = (idx: number, nextStroke: Stroke) => {
    const next = node.strokes.map((s, i) => (i === idx ? nextStroke : s));
    onPatchNode(node.id, { strokes: next });
  };

  const updateEffectAt = (idx: number, nextEff: Effect) => {
    const next = node.effects.map((e, i) => (i === idx ? nextEff : e));
    onPatchNode(node.id, { effects: next });
  };

  const cycleHConstraint = () => {
    const order: ConstraintAxis[] = ['MIN', 'CENTER', 'MAX', 'STRETCH', 'SCALE'];
    const cur = node.constraints.horizontal;
    const next = order[(order.indexOf(cur) + 1) % order.length];
    onPatchNode(node.id, { constraints: { ...node.constraints, horizontal: next } });
  };

  const cycleVConstraint = () => {
    const order: ConstraintAxis[] = ['MIN', 'CENTER', 'MAX', 'STRETCH', 'SCALE'];
    const cur = node.constraints.vertical;
    const next = order[(order.indexOf(cur) + 1) % order.length];
    onPatchNode(node.id, { constraints: { ...node.constraints, vertical: next } });
  };

  return (
    <aside className="inspector" aria-label="Node Properties">
      {renderHeader()}
      <div className="panel-scroll">
        {/* COMPONENT / INSTANCE HEADER SECTION */}
        {(node.kind === 'COMPONENT' || node.kind === 'INSTANCE') && (
          <PanelSection
            title={node.kind === 'COMPONENT' ? 'Component' : 'Instance'}
            action={
              node.kind === 'INSTANCE' ? (
                <div style={{ display: 'flex', gap: 2 }}>
                  <IconButton
                    title="Reset Overrides"
                    onClick={() =>
                      void onDispatch({ type: 'RESET_INSTANCE_OVERRIDES', instance_id: node.id })
                    }
                  >
                    <RotateCw size={11} />
                  </IconButton>
                  <IconButton
                    title="Detach Instance"
                    onClick={() =>
                      void onDispatch({ type: 'DETACH_INSTANCE', instance_id: node.id })
                    }
                  >
                    <Unlink size={11} />
                  </IconButton>
                </div>
              ) : undefined
            }
          >
            {node.kind === 'INSTANCE' && siblingComponents.length > 0 && (
              <select
                className="field-select"
                value={node.component_id || ''}
                onChange={(e) =>
                  void onDispatch({
                    type: 'SWAP_INSTANCE',
                    instance_id: node.id,
                    component_id: e.target.value,
                  })
                }
              >
                {siblingComponents.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {Object.keys(c.variant_properties ?? {}).length > 0
                      ? ` (${Object.entries(c.variant_properties ?? {})
                          .map(([k, v]) => `${k}=${v}`)
                          .join(', ')})`
                      : ''}
                  </option>
                ))}
              </select>
            )}

            {node.kind === 'COMPONENT' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {Object.entries(node.variant_properties ?? {}).map(([k, v]) => (
                  <div key={k} className="prop-grid-2">
                    <span className="statusbar-mono" style={{ fontSize: 11, color: 'var(--text-secondary)', alignSelf: 'center' }}>
                      {k}
                    </span>
                    <input
                      className="field-input"
                      value={v}
                      onChange={(e) =>
                        onPatchNode(node.id, {
                          variant_properties: {
                            ...(node.variant_properties ?? {}),
                            [k]: e.target.value,
                          },
                        })
                      }
                      style={{
                        background: 'var(--surface-2)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '0 6px',
                        height: 24,
                      }}
                    />
                  </div>
                ))}
                <div className="prop-grid-2">
                  <input
                    className="field-input"
                    placeholder="Prop (e.g. State)"
                    value={newVariantKey}
                    onChange={(e) => setNewVariantKey(e.target.value)}
                    style={{
                      background: 'var(--surface-2)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '0 6px',
                      height: 24,
                    }}
                  />
                  <div style={{ display: 'flex', gap: 4 }}>
                    <input
                      className="field-input"
                      placeholder="Value"
                      value={newVariantVal}
                      onChange={(e) => setNewVariantVal(e.target.value)}
                      style={{
                        background: 'var(--surface-2)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '0 6px',
                        height: 24,
                      }}
                    />
                    <IconButton
                      subtle
                      onClick={() => {
                        if (newVariantKey.trim()) {
                          onPatchNode(node.id, {
                            variant_properties: {
                              ...(node.variant_properties ?? {}),
                              [newVariantKey.trim()]: newVariantVal.trim() || 'Default',
                            },
                          });
                          setNewVariantKey('');
                          setNewVariantVal('');
                        }
                      }}
                    >
                      <Plus size={11} />
                    </IconButton>
                  </div>
                </div>
              </div>
            )}
          </PanelSection>
        )}

        {/* SECTION 1: POSITION (UI3 Alignment + X/Y + Constraints Crosshair + Rotation & Flip) */}
        <PanelSection title="Position">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="prop-row-with-btn">
              <div className="ui3-seg-bar">
                <button
                  type="button"
                  className="ui3-seg-btn"
                  title="Align Left"
                  disabled={!parentNode}
                  onClick={() => onAlignToParent(node.id, 'LEFT')}
                >
                  <AlignStartHorizontal size={12} />
                </button>
                <button
                  type="button"
                  className="ui3-seg-btn"
                  title="Align Center Horizontal"
                  disabled={!parentNode}
                  onClick={() => onAlignToParent(node.id, 'CENTER_H')}
                >
                  <AlignCenterHorizontal size={12} />
                </button>
                <button
                  type="button"
                  className="ui3-seg-btn"
                  title="Align Right"
                  disabled={!parentNode}
                  onClick={() => onAlignToParent(node.id, 'RIGHT')}
                >
                  <AlignEndHorizontal size={12} />
                </button>
              </div>
              <div className="ui3-seg-bar">
                <button
                  type="button"
                  className="ui3-seg-btn"
                  title="Align Top"
                  disabled={!parentNode}
                  onClick={() => onAlignToParent(node.id, 'TOP')}
                >
                  <AlignStartVertical size={12} />
                </button>
                <button
                  type="button"
                  className="ui3-seg-btn"
                  title="Align Center Vertical"
                  disabled={!parentNode}
                  onClick={() => onAlignToParent(node.id, 'CENTER_V')}
                >
                  <AlignCenterVertical size={12} />
                </button>
                <button
                  type="button"
                  className="ui3-seg-btn"
                  title="Align Bottom"
                  disabled={!parentNode}
                  onClick={() => onAlignToParent(node.id, 'BOTTOM')}
                >
                  <AlignEndVertical size={12} />
                </button>
              </div>
              <IconButton
                active={showConstraints}
                title="Position Options / Constraints"
                onClick={() => setShowConstraints((v) => !v)}
              >
                <MoreHorizontal size={12} />
              </IconButton>
            </div>

            <div className="prop-row-with-btn">
              <NumberField
                label={propertyLabels ? 'X pos' : 'X'}
                value={node.x}
                onChange={(v) => onPatchNode(node.id, { x: v })}
              />
              <NumberField
                label={propertyLabels ? 'Y pos' : 'Y'}
                value={node.y}
                onChange={(v) => onPatchNode(node.id, { y: v })}
              />
              <IconButton
                active={showConstraints}
                disabled={!parentNode}
                title="Constraints"
                onClick={() => setShowConstraints((v) => !v)}
              >
                <Scan size={12} />
              </IconButton>
            </div>

            {parentNode && showConstraints && (
              <div className="constraints-widget">
                <div className="constraints-box" title="Click edges to cycle constraints">
                  {/* Top tick */}
                  <button
                    type="button"
                    aria-label="Vertical constraint"
                    onClick={cycleVConstraint}
                    style={{
                      position: 'absolute',
                      top: 4,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: 2,
                      height: 11,
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      background:
                        node.constraints.vertical === 'MIN' || node.constraints.vertical === 'STRETCH'
                          ? 'var(--accent)'
                          : 'var(--border-strong)',
                    }}
                  />
                  {/* Bottom tick */}
                  <button
                    type="button"
                    aria-label="Bottom constraint"
                    onClick={cycleVConstraint}
                    style={{
                      position: 'absolute',
                      bottom: 4,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: 2,
                      height: 11,
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      background:
                        node.constraints.vertical === 'MAX' || node.constraints.vertical === 'STRETCH'
                          ? 'var(--accent)'
                          : 'var(--border-strong)',
                    }}
                  />
                  {/* Left tick */}
                  <button
                    type="button"
                    aria-label="Left constraint"
                    onClick={cycleHConstraint}
                    style={{
                      position: 'absolute',
                      left: 5,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: 12,
                      height: 2,
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      background:
                        node.constraints.horizontal === 'MIN' || node.constraints.horizontal === 'STRETCH'
                          ? 'var(--accent)'
                          : 'var(--border-strong)',
                    }}
                  />
                  {/* Right tick */}
                  <button
                    type="button"
                    aria-label="Right constraint"
                    onClick={cycleHConstraint}
                    style={{
                      position: 'absolute',
                      right: 5,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: 12,
                      height: 2,
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      background:
                        node.constraints.horizontal === 'MAX' || node.constraints.horizontal === 'STRETCH'
                          ? 'var(--accent)'
                          : 'var(--border-strong)',
                    }}
                  />
                  <div className="constraints-inner">
                    <span
                      style={{
                        position: 'absolute',
                        inset: '50% auto auto 50%',
                        width: 10,
                        height: 1,
                        background: node.constraints.horizontal === 'CENTER' ? 'var(--accent)' : 'var(--border-strong)',
                        transform: 'translate(-50%, -50%)',
                      }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        inset: '50% auto auto 50%',
                        width: 1,
                        height: 10,
                        background: node.constraints.vertical === 'CENTER' ? 'var(--accent)' : 'var(--border-strong)',
                        transform: 'translate(-50%, -50%)',
                      }}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <select
                    className="field-select"
                    value={node.constraints.horizontal}
                    onChange={(e) =>
                      onPatchNode(node.id, {
                        constraints: { ...node.constraints, horizontal: e.target.value as ConstraintAxis },
                      })
                    }
                  >
                    <option value="MIN">Left</option>
                    <option value="CENTER">Center</option>
                    <option value="MAX">Right</option>
                    <option value="STRETCH">Left and right</option>
                    <option value="SCALE">Scale</option>
                  </select>
                  <select
                    className="field-select"
                    value={node.constraints.vertical}
                    onChange={(e) =>
                      onPatchNode(node.id, {
                        constraints: { ...node.constraints, vertical: e.target.value as ConstraintAxis },
                      })
                    }
                  >
                    <option value="MIN">Top</option>
                    <option value="CENTER">Center</option>
                    <option value="MAX">Bottom</option>
                    <option value="STRETCH">Top and bottom</option>
                    <option value="SCALE">Scale</option>
                  </select>
                </div>
              </div>
            )}

            <div className="prop-row-with-btn">
              <NumberField
                label={propertyLabels ? 'Angle' : '∠'}
                suffix="°"
                value={node.rotation_deg}
                onChange={(v) => onPatchNode(node.id, { rotation_deg: v })}
              />
              <div className="ui3-seg-bar">
                <button
                  type="button"
                  className="ui3-seg-btn"
                  title="Rotate 90°"
                  onClick={() => onPatchNode(node.id, { rotation_deg: (node.rotation_deg + 90) % 360 })}
                >
                  <RotateCw size={12} />
                </button>
                <button
                  type="button"
                  className={`ui3-seg-btn${node.flip_x ? ' active' : ''}`}
                  title="Flip Horizontal"
                  onClick={() => onPatchNode(node.id, { flip_x: !node.flip_x })}
                >
                  <FlipHorizontal size={12} />
                </button>
                <button
                  type="button"
                  className={`ui3-seg-btn${node.flip_y ? ' active' : ''}`}
                  title="Flip Vertical"
                  onClick={() => onPatchNode(node.id, { flip_y: !node.flip_y })}
                >
                  <FlipVertical size={12} />
                </button>
              </div>
              <span />
            </div>
          </div>
        </PanelSection>

        {/* SECTION 2: LAYOUT (Auto Layout + W/H + Ratio Lock + Clip Content + Child Sizing) */}
        <PanelSection
          title="Layout"
          action={
            <div style={{ display: 'flex', gap: 2 }}>
              {isContainer && node.kind !== 'SECTION' && node.auto_layout.mode === 'NONE' && (
                <IconButton
                  title="Add Auto Layout (Shift+A)"
                  onClick={() =>
                    void onDispatch({ type: 'WRAP_IN_AUTO_LAYOUT', node_ids: [node.id] })
                  }
                >
                  <Plus size={12} />
                </IconButton>
              )}
              <IconButton
                active={Boolean(node.aspect_ratio_locked)}
                title="Lock Aspect Ratio"
                onClick={() =>
                  onPatchNode(node.id, { aspect_ratio_locked: !node.aspect_ratio_locked })
                }
              >
                {node.aspect_ratio_locked ? <Lock size={11} /> : <Unlock size={11} />}
              </IconButton>
            </div>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {isContainer && node.kind !== 'SECTION' && (
              <div className="ui3-seg-bar" role="group" aria-label="Auto Layout Flow">
                <button
                  type="button"
                  className={`ui3-seg-btn${node.auto_layout.mode === 'NONE' ? ' active' : ''}`}
                  title="Freeform Layout"
                  onClick={() =>
                    onPatchNode(node.id, {
                      auto_layout: { ...node.auto_layout, mode: 'NONE' as AutoLayoutMode },
                    })
                  }
                >
                  <Minus size={12} />
                </button>
                <button
                  type="button"
                  className={`ui3-seg-btn${node.auto_layout.mode === 'VERTICAL' ? ' active' : ''}`}
                  title="Vertical Auto Layout"
                  onClick={() =>
                    onPatchNode(node.id, {
                      auto_layout: { ...node.auto_layout, mode: 'VERTICAL' as AutoLayoutMode },
                    })
                  }
                >
                  <ArrowDown size={12} />
                </button>
                <button
                  type="button"
                  className={`ui3-seg-btn${node.auto_layout.mode === 'HORIZONTAL' ? ' active' : ''}`}
                  title="Horizontal Auto Layout"
                  onClick={() =>
                    onPatchNode(node.id, {
                      auto_layout: { ...node.auto_layout, mode: 'HORIZONTAL' as AutoLayoutMode },
                    })
                  }
                >
                  <ArrowRight size={12} />
                </button>
                <button
                  type="button"
                  className={`ui3-seg-btn${node.auto_layout.mode === 'GRID' ? ' active' : ''}`}
                  title="Grid Auto Layout"
                  onClick={() =>
                    onPatchNode(node.id, {
                      auto_layout: { ...node.auto_layout, mode: 'GRID' as AutoLayoutMode },
                    })
                  }
                >
                  <LayoutGrid size={12} />
                </button>
              </div>
            )}

            <div className="prop-row-with-btn">
              <NumberField
                label={propertyLabels ? 'Width' : 'W'}
                min={1}
                value={node.width}
                onChange={(v) => {
                  if (node.aspect_ratio_locked && node.width > 0) {
                    const ratio = node.height / node.width;
                    onPatchNode(node.id, { width: v, height: Math.max(1, Math.round(v * ratio)) });
                  } else {
                    onPatchNode(node.id, { width: v });
                  }
                }}
              />
              <NumberField
                label={propertyLabels ? 'Height' : 'H'}
                min={1}
                value={node.height}
                onChange={(v) => {
                  if (node.aspect_ratio_locked && node.height > 0) {
                    const ratio = node.width / node.height;
                    onPatchNode(node.id, { height: v, width: Math.max(1, Math.round(v * ratio)) });
                  } else {
                    onPatchNode(node.id, { height: v });
                  }
                }}
              />
              <IconButton
                active={Boolean(node.aspect_ratio_locked)}
                title="Constrain proportions"
                onClick={() =>
                  onPatchNode(node.id, { aspect_ratio_locked: !node.aspect_ratio_locked })
                }
              >
                <Maximize2 size={11} />
              </IconButton>
            </div>

            {isContainer && node.auto_layout.mode !== 'NONE' && (
              <>
                <div className="prop-grid-2">
                  <NumberField
                    label="GAP"
                    min={0}
                    value={node.auto_layout.item_spacing}
                    onChange={(v) =>
                      onPatchNode(node.id, { auto_layout: { ...node.auto_layout, item_spacing: v } })
                    }
                  />
                  <div style={{ display: 'flex', gap: 4 }}>
                    <div style={{ flex: 1 }}>
                      <NumberField
                        label="PAD"
                        min={0}
                        value={node.auto_layout.padding_left}
                        onChange={(v) =>
                          onPatchNode(node.id, {
                            auto_layout: {
                              ...node.auto_layout,
                              padding_top: v,
                              padding_right: v,
                              padding_bottom: v,
                              padding_left: v,
                            },
                          })
                        }
                      />
                    </div>
                    <IconButton
                      active={independentPadding}
                      title="Individual Padding"
                      onClick={() => setIndependentPadding((v) => !v)}
                    >
                      <Sliders size={11} />
                    </IconButton>
                  </div>
                </div>

                {independentPadding && (
                  <div className="prop-grid-4">
                    <NumberField
                      label="T"
                      min={0}
                      value={node.auto_layout.padding_top}
                      onChange={(v) =>
                        onPatchNode(node.id, { auto_layout: { ...node.auto_layout, padding_top: v } })
                      }
                    />
                    <NumberField
                      label="R"
                      min={0}
                      value={node.auto_layout.padding_right}
                      onChange={(v) =>
                        onPatchNode(node.id, { auto_layout: { ...node.auto_layout, padding_right: v } })
                      }
                    />
                    <NumberField
                      label="B"
                      min={0}
                      value={node.auto_layout.padding_bottom}
                      onChange={(v) =>
                        onPatchNode(node.id, { auto_layout: { ...node.auto_layout, padding_bottom: v } })
                      }
                    />
                    <NumberField
                      label="L"
                      min={0}
                      value={node.auto_layout.padding_left}
                      onChange={(v) =>
                        onPatchNode(node.id, { auto_layout: { ...node.auto_layout, padding_left: v } })
                      }
                    />
                  </div>
                )}

                <div className="prop-grid-2">
                  <select
                    className="field-select"
                    value={node.auto_layout.primary_align}
                    onChange={(e) =>
                      onPatchNode(node.id, {
                        auto_layout: { ...node.auto_layout, primary_align: e.target.value as LayoutAlign },
                      })
                    }
                  >
                    <option value="MIN">Main: Start</option>
                    <option value="CENTER">Main: Center</option>
                    <option value="MAX">Main: End</option>
                    <option value="SPACE_BETWEEN">Main: Space Between</option>
                  </select>
                  <select
                    className="field-select"
                    value={node.auto_layout.counter_align}
                    onChange={(e) =>
                      onPatchNode(node.id, {
                        auto_layout: { ...node.auto_layout, counter_align: e.target.value as LayoutAlign },
                      })
                    }
                  >
                    <option value="MIN">Cross: Start</option>
                    <option value="CENTER">Cross: Center</option>
                    <option value="MAX">Cross: End</option>
                    <option value="STRETCH">Cross: Stretch</option>
                  </select>
                </div>

                <div className="prop-grid-2">
                  <select
                    className="field-select"
                    value={node.auto_layout.primary_sizing}
                    onChange={(e) =>
                      onPatchNode(node.id, {
                        auto_layout: { ...node.auto_layout, primary_sizing: e.target.value as AxisSizing },
                      })
                    }
                  >
                    <option value="FIXED">Main: Fixed</option>
                    <option value="HUG">Main: Hug</option>
                  </select>
                  <select
                    className="field-select"
                    value={node.auto_layout.counter_sizing}
                    onChange={(e) =>
                      onPatchNode(node.id, {
                        auto_layout: { ...node.auto_layout, counter_sizing: e.target.value as AxisSizing },
                      })
                    }
                  >
                    <option value="FIXED">Cross: Fixed</option>
                    <option value="HUG">Cross: Hug</option>
                  </select>
                </div>

                {node.auto_layout.mode === 'GRID' ? (
                  <NumberField
                    label="COLS"
                    min={1}
                    max={24}
                    value={node.auto_layout.grid_columns || 2}
                    onChange={(v) =>
                      onPatchNode(node.id, {
                        auto_layout: { ...node.auto_layout, grid_columns: v },
                      })
                    }
                  />
                ) : (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-secondary)' }}>
                    <input
                      type="checkbox"
                      checked={node.auto_layout.wrap}
                      onChange={(e) =>
                        onPatchNode(node.id, {
                          auto_layout: { ...node.auto_layout, wrap: e.target.checked },
                        })
                      }
                    />
                    Wrap items
                  </label>
                )}
              </>
            )}

            {parentNode && parentNode.auto_layout.mode !== 'NONE' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div className="prop-grid-2">
                  <select
                    className="field-select"
                    value={node.child_layout.sizing_horizontal}
                    onChange={(e) =>
                      onPatchNode(node.id, {
                        child_layout: { ...node.child_layout, sizing_horizontal: e.target.value as AxisSizing },
                      })
                    }
                  >
                    <option value="FIXED">W: Fixed</option>
                    <option value="FILL">W: Fill container</option>
                  </select>
                  <select
                    className="field-select"
                    value={node.child_layout.sizing_vertical}
                    onChange={(e) =>
                      onPatchNode(node.id, {
                        child_layout: { ...node.child_layout, sizing_vertical: e.target.value as AxisSizing },
                      })
                    }
                  >
                    <option value="FIXED">H: Fixed</option>
                    <option value="FILL">H: Fill container</option>
                  </select>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-secondary)' }}>
                  <input
                    type="checkbox"
                    checked={node.child_layout.positioning === 'ABSOLUTE'}
                    onChange={(e) =>
                      onPatchNode(node.id, {
                        child_layout: {
                          ...node.child_layout,
                          positioning: e.target.checked ? 'ABSOLUTE' : 'AUTO',
                        },
                      })
                    }
                  />
                  Ignore auto layout
                </label>
              </div>
            )}

            {isContainer && (
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 11,
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={node.clip_content}
                  onChange={(e) => onPatchNode(node.id, { clip_content: e.target.checked })}
                />
                Clip content
              </label>
            )}
          </div>
        </PanelSection>

        {/* SHAPE SPECIFIC SECTION */}
        {(node.kind === 'POLYGON' || node.kind === 'STAR') && (
          <PanelSection title={node.kind === 'STAR' ? 'Star Geometry' : 'Polygon Geometry'}>
            <div className="prop-grid-2">
              <NumberField
                label={node.kind === 'STAR' ? 'PTS' : 'SIDES'}
                min={node.kind === 'STAR' ? 5 : 3}
                max={64}
                value={node.polygon_sides}
                onChange={(v) => onPatchNode(node.id, { polygon_sides: v })}
              />
              {node.kind === 'STAR' && (
                <NumberField
                  label="RATIO"
                  suffix="%"
                  min={10}
                  max={95}
                  value={Math.round(node.star_inner_ratio * 100)}
                  onChange={(v) => onPatchNode(node.id, { star_inner_ratio: v / 100 })}
                />
              )}
            </div>
          </PanelSection>
        )}

        {node.kind === 'IMAGE' && (
          <PanelSection title="Image Settings">
            <select
              className="field-select"
              value={node.image_scale_mode || 'FILL'}
              onChange={(e) =>
                onPatchNode(node.id, { image_scale_mode: e.target.value as ImageScaleMode })
              }
            >
              <option value="FILL">Fill (Cover)</option>
              <option value="FIT">Fit (Contain)</option>
              <option value="CROP">Stretch / Crop</option>
              <option value="TILE">Tile (Repeat)</option>
            </select>
          </PanelSection>
        )}

        {/* SECTION 3: APPEARANCE */}
        <PanelSection
          title="Appearance"
          action={
            <div style={{ display: 'flex', gap: 2 }}>
              <IconButton
                title={node.visible ? 'Hide' : 'Show'}
                onClick={() => onPatchNode(node.id, { visible: !node.visible })}
              >
                {node.visible ? <Eye size={13} /> : <EyeOff size={13} />}
              </IconButton>
              <IconButton
                active={showBlendMode || (node.blend_mode && node.blend_mode !== 'NORMAL')}
                title="Blend Mode"
                onClick={() => setShowBlendMode((v) => !v)}
              >
                <Droplet size={12} />
              </IconButton>
            </div>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="prop-row-with-btn">
              <NumberField
                label={propertyLabels ? 'Opacity' : <Droplet size={10} />}
                suffix="%"
                min={0}
                max={100}
                value={Math.round(node.opacity * 100)}
                onChange={(v) => onPatchNode(node.id, { opacity: v / 100 })}
              />
              <NumberField
                label={propertyLabels ? 'Radius' : <CornerUpLeft size={10} />}
                min={0}
                value={node.corner_radii.top_left}
                onChange={(v) =>
                  onPatchNode(node.id, {
                    corner_radii: { top_left: v, top_right: v, bottom_right: v, bottom_left: v },
                  })
                }
              />
              <IconButton
                active={independentCorners}
                title="Independent corners"
                onClick={() => setIndependentCorners((v) => !v)}
              >
                <Scan size={12} />
              </IconButton>
            </div>

            {independentCorners && (
              <div className="prop-grid-4">
                <NumberField
                  label="TL"
                  min={0}
                  value={node.corner_radii.top_left}
                  onChange={(v) =>
                    onPatchNode(node.id, { corner_radii: { ...node.corner_radii, top_left: v } })
                  }
                />
                <NumberField
                  label="TR"
                  min={0}
                  value={node.corner_radii.top_right}
                  onChange={(v) =>
                    onPatchNode(node.id, { corner_radii: { ...node.corner_radii, top_right: v } })
                  }
                />
                <NumberField
                  label="BR"
                  min={0}
                  value={node.corner_radii.bottom_right}
                  onChange={(v) =>
                    onPatchNode(node.id, { corner_radii: { ...node.corner_radii, bottom_right: v } })
                  }
                />
                <NumberField
                  label="BL"
                  min={0}
                  value={node.corner_radii.bottom_left}
                  onChange={(v) =>
                    onPatchNode(node.id, { corner_radii: { ...node.corner_radii, bottom_left: v } })
                  }
                />
              </div>
            )}

            {(showBlendMode || (node.blend_mode && node.blend_mode !== 'NORMAL')) && (
              <select
                className="field-select"
                value={node.blend_mode || 'NORMAL'}
                onChange={(e) => onPatchNode(node.id, { blend_mode: e.target.value as BlendMode })}
              >
                <option value="NORMAL">Normal</option>
                <option value="MULTIPLY">Multiply</option>
                <option value="SCREEN">Screen</option>
                <option value="OVERLAY">Overlay</option>
                <option value="DARKEN">Darken</option>
                <option value="LIGHTEN">Lighten</option>
                <option value="COLOR_DODGE">Color Dodge</option>
                <option value="COLOR_BURN">Color Burn</option>
                <option value="HARD_LIGHT">Hard Light</option>
                <option value="SOFT_LIGHT">Soft Light</option>
                <option value="DIFFERENCE">Difference</option>
                <option value="EXCLUSION">Exclusion</option>
              </select>
            )}

            {numberVars.length > 0 && (
              <select
                className="field-select"
                value={node.bound_variables?.corner_radius || ''}
                onChange={(e) => {
                  const next = { ...(node.bound_variables ?? {}) };
                  if (e.target.value) next.corner_radius = e.target.value;
                  else delete next.corner_radius;
                  onPatchNode(node.id, { bound_variables: next });
                }}
              >
                <option value="">Radius variable: None</option>
                {numberVars.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </PanelSection>

        {/* SECTION 4: TYPOGRAPHY (Matches typography_panel.png) */}
        {(node.kind === 'TEXT' || node.kind === 'STICKY_NOTE') && node.text_style && (
          <PanelSection
            title="Typography"
            action={
              <IconButton
                title="Save Text Style"
                onClick={() =>
                  void onDispatch({
                    type: 'ADD_SHARED_STYLE',
                    name: `${node.name} Text`,
                    kind: { type: 'TEXT', style: node.text_style! },
                  })
                }
              >
                <LayoutGrid size={12} />
              </IconButton>
            }
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(document.styles ?? []).some((s) => s.kind.type === 'TEXT') && (
                <select
                  className="field-select"
                  value={node.applied_styles?.text_style_id || ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      void onDispatch({
                        type: 'APPLY_SHARED_STYLE',
                        node_id: node.id,
                        style_id: e.target.value,
                      });
                    }
                  }}
                >
                  <option value="">Apply Text Style...</option>
                  {(document.styles ?? [])
                    .filter((s) => s.kind.type === 'TEXT')
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
              )}

              <select
                className="field-select"
                value={node.text_style.font_family}
                onChange={(e) =>
                  onPatchNode(node.id, {
                    text_style: { ...node.text_style!, font_family: e.target.value },
                  })
                }
              >
                <option value="Inter">Inter</option>
                <option value="JetBrains Mono">JetBrains Mono</option>
                <option value="Instrument Serif">Instrument Serif</option>
                <option value="system-ui">System Sans</option>
              </select>

              <div className="prop-grid-2">
                <select
                  className="field-select"
                  aria-label="Font Weight"
                  value={node.text_style.font_weight}
                  onChange={(e) =>
                    onPatchNode(node.id, {
                      text_style: { ...node.text_style!, font_weight: Number(e.target.value) },
                    })
                  }
                >
                  <option value={300}>Light</option>
                  <option value={400}>Regular</option>
                  <option value={500}>Medium</option>
                  <option value={600}>SemiBold</option>
                  <option value={700}>Bold</option>
                  <option value={800}>ExtraBold</option>
                </select>
                <NumberField
                  label=""
                  min={8}
                  value={node.text_style.font_size}
                  onChange={(sz) =>
                    onPatchNode(node.id, {
                      text_style: { ...node.text_style!, font_size: sz, line_height: Math.round(sz * 1.35) },
                    })
                  }
                />
              </div>

              <div className="prop-grid-2">
                <div>
                  <div className="panel-sublabel">Line height</div>
                  <NumberField
                    label="A"
                    min={8}
                    value={node.text_style.line_height}
                    onChange={(lh) =>
                      onPatchNode(node.id, {
                        text_style: { ...node.text_style!, line_height: lh },
                      })
                    }
                  />
                </div>
                <div>
                  <div className="panel-sublabel">Letter spacing</div>
                  <NumberField
                    label="|A|"
                    step={0.1}
                    value={node.text_style.letter_spacing}
                    onChange={(ls) =>
                      onPatchNode(node.id, {
                        text_style: { ...node.text_style!, letter_spacing: ls },
                      })
                    }
                  />
                </div>
              </div>

              <div>
                <div className="panel-sublabel">Alignment</div>
                <div className="prop-row-with-btn">
                  <div className="ui3-seg-bar">
                    {(['LEFT', 'CENTER', 'RIGHT', 'JUSTIFY'] as const).map((align) => (
                      <button
                        key={align}
                        type="button"
                        className={`ui3-seg-btn${node.text_style!.text_align === align ? ' active' : ''}`}
                        title={`Align ${align.toLowerCase()}`}
                        onClick={() =>
                          onPatchNode(node.id, {
                            text_style: { ...node.text_style!, text_align: align },
                          })
                        }
                      >
                        {align === 'LEFT' && <AlignLeft size={12} />}
                        {align === 'CENTER' && <AlignCenter size={12} />}
                        {align === 'RIGHT' && <AlignRight size={12} />}
                        {align === 'JUSTIFY' && <AlignJustify size={12} />}
                      </button>
                    ))}
                  </div>
                  <select
                    className="field-select"
                    value={node.text_auto_resize || 'FIXED'}
                    onChange={(e) =>
                      onPatchNode(node.id, { text_auto_resize: e.target.value as TextAutoResize })
                    }
                  >
                    <option value="FIXED">Fixed size</option>
                    <option value="AUTO_WIDTH">Auto width</option>
                    <option value="AUTO_HEIGHT">Auto height</option>
                  </select>
                  <IconButton
                    active={showTypeSettings}
                    title="Type Settings"
                    onClick={() => setShowTypeSettings((v) => !v)}
                  >
                    <SlidersHorizontal size={12} />
                  </IconButton>
                </div>
              </div>

              {showTypeSettings && (
                <div className="prop-grid-2">
                  <select
                    className="field-select"
                    value={node.text_decoration || 'NONE'}
                    onChange={(e) =>
                      onPatchNode(node.id, { text_decoration: e.target.value as TextDecoration })
                    }
                  >
                    <option value="NONE">Decoration: None</option>
                    <option value="UNDERLINE">Underline</option>
                    <option value="STRIKETHROUGH">Strikethrough</option>
                  </select>
                  {stringVars.length > 0 && (
                    <select
                      className="field-select"
                      value={node.bound_variables?.text || ''}
                      onChange={(e) => {
                        const next = { ...(node.bound_variables ?? {}) };
                        if (e.target.value) next.text = e.target.value;
                        else delete next.text;
                        onPatchNode(node.id, { bound_variables: next });
                      }}
                    >
                      <option value="">Variable: None</option>
                      {stringVars.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
            </div>
          </PanelSection>
        )}

        {/* SECTION 5: FILL */}
        <PanelSection
          title="Fill"
          action={
            <div style={{ display: 'flex', gap: 2 }}>
              {node.fills.length > 0 && (
                <IconButton
                  title="Save Fill as Shared Style"
                  onClick={() =>
                    void onDispatch({
                      type: 'ADD_SHARED_STYLE',
                      name: `${node.name} Fill`,
                      kind: { type: 'COLOR', paint: node.fills[0] },
                    })
                  }
                >
                  <LayoutGrid size={12} />
                </IconButton>
              )}
              <IconButton
                title="Add Fill Layer"
                onClick={() =>
                  onPatchNode(node.id, {
                    fills: [
                      ...node.fills,
                      { type: 'SOLID', color: hexToColor('#D9D9D9'), visible: true },
                    ],
                  })
                }
              >
                <Plus size={13} />
              </IconButton>
            </div>
          }
        >
          {node.fills.length === 0 ? (
            (document.styles ?? []).some((s) => s.kind.type === 'COLOR') ? (
              <select
                className="field-select"
                value=""
                onChange={(e) => {
                  if (e.target.value) {
                    void onDispatch({
                      type: 'APPLY_SHARED_STYLE',
                      node_id: node.id,
                      style_id: e.target.value,
                    });
                  }
                }}
              >
                <option value="">Apply Color Style...</option>
                {(document.styles ?? [])
                  .filter((s) => s.kind.type === 'COLOR')
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </select>
            ) : null
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {node.fills.map((fill, idx) => (
                <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <ColorField
                      hex={
                        fill.type === 'SOLID'
                          ? colorToHex(fill.color)
                          : fill.type === 'LINEAR_GRADIENT' || fill.type === 'RADIAL_GRADIENT'
                            ? colorToHex(fill.stops[0]?.color ?? hexToColor('#0D99FF'))
                            : '#808080'
                      }
                      opacity={fill.type === 'SOLID' ? fill.color.a : 1}
                      paint={fill}
                      pageColors={pageColors}
                      colorVars={colorVars}
                      onCreateVariable={createColorVar}
                      onChangePaint={(next) => updateFillAt(idx, next)}
                      onChange={(hex, alpha = 1) =>
                        updateFillAt(idx, {
                          type: 'SOLID',
                          color: hexToColor(hex, alpha),
                          variable_id: null,
                          visible: fill.visible,
                        })
                      }
                    />
                    <IconButton
                      title={fill.visible !== false ? 'Hide Fill' : 'Show Fill'}
                      onClick={() => updateFillAt(idx, { ...fill, visible: fill.visible === false })}
                    >
                      {fill.visible !== false ? <Eye size={12} /> : <EyeOff size={12} />}
                    </IconButton>
                    <IconButton
                      title="Remove Fill"
                      onClick={() =>
                        onPatchNode(node.id, { fills: node.fills.filter((_, i) => i !== idx) })
                      }
                    >
                      <Minus size={12} />
                    </IconButton>
                  </div>
                  {fill.type === 'SOLID' && fill.variable_id && (
                    <div style={{ fontSize: 10, color: 'var(--accent)', paddingLeft: 4 }}>
                      Bound: {colorVars.find((v) => v.id === fill.variable_id)?.name ?? fill.variable_id}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </PanelSection>

        {/* SECTION 6: STROKE */}
        <PanelSection
          title="Stroke"
          action={
            <IconButton
              title="Add Stroke"
              onClick={() =>
                onPatchNode(node.id, {
                  strokes: [
                    ...node.strokes,
                    {
                      paint: { type: 'SOLID', color: hexToColor('#000000'), visible: true },
                      weight: 1,
                      align: 'INSIDE',
                      cap: 'BUTT',
                      join: 'MITER',
                      dash_pattern: [],
                      visible: true,
                    },
                  ],
                })
              }
            >
              <Plus size={13} />
            </IconButton>
          }
        >
          {node.strokes.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {node.strokes.map((st, idx) => (
                <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <ColorField
                      hex={st.paint.type === 'SOLID' ? colorToHex(st.paint.color) : '#000000'}
                      opacity={st.paint.type === 'SOLID' ? st.paint.color.a : 1}
                      paint={st.paint}
                      pageColors={pageColors}
                      colorVars={colorVars}
                      onCreateVariable={createColorVar}
                      onChangePaint={(next) => updateStrokeAt(idx, { ...st, paint: next })}
                      onChange={(hex, alpha = 1) =>
                        updateStrokeAt(idx, {
                          ...st,
                          paint: { type: 'SOLID', color: hexToColor(hex, alpha), visible: true },
                        })
                      }
                    />
                    <IconButton
                      title={st.visible ? 'Hide Stroke' : 'Show Stroke'}
                      onClick={() => updateStrokeAt(idx, { ...st, visible: !st.visible })}
                    >
                      {st.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                    </IconButton>
                    <IconButton
                      title="Remove Stroke"
                      onClick={() =>
                        onPatchNode(node.id, { strokes: node.strokes.filter((_, i) => i !== idx) })
                      }
                    >
                      <Minus size={12} />
                    </IconButton>
                  </div>
                  <div className="prop-grid-3">
                    <select
                      className="field-select"
                      value={st.align}
                      onChange={(e) =>
                        updateStrokeAt(idx, { ...st, align: e.target.value as Stroke['align'] })
                      }
                    >
                      <option value="INSIDE">Inside</option>
                      <option value="CENTER">Center</option>
                      <option value="OUTSIDE">Outside</option>
                    </select>
                    <NumberField
                      label="W"
                      min={0.5}
                      step={0.5}
                      value={st.weight}
                      onChange={(w) => updateStrokeAt(idx, { ...st, weight: w })}
                    />
                    <select
                      className="field-select"
                      value={st.dash_pattern.length > 0 ? 'DASH' : 'SOLID'}
                      onChange={(e) =>
                        updateStrokeAt(idx, {
                          ...st,
                          dash_pattern: e.target.value === 'DASH' ? [6, 4] : [],
                        })
                      }
                    >
                      <option value="SOLID">Solid</option>
                      <option value="DASH">Dash</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </PanelSection>

        {/* SECTION 7: EFFECTS */}
        <PanelSection
          title="Effects"
          action={
            <div style={{ display: 'flex', gap: 2 }}>
              <IconButton
                title="Add Drop Shadow"
                onClick={() =>
                  onPatchNode(node.id, {
                    effects: [
                      ...node.effects,
                      {
                        type: 'DROP_SHADOW',
                        color: { r: 0, g: 0, b: 0, a: 0.25 },
                        offset_x: 0,
                        offset_y: 4,
                        blur: 4,
                        spread: 0,
                        visible: true,
                      },
                    ],
                  })
                }
              >
                <Plus size={13} />
              </IconButton>
            </div>
          }
        >
          {node.effects.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {node.effects.map((eff, idx) => (
                <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <select
                      className="field-select"
                      style={{ flex: 1 }}
                      value={eff.type}
                      onChange={(e) => {
                        const t = e.target.value as Effect['type'];
                        if (t === 'LAYER_BLUR') {
                          updateEffectAt(idx, { type: 'LAYER_BLUR', radius: 4, visible: eff.visible });
                        } else {
                          updateEffectAt(idx, {
                            type: t,
                            color: { r: 0, g: 0, b: 0, a: 0.25 },
                            offset_x: 0,
                            offset_y: 4,
                            blur: 4,
                            spread: 0,
                            visible: eff.visible,
                          });
                        }
                      }}
                    >
                      <option value="DROP_SHADOW">Drop shadow</option>
                      <option value="INNER_SHADOW">Inner shadow</option>
                      <option value="LAYER_BLUR">Layer blur</option>
                    </select>
                    <IconButton
                      title={eff.visible ? 'Hide Effect' : 'Show Effect'}
                      onClick={() => updateEffectAt(idx, { ...eff, visible: !eff.visible })}
                    >
                      {eff.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                    </IconButton>
                    <IconButton
                      title="Remove Effect"
                      onClick={() =>
                        onPatchNode(node.id, {
                          effects: node.effects.filter((_, i) => i !== idx),
                        })
                      }
                    >
                      <Minus size={12} />
                    </IconButton>
                  </div>
                  {(eff.type === 'DROP_SHADOW' || eff.type === 'INNER_SHADOW') && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <ColorField
                        hex={colorToHex(eff.color)}
                        opacity={eff.color.a}
                        pageColors={pageColors}
                        colorVars={colorVars}
                        onChange={(hex, alpha = 0.25) =>
                          updateEffectAt(idx, { ...eff, color: hexToColor(hex, alpha) })
                        }
                      />
                      <div className="prop-grid-3">
                        <NumberField
                          label="X"
                          value={eff.offset_x}
                          onChange={(v) => updateEffectAt(idx, { ...eff, offset_x: v })}
                        />
                        <NumberField
                          label="Y"
                          value={eff.offset_y}
                          onChange={(v) => updateEffectAt(idx, { ...eff, offset_y: v })}
                        />
                        <NumberField
                          label="B"
                          min={0}
                          value={eff.blur}
                          onChange={(v) => updateEffectAt(idx, { ...eff, blur: v })}
                        />
                      </div>
                    </div>
                  )}
                  {eff.type === 'LAYER_BLUR' && (
                    <NumberField
                      label="Blur"
                      min={0}
                      value={eff.radius}
                      onChange={(v) => updateEffectAt(idx, { ...eff, radius: v })}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </PanelSection>

        {node.kind === 'SLIDE' && (
          <PanelSection title="Presenter Notes">
            <textarea
              rows={4}
              className="field-textarea"
              value={node.presenter_notes || ''}
              placeholder="Write speaking notes for Presentation Mode..."
              onChange={(e) => onPatchNode(node.id, { presenter_notes: e.target.value })}
            />
          </PanelSection>
        )}

        {/* SECTION 8: EXPORT (Matches dev_mode_inspect.png Export panel) */}
        <PanelSection title="Export">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 24px', gap: 6, alignItems: 'center' }}>
              <select
                className="field-select"
                value={exportScale}
                onChange={(e) => setExportScale(e.target.value as '1x' | '2x' | '3x')}
              >
                <option value="1x">1x</option>
                <option value="2x">2x</option>
                <option value="3x">3x</option>
              </select>
              <select
                className="field-select"
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value as 'PNG' | 'SVG' | 'JSON')}
              >
                <option value="PNG">PNG</option>
                <option value="SVG">SVG</option>
                <option value="JSON">JSON</option>
              </select>
              <IconButton onClick={onExportTokens} title="Tokens JSON">
                <MoreHorizontal size={12} />
              </IconButton>
            </div>
            <button
              type="button"
              className="icon-btn subtle"
              style={{ width: '100%', height: 28 }}
              onClick={() => triggerExport(node)}
            >
              <span>Export {node.name}</span>
            </button>
          </div>
        </PanelSection>
      </div>
    </aside>
  );
};
