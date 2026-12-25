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
  FlipHorizontal,
  FlipVertical,
  HardDrive,
  LayoutGrid,
  Minus,
  Play,
  Plus,
  Presentation,
  Share2,
  Trash2,
} from 'lucide-react';
import {
  AutoLayoutMode,
  AxisSizing,
  colorToHex,
  ConstraintAxis,
  DevInspection,
  Effect,
  hexToColor,
  InspectorTab,
  Interaction,
  LayoutAlign,
  Page,
  StudioDocument,
  StudioMode,
  StudioNode,
} from '../types/studio';
import { ColorField, IconButton, NumberField, PanelSection } from './ui/Controls';

interface RightInspectorProps {
  mode: StudioMode;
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
  onTogglePropertyLabels: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoom100: () => void;
  onFitCanvas: () => void;
  onPatchNode: (nodeId: string, patch: Record<string, unknown>) => void;
  onSetPageBackground: (hex: string) => void;
  onAlign: (align: string) => void;
  onDistribute: (axis: 'HORIZONTAL' | 'VERTICAL') => void;
  onMakeComponent: (nodeId: string) => void;
  onSaveAs: () => void;
  onExportSvg: () => void;
  onExportPng: () => void;
  onExportTokens: () => void;
  onPlayPrototype: () => void;
  onPresentSlides: () => void;
}

export const RightInspector: React.FC<RightInspectorProps> = ({
  mode,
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
  onTogglePropertyLabels,
  onZoomIn,
  onZoomOut,
  onZoom100,
  onFitCanvas,
  onPatchNode,
  onSetPageBackground,
  onAlign,
  onDistribute,
  onMakeComponent,
  onSaveAs,
  onExportSvg,
  onExportPng,
  onExportTokens,
  onPlayPrototype,
  onPresentSlides,
}) => {
  const [copied, setCopied] = React.useState(false);
  const [zoomMenuOpen, setZoomMenuOpen] = React.useState(false);
  const [shareMenuOpen, setShareMenuOpen] = React.useState(false);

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
  const colorVars = React.useMemo(
    () => document.collections.flatMap((c) => c.variables),
    [document],
  );

  const renderHeader = () => (
    <>
      {/* UI3 Row 1: Local presence, Present, Share */}
      <div className="inspector-top-row">
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 11,
            color: 'var(--text-muted)',
          }}
          title="100% local-first workspace. Multiplayer cloud sync is planned."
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
                <span>Export SVG Vector...</span>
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

      {/* UI3 Row 2: Design | Prototype tabs + Zoom dropdown */}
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
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleDevMode}
            >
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

      {/* Object Header Row */}
      {node && (
        <div className="inspector-object-header">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span>{node.kind.charAt(0) + node.kind.slice(1).toLowerCase()}</span>
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {node.kind !== 'COMPONENT' && node.kind !== 'INSTANCE' && (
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
                  <IconButton subtle onClick={onExportSvg}>
                    <Download size={12} />
                    <span>SVG</span>
                  </IconButton>
                  <IconButton subtle onClick={onExportPng}>
                    <Download size={12} />
                    <span>PNG</span>
                  </IconButton>
                </div>

                {node && (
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

  if (inspectorTab === 'prototype') {
    return (
      <aside className="inspector" aria-label="Prototype Inspector">
        {renderHeader()}
        <div className="panel-scroll">
          <PanelSection
            title="Interactions"
            action={
              node && frames.length > 0 ? (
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
            {!node ? (
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                Select a frame, button, or layer to add interactive navigation, overlays, or transitions.
              </div>
            ) : node.interactions.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                No interactions on &ldquo;{node.name}&rdquo;. Click + to connect it to a destination frame.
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
                            next[idx] = { ...inter, action: { type: 'NAVIGATE', target_frame_id: e.target.value } };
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

          <PanelSection title="Flows">
            <IconButton primary onClick={onPlayPrototype}>
              <Play size={13} />
              <span>Launch Prototype Player</span>
            </IconButton>
          </PanelSection>
        </div>
      </aside>
    );
  }

  // Design Inspector (Empty selection -> Page Settings)
  if (selectedNodes.length === 0) {
    return (
      <aside className="inspector" aria-label="Properties Inspector">
        {renderHeader()}
        <div className="panel-scroll">
          <PanelSection title="Page">
            <ColorField
              label="BG"
              hex={colorToHex(page.background)}
              onChange={(hex) => onSetPageBackground(hex)}
            />
          </PanelSection>
          <PanelSection title="Local Variables">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {colorVars.map((v) => (
                <div key={v.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                  <span className="statusbar-mono" style={{ color: 'var(--text-secondary)' }}>
                    {v.name}
                  </span>
                </div>
              ))}
            </div>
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

  // Multi-Selection Alignment
  if (!node) {
    return (
      <aside className="inspector" aria-label="Multi-Selection Alignment">
        {renderHeader()}
        <div className="panel-scroll">
          <PanelSection title={`${selectedNodes.length} Layers Selected`}>
            <div className="ui3-seg-bar" style={{ marginBottom: 8 }}>
              <button type="button" className="ui3-seg-btn" title="Align Left" onClick={() => onAlign('LEFT')}>
                <AlignStartHorizontal size={13} />
              </button>
              <button
                type="button"
                className="ui3-seg-btn"
                title="Align Center Horizontal"
                onClick={() => onAlign('CENTER_H')}
              >
                <AlignCenterHorizontal size={13} />
              </button>
              <button type="button" className="ui3-seg-btn" title="Align Right" onClick={() => onAlign('RIGHT')}>
                <AlignEndHorizontal size={13} />
              </button>
              <button type="button" className="ui3-seg-btn" title="Align Top" onClick={() => onAlign('TOP')}>
                <AlignStartVertical size={13} />
              </button>
              <button
                type="button"
                className="ui3-seg-btn"
                title="Align Center Vertical"
                onClick={() => onAlign('CENTER_V')}
              >
                <AlignCenterVertical size={13} />
              </button>
              <button type="button" className="ui3-seg-btn" title="Align Bottom" onClick={() => onAlign('BOTTOM')}>
                <AlignEndVertical size={13} />
              </button>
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
        </div>
      </aside>
    );
  }

  const primaryFill = node.fills[0];
  const fillHex = primaryFill?.type === 'SOLID' ? colorToHex(primaryFill.color) : '#7668F2';
  const primaryStroke = node.strokes[0];
  const strokeHex =
    primaryStroke?.paint.type === 'SOLID' ? colorToHex(primaryStroke.paint.color) : '#C2C3CE';
  const isContainer =
    node.kind === 'FRAME' ||
    node.kind === 'SECTION' ||
    node.kind === 'COMPONENT' ||
    node.kind === 'INSTANCE' ||
    node.kind === 'SLIDE';

  const dropShadow = node.effects.find((e) => e.type === 'DROP_SHADOW') as
    | Extract<Effect, { type: 'DROP_SHADOW' }>
    | undefined;
  const layerBlur = node.effects.find((e) => e.type === 'LAYER_BLUR') as
    | Extract<Effect, { type: 'LAYER_BLUR' }>
    | undefined;

  return (
    <aside className="inspector" aria-label="Node Properties">
      {renderHeader()}
      <div className="panel-scroll">
        {/* UI3 Section 1: Position */}
        <PanelSection title="Position">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="prop-grid-2">
              <div className="ui3-seg-bar">
                <button
                  type="button"
                  className="ui3-seg-btn"
                  title="Align Left to Parent"
                  onClick={() => onPatchNode(node.id, { x: 0 })}
                >
                  <AlignStartHorizontal size={12} />
                </button>
                <button
                  type="button"
                  className="ui3-seg-btn"
                  title="Align Right"
                  onClick={() => onPatchNode(node.id, { x: Math.round(node.x + 24) })}
                >
                  <AlignEndHorizontal size={12} />
                </button>
                <button
                  type="button"
                  className="ui3-seg-btn"
                  title="Align Top to Parent"
                  onClick={() => onPatchNode(node.id, { y: 0 })}
                >
                  <AlignStartVertical size={12} />
                </button>
              </div>
              <div className="ui3-seg-bar">
                <button
                  type="button"
                  className="ui3-seg-btn"
                  title="Rotate 90°"
                  onClick={() => onPatchNode(node.id, { rotation_deg: (node.rotation_deg + 90) % 360 })}
                >
                  <FlipHorizontal size={12} />
                </button>
                <button
                  type="button"
                  className="ui3-seg-btn"
                  title="Reset Rotation"
                  onClick={() => onPatchNode(node.id, { rotation_deg: 0 })}
                >
                  <FlipVertical size={12} />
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
                label={propertyLabels ? 'Angle' : 'ROT'}
                value={node.rotation_deg}
                onChange={(v) => onPatchNode(node.id, { rotation_deg: v })}
              />
              <div />
            </div>

            {node.parent_id && (
              <div className="prop-grid-2" style={{ marginTop: 2 }}>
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
                  <option value="STRETCH">H: Stretch</option>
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
                  <option value="STRETCH">V: Stretch</option>
                  <option value="SCALE">V: Scale</option>
                </select>
              </div>
            )}
          </div>
        </PanelSection>

        {/* UI3 Section 2: Layout (Auto Layout + Dimensions + Clip Content) */}
        <PanelSection title="Layout">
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
                onChange={(v) => onPatchNode(node.id, { width: v })}
              />
              <NumberField
                label={propertyLabels ? 'Height' : 'H'}
                min={1}
                value={node.height}
                onChange={(v) => onPatchNode(node.id, { height: v })}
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
                    <option value="MIN">Align Start</option>
                    <option value="CENTER">Align Center</option>
                    <option value="MAX">Align End</option>
                    <option value="SPACE_BETWEEN">Space Between</option>
                  </select>
                  <select
                    className="field-select"
                    value={node.auto_layout.primary_sizing}
                    onChange={(e) =>
                      onPatchNode(node.id, {
                        auto_layout: { ...node.auto_layout, primary_sizing: e.target.value as AxisSizing },
                      })
                    }
                  >
                    <option value="FIXED">Fixed</option>
                    <option value="HUG">Hug Contents</option>
                  </select>
                </div>
              </>
            )}

            {node.parent_id && (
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
                  <option value="FILL">W: Fill</option>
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
                  <option value="FILL">H: Fill</option>
                </select>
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

        {/* UI3 Section 3: Appearance */}
        <PanelSection title="Appearance">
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
        </PanelSection>

        {(node.kind === 'TEXT' || node.kind === 'STICKY_NOTE') && node.text_style && (
          <PanelSection title="Typography">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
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
                <NumberField
                  label="WT"
                  min={100}
                  max={900}
                  step={100}
                  value={node.text_style.font_weight}
                  onChange={(wt) =>
                    onPatchNode(node.id, {
                      text_style: { ...node.text_style!, font_weight: wt },
                    })
                  }
                />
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
            </div>
          </PanelSection>
        )}

        <PanelSection
          title="Fill"
          action={
            node.fills.length === 0 ? (
              <IconButton
                title="Add Fill"
                onClick={() =>
                  onPatchNode(node.id, {
                    fills: [{ type: 'SOLID', color: hexToColor('#7668F2'), visible: true }],
                  })
                }
              >
                <Plus size={12} />
              </IconButton>
            ) : (
              <IconButton title="Remove Fill" onClick={() => onPatchNode(node.id, { fills: [] })}>
                <Trash2 size={12} />
              </IconButton>
            )
          }
        >
          {primaryFill?.type === 'SOLID' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <ColorField
                hex={fillHex}
                onChange={(hex) =>
                  onPatchNode(node.id, {
                    fills: [
                      {
                        type: 'SOLID',
                        color: hexToColor(hex, primaryFill.color.a),
                        variable_id: null,
                        visible: true,
                      },
                    ],
                  })
                }
              />
              {colorVars.length > 0 && (
                <select
                  className="field-select"
                  value={primaryFill.variable_id || ''}
                  onChange={(e) =>
                    onPatchNode(node.id, {
                      fills: [
                        {
                          type: 'SOLID',
                          color: primaryFill.color,
                          variable_id: e.target.value || null,
                          visible: true,
                        },
                      ],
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
            </div>
          )}
          {primaryFill?.type === 'IMAGE' && (
            <div className="statusbar-mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              Image Asset: {primaryFill.asset_id}
            </div>
          )}
        </PanelSection>

        <PanelSection
          title="Stroke"
          action={
            node.strokes.length === 0 ? (
              <IconButton
                title="Add Stroke"
                onClick={() =>
                  onPatchNode(node.id, {
                    strokes: [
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
            ) : (
              <IconButton title="Remove Stroke" onClick={() => onPatchNode(node.id, { strokes: [] })}>
                <Trash2 size={12} />
              </IconButton>
            )
          }
        >
          {primaryStroke && (
            <div className="prop-grid-2">
              <ColorField
                hex={strokeHex}
                onChange={(hex) =>
                  onPatchNode(node.id, {
                    strokes: [
                      {
                        ...primaryStroke,
                        paint: { type: 'SOLID', color: hexToColor(hex), visible: true },
                      },
                    ],
                  })
                }
              />
              <NumberField
                label="PX"
                min={0.5}
                step={0.5}
                value={primaryStroke.weight}
                onChange={(w) =>
                  onPatchNode(node.id, {
                    strokes: [{ ...primaryStroke, weight: w }],
                  })
                }
              />
            </div>
          )}
        </PanelSection>

        <PanelSection
          title="Effects"
          action={
            <div style={{ display: 'flex', gap: 2 }}>
              {!dropShadow && (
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
                  <Plus size={12} />
                  <span>Shadow</span>
                </IconButton>
              )}
              {!layerBlur && (
                <IconButton
                  title="Add Layer Blur"
                  onClick={() =>
                    onPatchNode(node.id, {
                      effects: [...node.effects, { type: 'LAYER_BLUR', radius: 6, visible: true }],
                    })
                  }
                >
                  <Plus size={12} />
                  <span>Blur</span>
                </IconButton>
              )}
            </div>
          }
        >
          {node.effects.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>No effects applied.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {dropShadow && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 11, fontWeight: 500 }}>Drop Shadow</span>
                    <IconButton
                      title="Remove Drop Shadow"
                      onClick={() =>
                        onPatchNode(node.id, {
                          effects: node.effects.filter((e) => e.type !== 'DROP_SHADOW'),
                        })
                      }
                    >
                      <Trash2 size={11} />
                    </IconButton>
                  </div>
                  <div className="prop-grid-3">
                    <NumberField
                      label="X"
                      value={dropShadow.offset_x}
                      onChange={(v) =>
                        onPatchNode(node.id, {
                          effects: node.effects.map((e) =>
                            e.type === 'DROP_SHADOW' ? { ...e, offset_x: v } : e,
                          ),
                        })
                      }
                    />
                    <NumberField
                      label="Y"
                      value={dropShadow.offset_y}
                      onChange={(v) =>
                        onPatchNode(node.id, {
                          effects: node.effects.map((e) =>
                            e.type === 'DROP_SHADOW' ? { ...e, offset_y: v } : e,
                          ),
                        })
                      }
                    />
                    <NumberField
                      label="B"
                      min={0}
                      value={dropShadow.blur}
                      onChange={(v) =>
                        onPatchNode(node.id, {
                          effects: node.effects.map((e) =>
                            e.type === 'DROP_SHADOW' ? { ...e, blur: v } : e,
                          ),
                        })
                      }
                    />
                  </div>
                </div>
              )}
              {layerBlur && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ flex: 1 }}>
                    <NumberField
                      label="BLUR"
                      min={0}
                      value={layerBlur.radius}
                      onChange={(v) =>
                        onPatchNode(node.id, {
                          effects: node.effects.map((e) =>
                            e.type === 'LAYER_BLUR' ? { ...e, radius: v } : e,
                          ),
                        })
                      }
                    />
                  </div>
                  <IconButton
                    title="Remove Layer Blur"
                    onClick={() =>
                      onPatchNode(node.id, {
                        effects: node.effects.filter((e) => e.type !== 'LAYER_BLUR'),
                      })
                    }
                  >
                    <Trash2 size={11} />
                  </IconButton>
                </div>
              )}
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

        <PanelSection title="Export">
          <div className="prop-grid-3">
            <IconButton subtle onClick={onExportSvg}>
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
