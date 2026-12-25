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
  Download,
  Eye,
  EyeOff,
  FlipHorizontal,
  FlipVertical,
  HardDrive,
  LayoutGrid,
  Link2,
  Lock,
  Minus,
  Play,
  Plus,
  Presentation,
  RotateCw,
  Share2,
  Sliders,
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
          collectionName: c.name,
          activeVal: v.values_by_mode[c.active_mode_id],
        })),
      ),
    [document.collections],
  );
  const colorVars = React.useMemo(
    () => allVariables.filter((v) => v.activeVal?.type === 'COLOR'),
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

  const renderHeader = () => (
    <>
      <div className="inspector-top-row">
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 11,
            color: 'var(--text-muted)',
          }}
          title="100% local-first workspace."
        >
          <HardDrive size={12} />
          <span>Local</span>
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, position: 'relative' }}>
          {mode === 'slides' ? (
            <IconButton subtle title="Present Slide Deck" onClick={onPresentSlides}>
              <Presentation size={13} />
            </IconButton>
          ) : (
            <IconButton subtle title="Play Prototype (Ctrl+Enter)" onClick={onPlayPrototype}>
              <Play size={13} />
            </IconButton>
          )}

          <IconButton
            primary
            title="Share & Export"
            onClick={(e) => {
              e.stopPropagation();
              setZoomMenuOpen(false);
              setShareMenuOpen((v) => !v);
            }}
          >
            <Share2 size={12} />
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
                <span>Save Portable .minfigma...</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setShareMenuOpen(false);
                  onExportSvg();
                }}
              >
                <span>Export Page SVG...</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setShareMenuOpen(false);
                  onExportPng();
                }}
              >
                <span>Export PNG Snapshot...</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setShareMenuOpen(false);
                  onExportTokens();
                }}
              >
                <span>Export W3C Tokens JSON...</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="inspector-tabs-row">
        {inspectorTab === 'dev' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 8px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              <Code2 size={12} />
              <span>Dev Mode</span>
            </span>
            <button type="button" className="icon-btn" onClick={onToggleDevMode}>
              Exit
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
            <span className="statusbar-mono">{Math.round(zoom * 100)}%</span>
            <ChevronDown size={11} />
          </IconButton>

          {zoomMenuOpen && (
            <div
              className="popover-menu"
              style={{ top: 30, right: 0 }}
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
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span>{node.kind.replace('_', ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}</span>
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {node.kind !== 'COMPONENT' && node.kind !== 'INSTANCE' && node.kind !== 'COMPONENT_SET' && (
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
          </div>
        </div>
      )}
    </>
  );

  // DEV MODE INSPECTOR
  if (inspectorTab === 'dev') {
    return (
      <aside className="inspector" aria-label="Developer Mode Inspector">
        {renderHeader()}
        <div className="panel-scroll">
          <PanelSection
            title="Inspect & Handoff"
            action={
              node && (
                <IconButton
                  active={node.dev.ready_for_dev}
                  onClick={() =>
                    onPatchNode(node.id, {
                      dev: { ...node.dev, ready_for_dev: !node.dev.ready_for_dev },
                    })
                  }
                >
                  <Check size={12} />
                  <span>{node.dev.ready_for_dev ? 'Ready' : 'Mark Ready'}</span>
                </IconButton>
              )
            }
          >
            {!inspection ? (
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                Select any layer or frame to inspect computed CSS properties, layout rules, and token bindings.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600 }}>{inspection.name}</span>
                  <span className="statusbar-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    {Math.round(inspection.width)} × {Math.round(inspection.height)}
                  </span>
                </div>

                <div className="code-block">{inspection.css}</div>

                {inspection.tokens.length > 0 && (
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                    Bound tokens: <span className="statusbar-mono">{inspection.tokens.join(', ')}</span>
                  </div>
                )}

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <IconButton
                    primary
                    onClick={() => {
                      void navigator.clipboard?.writeText(inspection.css);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1200);
                    }}
                  >
                    <Copy size={12} />
                    <span>{copied ? 'Copied CSS' : 'Copy CSS'}</span>
                  </IconButton>
                  <IconButton subtle onClick={() => onExportNodeSvg(inspection.node_id, inspection.name)}>
                    <Download size={12} />
                    <span>Layer SVG</span>
                  </IconButton>
                  <IconButton subtle onClick={onExportPng}>
                    <Download size={12} />
                    <span>PNG</span>
                  </IconButton>
                </div>

                {node && (
                  <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
                        Implementation Notes
                      </div>
                      <textarea
                        rows={3}
                        className="field-textarea"
                        value={node.dev.notes}
                        placeholder="Add handoff guidance or ticket references..."
                        onChange={(e) =>
                          onPatchNode(node.id, {
                            dev: { ...node.dev, notes: e.target.value },
                          })
                        }
                      />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
                        Dev Resources ({node.dev.links.length})
                      </div>
                      {node.dev.links.map((lk, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '4px 6px',
                            background: 'var(--app-bg)',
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
                            background: 'var(--app-bg)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius-xs)',
                            padding: '3px 6px',
                            fontFamily: 'var(--font-ui)',
                          }}
                        />
                        <div style={{ display: 'flex', gap: 4 }}>
                          <input
                            className="field-input"
                            placeholder="https://..."
                            value={newLinkUrl}
                            onChange={(e) => setNewLinkUrl(e.target.value)}
                            style={{
                              background: 'var(--app-bg)',
                              border: '1px solid var(--border)',
                              borderRadius: 'var(--radius-xs)',
                              padding: '3px 6px',
                              fontFamily: 'var(--font-ui)',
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
                  </>
                )}
              </div>
            )}
          </PanelSection>

          <PanelSection
            title="Design Tokens (W3C JSON)"
            action={
              <IconButton title="Export Tokens JSON" onClick={onExportTokens}>
                <Download size={12} />
              </IconButton>
            }
          >
            <div className="code-block" style={{ maxHeight: 260, overflow: 'auto' }}>
              {tokensJson}
            </div>
          </PanelSection>
        </div>
      </aside>
    );
  }

  // PROTOTYPE TAB
  if (inspectorTab === 'prototype') {
    const protoSettings = page.prototype_settings ?? {
      device: 'NONE',
      orientation: 'PORTRAIT',
      background: hexToColor('#171923'),
      starting_frame_id: null,
    };
    const flowStarts = frames.filter((f) => f.interactions.length > 0 || f.id === protoSettings.starting_frame_id);

    return (
      <aside className="inspector" aria-label="Prototype Inspector">
        {renderHeader()}
        <div className="panel-scroll">
          {!node ? (
            <>
              <PanelSection title="Prototype settings">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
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
                    <option value="NONE">Device: None (Responsive)</option>
                    <option value="IPHONE_15">iPhone 15 (393 × 852)</option>
                    <option value="ANDROID">Android Compact (412 × 915)</option>
                    <option value="DESKTOP">Desktop (1440 × 900)</option>
                  </select>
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
                    <option value="">Starting Frame: Auto (First)</option>
                    {frames.map((f) => (
                      <option key={f.id} value={f.id}>
                        Start: {f.name}
                      </option>
                    ))}
                  </select>
                  <ColorField
                    label="BG"
                    hex={colorToHex(protoSettings.background)}
                    onChange={(hex) =>
                      void onDispatch({
                        type: 'SET_PAGE_PROTOTYPE_SETTINGS',
                        settings: { ...protoSettings, background: hexToColor(hex) },
                      })
                    }
                  />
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
                          padding: '5px 8px',
                          background: 'var(--surface-2)',
                          borderRadius: 'var(--radius-xs)',
                          fontSize: 11,
                        }}
                      >
                        <span>{f.name}</span>
                        <IconButton onClick={onPlayPrototype}>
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
                    subtle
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
                    <Plus size={12} />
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
                        border: '1px solid var(--border)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <select
                          className="field-select"
                          style={{ width: 110 }}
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
                          <Trash2 size={11} />
                        </IconButton>
                      </div>

                      <select
                        className="field-select"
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
                          label="MS"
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
              <Play size={13} />
              <span>Launch Prototype Player</span>
            </IconButton>
          </PanelSection>
        </div>
      </aside>
    );
  }

  // EMPTY SELECTION -> FRAME PRESETS (when Frame tool active) + PAGE SETTINGS, STYLES, VARIABLES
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
                        className="menu-item"
                        style={{ padding: '4px 6px' }}
                        onClick={() => onInsertPresetFrame(p.name, p.w, p.h)}
                      >
                        <span>{p.name}</span>
                        <span className="menu-shortcut">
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
              onChange={(hex) => onSetPageBackground(hex)}
            />
          </PanelSection>

          <PanelSection
            title="Local Variables"
            action={
              <IconButton title="Open Variables Table" onClick={onOpenVariablesModal}>
                <Sliders size={12} />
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
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: 2,
                            background: colorToHex(v.activeVal.value),
                            border: '1px solid var(--border-strong)',
                          }}
                        />
                        <span className="statusbar-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                          {colorToHex(v.activeVal.value)}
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

          <PanelSection title={`Local Styles (${(document.styles ?? []).length})`}>
            {(document.styles ?? []).length === 0 ? (
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>No shared styles saved yet.</div>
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
            <div className="prop-grid-2">
              <IconButton subtle onClick={onExportSvg}>
                <Download size={12} />
                <span>SVG</span>
              </IconButton>
              <IconButton subtle onClick={onExportPng}>
                <Download size={12} />
                <span>PNG</span>
              </IconButton>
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
    const commonFillHex = firstFill?.type === 'SOLID' ? colorToHex(firstFill.color) : '#7668F2';
    const avgOpacity = Math.round(
      (selectedNodes.reduce((s, n) => s + n.opacity, 0) / selectedNodes.length) * 100,
    );
    const avgRadius = Math.round(
      selectedNodes.reduce((s, n) => s + n.corner_radii.top_left, 0) / selectedNodes.length,
    );

    return (
      <aside className="inspector" aria-label="Multi-Selection Inspector">
        {renderHeader()}
        <div className="panel-scroll">
          <PanelSection
            title={`${selectedNodes.length} Layers Selected`}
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
                  <span>Combine as Variants</span>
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

          <PanelSection title="Bulk Appearance">
            <div className="prop-grid-2">
              <NumberField
                label="OP%"
                min={0}
                max={100}
                value={avgOpacity}
                onChange={(v) =>
                  onBatchPatchNodes(selectedNodes.map((n) => [n.id, { opacity: v / 100 }]))
                }
              />
              <NumberField
                label="R"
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

          <PanelSection title="Bulk Fill">
            <ColorField
              hex={commonFillHex}
              onChange={(hex) =>
                onBatchPatchNodes(
                  selectedNodes.map((n) => [
                    n.id,
                    { fills: [{ type: 'SOLID', color: hexToColor(hex), variable_id: null, visible: true }] },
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
                        background: 'var(--app-bg)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-xs)',
                        padding: '3px 6px',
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
                      background: 'var(--app-bg)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-xs)',
                      padding: '3px 6px',
                      fontFamily: 'var(--font-ui)',
                    }}
                  />
                  <div style={{ display: 'flex', gap: 4 }}>
                    <input
                      className="field-input"
                      placeholder="Value"
                      value={newVariantVal}
                      onChange={(e) => setNewVariantVal(e.target.value)}
                      style={{
                        background: 'var(--app-bg)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-xs)',
                        padding: '3px 6px',
                        fontFamily: 'var(--font-ui)',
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

        {/* SECTION 1: POSITION (UI3 6-Button Align + X/Y + Rot/Flip + Constraints) */}
        <PanelSection
          title="Position"
          action={
            parentNode ? (
              <IconButton
                active={showConstraints}
                title="Constraints"
                onClick={() => setShowConstraints((v) => !v)}
              >
                <Sliders size={11} />
              </IconButton>
            ) : undefined
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="prop-grid-2">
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
            </div>

            <div className="prop-grid-2">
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
              <NumberField
                label={propertyLabels ? 'Angle' : '∠'}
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
            </div>

            {parentNode && showConstraints && (
              <div
                style={{
                  marginTop: 4,
                  padding: 8,
                  background: 'var(--app-bg)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>
                  Constraints
                </div>
                <div className="prop-grid-2">
                  <select
                    className="field-select"
                    value={node.constraints.horizontal}
                    onChange={(e) =>
                      onPatchNode(node.id, {
                        constraints: { ...node.constraints, horizontal: e.target.value as ConstraintAxis },
                      })
                    }
                  >
                    <option value="MIN">H: Left</option>
                    <option value="CENTER">H: Center</option>
                    <option value="MAX">H: Right</option>
                    <option value="STRETCH">H: Left &amp; Right</option>
                    <option value="SCALE">H: Scale</option>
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
                    <option value="MIN">V: Top</option>
                    <option value="CENTER">V: Center</option>
                    <option value="MAX">V: Bottom</option>
                    <option value="STRETCH">V: Top &amp; Bottom</option>
                    <option value="SCALE">V: Scale</option>
                  </select>
                </div>
              </div>
            )}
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
                  <Plus size={11} />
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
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

            <div className="prop-grid-2">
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
                  Ignore auto layout (Absolute position)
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
                  color: 'var(--text-secondary)',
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
                  label="RATIO%"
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

        {/* SECTION 3: APPEARANCE (Opacity + Blend Mode + Independent Corner Radii + Number Var bindings) */}
        <PanelSection
          title="Appearance"
          action={
            <div style={{ display: 'flex', gap: 2 }}>
              <IconButton
                title={node.visible ? 'Hide' : 'Show'}
                onClick={() => onPatchNode(node.id, { visible: !node.visible })}
              >
                {node.visible ? <Eye size={12} /> : <EyeOff size={12} />}
              </IconButton>
              <IconButton
                active={independentCorners}
                title="Independent corners"
                onClick={() => setIndependentCorners((v) => !v)}
              >
                <Sliders size={11} />
              </IconButton>
            </div>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="prop-grid-2">
              <NumberField
                label={propertyLabels ? 'Opacity' : 'OP%'}
                min={0}
                max={100}
                value={Math.round(node.opacity * 100)}
                onChange={(v) => onPatchNode(node.id, { opacity: v / 100 })}
              />
              <NumberField
                label={propertyLabels ? 'Radius' : 'R'}
                min={0}
                value={node.corner_radii.top_left}
                onChange={(v) =>
                  onPatchNode(node.id, {
                    corner_radii: { top_left: v, top_right: v, bottom_right: v, bottom_left: v },
                  })
                }
              />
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

            <select
              className="field-select"
              value={node.blend_mode || 'NORMAL'}
              onChange={(e) => onPatchNode(node.id, { blend_mode: e.target.value as BlendMode })}
            >
              <option value="NORMAL">Blend: Normal</option>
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
                    Radius Var: {v.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </PanelSection>

        {/* SECTION 4: TYPOGRAPHY */}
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
                <Sparkles size={11} />
              </IconButton>
            }
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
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
                        Style: {s.name}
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
                <option value="Inter">Inter (UI Sans)</option>
                <option value="JetBrains Mono">JetBrains Mono (Code)</option>
                <option value="Instrument Serif">Instrument Serif</option>
                <option value="system-ui">System Sans</option>
              </select>
              <div className="prop-grid-2">
                <NumberField
                  label="SZ"
                  min={8}
                  value={node.text_style.font_size}
                  onChange={(sz) =>
                    onPatchNode(node.id, {
                      text_style: { ...node.text_style!, font_size: sz, line_height: Math.round(sz * 1.35) },
                    })
                  }
                />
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
                  <option value={300}>Light (300)</option>
                  <option value={400}>Regular (400)</option>
                  <option value={500}>Medium (500)</option>
                  <option value={600}>SemiBold (600)</option>
                  <option value={700}>Bold (700)</option>
                  <option value={800}>ExtraBold (800)</option>
                </select>
                <NumberField
                  label="LH"
                  min={8}
                  value={node.text_style.line_height}
                  onChange={(lh) =>
                    onPatchNode(node.id, {
                      text_style: { ...node.text_style!, line_height: lh },
                    })
                  }
                />
                <NumberField
                  label="LS"
                  step={0.1}
                  value={node.text_style.letter_spacing}
                  onChange={(ls) =>
                    onPatchNode(node.id, {
                      text_style: { ...node.text_style!, letter_spacing: ls },
                    })
                  }
                />
              </div>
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
              <div className="prop-grid-2">
                <select
                  className="field-select"
                  value={node.text_auto_resize || 'FIXED'}
                  onChange={(e) =>
                    onPatchNode(node.id, { text_auto_resize: e.target.value as TextAutoResize })
                  }
                >
                  <option value="FIXED">Size: Fixed</option>
                  <option value="AUTO_WIDTH">Auto Width</option>
                  <option value="AUTO_HEIGHT">Auto Height</option>
                </select>
                <select
                  className="field-select"
                  value={node.text_decoration || 'NONE'}
                  onChange={(e) =>
                    onPatchNode(node.id, { text_decoration: e.target.value as TextDecoration })
                  }
                >
                  <option value="NONE">Decor: None</option>
                  <option value="UNDERLINE">Underline</option>
                  <option value="STRIKETHROUGH">Strikethrough</option>
                </select>
              </div>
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
                  <option value="">Text variable: None</option>
                  {stringVars.map((v) => (
                    <option key={v.id} value={v.id}>
                      String Var: {v.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </PanelSection>
        )}

        {/* SECTION 5: MULTI-LAYER FILL (Solid + Linear Gradient + Radial Gradient + Styles + Variables) */}
        <PanelSection
          title={`Fill (${node.fills.length})`}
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
                  <Sparkles size={11} />
                </IconButton>
              )}
              <IconButton
                title="Add Fill Layer"
                onClick={() =>
                  onPatchNode(node.id, {
                    fills: [
                      ...node.fills,
                      { type: 'SOLID', color: hexToColor('#7668F2'), visible: true },
                    ],
                  })
                }
              >
                <Plus size={12} />
              </IconButton>
            </div>
          }
        >
          {node.fills.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>No fills applied.</div>
              {(document.styles ?? []).some((s) => s.kind.type === 'COLOR') && (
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
                        Style: {s.name}
                      </option>
                    ))}
                </select>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(document.styles ?? []).some((s) => s.kind.type === 'COLOR') && (
                <select
                  className="field-select"
                  value={node.applied_styles?.fill_style_id || ''}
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
                        Style: {s.name}
                      </option>
                    ))}
                </select>
              )}
              {node.fills.map((fill, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: 6,
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-xs)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                    <select
                      className="field-select"
                      style={{ height: 22 }}
                      value={fill.type}
                      onChange={(e) => {
                        const t = e.target.value;
                        if (t === 'SOLID') {
                          updateFillAt(idx, {
                            type: 'SOLID',
                            color: hexToColor('#7668F2'),
                            visible: true,
                          });
                        } else if (t === 'LINEAR_GRADIENT') {
                          updateFillAt(idx, {
                            type: 'LINEAR_GRADIENT',
                            start: [0, 0],
                            end: [1, 1],
                            stops: [
                              { offset: 0, color: hexToColor('#7668F2') },
                              { offset: 1, color: hexToColor('#35B881') },
                            ],
                            visible: true,
                          });
                        } else if (t === 'RADIAL_GRADIENT') {
                          updateFillAt(idx, {
                            type: 'RADIAL_GRADIENT',
                            center: [0.5, 0.5],
                            radius: 0.7,
                            stops: [
                              { offset: 0, color: hexToColor('#8B80FF') },
                              { offset: 1, color: hexToColor('#20212B') },
                            ],
                            visible: true,
                          });
                        }
                      }}
                    >
                      <option value="SOLID">Solid</option>
                      <option value="LINEAR_GRADIENT">Linear Gradient</option>
                      <option value="RADIAL_GRADIENT">Radial Gradient</option>
                      {fill.type === 'IMAGE' && <option value="IMAGE">Image</option>}
                    </select>
                    <IconButton
                      title={fill.visible !== false ? 'Hide Fill' : 'Show Fill'}
                      onClick={() => updateFillAt(idx, { ...fill, visible: fill.visible === false })}
                    >
                      {fill.visible !== false ? <Eye size={11} /> : <EyeOff size={11} />}
                    </IconButton>
                    <IconButton
                      title="Remove Fill"
                      onClick={() =>
                        onPatchNode(node.id, { fills: node.fills.filter((_, i) => i !== idx) })
                      }
                    >
                      <Trash2 size={11} />
                    </IconButton>
                  </div>

                  {fill.type === 'SOLID' && (
                    <>
                      <ColorField
                        hex={colorToHex(fill.color)}
                        onChange={(hex) =>
                          updateFillAt(idx, {
                            type: 'SOLID',
                            color: hexToColor(hex, fill.color.a),
                            variable_id: null,
                            visible: fill.visible,
                          })
                        }
                      />
                      {colorVars.length > 0 && (
                        <select
                          className="field-select"
                          value={fill.variable_id || ''}
                          onChange={(e) =>
                            updateFillAt(idx, {
                              type: 'SOLID',
                              color: fill.color,
                              variable_id: e.target.value || null,
                              visible: fill.visible,
                            })
                          }
                        >
                          <option value="">No bound variable</option>
                          {colorVars.map((v) => (
                            <option key={v.id} value={v.id}>
                              Var: {v.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </>
                  )}

                  {(fill.type === 'LINEAR_GRADIENT' || fill.type === 'RADIAL_GRADIENT') && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {fill.stops.map((st, sIdx) => (
                        <ColorField
                          key={sIdx}
                          label={`${Math.round(st.offset * 100)}%`}
                          hex={colorToHex(st.color)}
                          onChange={(hex) => {
                            const nextStops = fill.stops.map((s, si) =>
                              si === sIdx ? { ...s, color: hexToColor(hex) } : s,
                            );
                            updateFillAt(idx, { ...fill, stops: nextStops });
                          }}
                        />
                      ))}
                    </div>
                  )}

                  {fill.type === 'IMAGE' && (
                    <div className="statusbar-mono" style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                      Asset: {fill.asset_id}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </PanelSection>

        {/* SECTION 6: MULTI-LAYER STROKE */}
        <PanelSection
          title={`Stroke (${node.strokes.length})`}
          action={
            <IconButton
              title="Add Stroke"
              onClick={() =>
                onPatchNode(node.id, {
                  strokes: [
                    ...node.strokes,
                    {
                      paint: { type: 'SOLID', color: hexToColor('#C2C3CE'), visible: true },
                      weight: 1.5,
                      align: 'CENTER',
                      cap: 'ROUND',
                      join: 'ROUND',
                      dash_pattern: [],
                      visible: true,
                    },
                  ],
                })
              }
            >
              <Plus size={12} />
            </IconButton>
          }
        >
          {node.strokes.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>No strokes applied.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {node.strokes.map((st, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: 6,
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-xs)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div className="prop-grid-2">
                    <ColorField
                      hex={st.paint.type === 'SOLID' ? colorToHex(st.paint.color) : '#C2C3CE'}
                      onChange={(hex) =>
                        updateStrokeAt(idx, {
                          ...st,
                          paint: { type: 'SOLID', color: hexToColor(hex), visible: true },
                        })
                      }
                    />
                    <div style={{ display: 'flex', gap: 4 }}>
                      <div style={{ flex: 1 }}>
                        <NumberField
                          label="PX"
                          min={0.5}
                          step={0.5}
                          value={st.weight}
                          onChange={(w) => updateStrokeAt(idx, { ...st, weight: w })}
                        />
                      </div>
                      <IconButton
                        title="Remove Stroke"
                        onClick={() =>
                          onPatchNode(node.id, { strokes: node.strokes.filter((_, i) => i !== idx) })
                        }
                      >
                        <Trash2 size={11} />
                      </IconButton>
                    </div>
                  </div>
                  <div className="prop-grid-2">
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
                      <option value="DASH">Dashed</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </PanelSection>

        {/* SECTION 7: EFFECTS */}
        <PanelSection
          title={`Effects (${node.effects.length})`}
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
                        color: { r: 0, g: 0, b: 0, a: 0.35 },
                        offset_x: 0,
                        offset_y: 8,
                        blur: 20,
                        spread: 0,
                        visible: true,
                      },
                    ],
                  })
                }
              >
                <Plus size={11} />
                <span>Shadow</span>
              </IconButton>
              <IconButton
                title="Add Layer Blur"
                onClick={() =>
                  onPatchNode(node.id, {
                    effects: [...node.effects, { type: 'LAYER_BLUR', radius: 6, visible: true }],
                  })
                }
              >
                <Plus size={11} />
                <span>Blur</span>
              </IconButton>
            </div>
          }
        >
          {node.effects.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>No effects applied.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {node.effects.map((eff, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: 6,
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-xs)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 11, fontWeight: 500 }}>
                      {eff.type === 'DROP_SHADOW'
                        ? 'Drop Shadow'
                        : eff.type === 'INNER_SHADOW'
                          ? 'Inner Shadow'
                          : 'Layer Blur'}
                    </span>
                    <div style={{ display: 'flex', gap: 2 }}>
                      <IconButton
                        title={eff.visible ? 'Hide Effect' : 'Show Effect'}
                        onClick={() => updateEffectAt(idx, { ...eff, visible: !eff.visible })}
                      >
                        {eff.visible ? <Eye size={11} /> : <EyeOff size={11} />}
                      </IconButton>
                      <IconButton
                        title="Remove Effect"
                        onClick={() =>
                          onPatchNode(node.id, {
                            effects: node.effects.filter((_, i) => i !== idx),
                          })
                        }
                      >
                        <Trash2 size={11} />
                      </IconButton>
                    </div>
                  </div>
                  {(eff.type === 'DROP_SHADOW' || eff.type === 'INNER_SHADOW') && (
                    <>
                      <ColorField
                        hex={colorToHex(eff.color)}
                        onChange={(hex) =>
                          updateEffectAt(idx, { ...eff, color: hexToColor(hex, eff.color.a) })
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
                    </>
                  )}
                  {eff.type === 'LAYER_BLUR' && (
                    <NumberField
                      label="BLUR"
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

        <PanelSection title={`Export "${node.name}"`}>
          <div className="prop-grid-3">
            <IconButton subtle onClick={() => onExportNodeSvg(node.id, node.name)}>
              <Download size={11} />
              <span>SVG</span>
            </IconButton>
            <IconButton subtle onClick={onExportPng}>
              <Download size={11} />
              <span>PNG</span>
            </IconButton>
            <IconButton subtle onClick={onExportTokens}>
              <Download size={11} />
              <span>JSON</span>
            </IconButton>
          </div>
        </PanelSection>
      </div>
    </aside>
  );
};
