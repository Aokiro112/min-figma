import React from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  Check,
  Component,
  Copy,
  Download,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  AutoLayoutMode,
  AxisSizing,
  colorToHex,
  ConstraintAxis,
  DevInspection,
  hexToColor,
  LayoutAlign,
  Page,
  StudioDocument,
  StudioMode,
  StudioNode,
} from '../types/studio';
import { ColorField, IconButton, NumberField, PanelSection } from './ui/Controls';

interface RightInspectorProps {
  mode: StudioMode;
  document: StudioDocument;
  page: Page;
  selectedNodes: StudioNode[];
  inspection: DevInspection | null;
  tokensJson: string;
  onPatchNode: (nodeId: string, patch: Record<string, unknown>) => void;
  onAlign: (align: string) => void;
  onDistribute: (axis: 'HORIZONTAL' | 'VERTICAL') => void;
  onMakeComponent: (nodeId: string) => void;
  onExportSvg: () => void;
  onExportTokens: () => void;
}

export const RightInspector: React.FC<RightInspectorProps> = ({
  mode,
  document,
  page,
  selectedNodes,
  inspection,
  tokensJson,
  onPatchNode,
  onAlign,
  onDistribute,
  onMakeComponent,
  onExportSvg,
  onExportTokens,
}) => {
  const [copied, setCopied] = React.useState(false);
  const node = selectedNodes.length === 1 ? selectedNodes[0] : null;
  const frames = React.useMemo(
    () => Object.values(page.nodes).filter((n) => n.kind === 'FRAME' || n.kind === 'SLIDE' || n.kind === 'COMPONENT'),
    [page],
  );
  const colorVars = React.useMemo(
    () => document.collections.flatMap((c) => c.variables),
    [document],
  );

  if (mode === 'dev') {
    return (
      <aside className="inspector" aria-label="Developer Mode Inspector">
        <PanelSection
          title="Dev Mode Handoff"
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
              Select any layer or frame to inspect generated CSS properties, spacing, and token bindings.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600 }}>{inspection.name}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>
                  {Math.round(inspection.width)} × {Math.round(inspection.height)}
                </span>
              </div>

              <div className="code-block">{inspection.css}</div>

              <div style={{ display: 'flex', gap: 6 }}>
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
                <IconButton onClick={onExportSvg}>
                  <Download size={12} />
                  <span>Export SVG</span>
                </IconButton>
              </div>

              {node && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Implementation Notes
                  </div>
                  <textarea
                    rows={3}
                    value={node.dev.notes}
                    placeholder="Add handoff guidance or ticket links..."
                    onChange={(e) =>
                      onPatchNode(node.id, {
                        dev: { ...node.dev, notes: e.target.value },
                      })
                    }
                    style={{
                      width: '100%',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-xs)',
                      color: 'var(--text-primary)',
                      padding: 8,
                      fontFamily: 'var(--font-sans)',
                      fontSize: 11,
                      resize: 'vertical',
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </PanelSection>

        <PanelSection
          title="Design Tokens (W3C JSON)"
          action={
            <IconButton onClick={onExportTokens}>
              <Download size={12} />
            </IconButton>
          }
        >
          <div className="code-block" style={{ maxHeight: 260, overflow: 'auto' }}>
            {tokensJson}
          </div>
        </PanelSection>
      </aside>
    );
  }

  if (selectedNodes.length === 0) {
    return (
      <aside className="inspector" aria-label="Properties Inspector">
        <PanelSection title="Page">
          <div style={{ color: 'var(--text-secondary)', fontSize: 11, marginBottom: 8 }}>{page.name}</div>
          <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
            Select an object on the canvas or choose a drawing tool from the top bar.
          </div>
        </PanelSection>
      </aside>
    );
  }

  if (!node) {
    return (
      <aside className="inspector" aria-label="Multi-Selection Alignment">
        <PanelSection title={`${selectedNodes.length} Layers Selected`}>
          <div style={{ display: 'flex', gap: 2, flexWrap: 'wrap', marginBottom: 8 }}>
            <IconButton title="Align Left" onClick={() => onAlign('LEFT')}>
              <AlignStartHorizontal size={14} />
            </IconButton>
            <IconButton title="Align Center H" onClick={() => onAlign('CENTER_H')}>
              <AlignCenterHorizontal size={14} />
            </IconButton>
            <IconButton title="Align Right" onClick={() => onAlign('RIGHT')}>
              <AlignEndHorizontal size={14} />
            </IconButton>
            <IconButton title="Align Top" onClick={() => onAlign('TOP')}>
              <AlignStartVertical size={14} />
            </IconButton>
            <IconButton title="Align Center V" onClick={() => onAlign('CENTER_V')}>
              <AlignCenterVertical size={14} />
            </IconButton>
            <IconButton title="Align Bottom" onClick={() => onAlign('BOTTOM')}>
              <AlignEndVertical size={14} />
            </IconButton>
          </div>
          {selectedNodes.length >= 3 && (
            <div className="prop-grid-2">
              <IconButton onClick={() => onDistribute('HORIZONTAL')}>Distribute H</IconButton>
              <IconButton onClick={() => onDistribute('VERTICAL')}>Distribute V</IconButton>
            </div>
          )}
        </PanelSection>
      </aside>
    );
  }

  const primaryFill = node.fills[0];
  const fillHex =
    primaryFill?.type === 'SOLID' ? colorToHex(primaryFill.color) : '#D99B52';
  const primaryStroke = node.strokes[0];
  const strokeHex =
    primaryStroke?.paint.type === 'SOLID' ? colorToHex(primaryStroke.paint.color) : '#F3EDE6';
  const isContainer =
    node.kind === 'FRAME' || node.kind === 'COMPONENT' || node.kind === 'INSTANCE' || node.kind === 'SLIDE';

  return (
    <aside className="inspector" aria-label="Node Properties">
      <PanelSection
        title={node.kind}
        action={
          node.kind !== 'COMPONENT' && (
            <IconButton title="Convert to Reusable Component" onClick={() => onMakeComponent(node.id)}>
              <Component size={12} />
              <span>Component</span>
            </IconButton>
          )
        }
      >
        <div className="prop-grid-2" style={{ marginBottom: 6 }}>
          <NumberField label="X" value={node.x} onChange={(v) => onPatchNode(node.id, { x: v })} />
          <NumberField label="Y" value={node.y} onChange={(v) => onPatchNode(node.id, { y: v })} />
          <NumberField label="W" min={1} value={node.width} onChange={(v) => onPatchNode(node.id, { width: v })} />
          <NumberField label="H" min={1} value={node.height} onChange={(v) => onPatchNode(node.id, { height: v })} />
          <NumberField
            label="ROT"
            value={node.rotation_deg}
            onChange={(v) => onPatchNode(node.id, { rotation_deg: v })}
          />
          <NumberField
            label="R"
            min={0}
            value={node.corner_radii.top_left}
            onChange={(v) =>
              onPatchNode(node.id, {
                corner_radii: { top_left: v, top_right: v, bottom_right: v, bottom_left: v },
              })
            }
          />
        </div>
        <div className="prop-grid-2">
          <NumberField
            label="OP%"
            min={0}
            max={100}
            value={Math.round(node.opacity * 100)}
            onChange={(v) => onPatchNode(node.id, { opacity: v / 100 })}
          />
          {isContainer && (
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11,
                color: 'var(--text-secondary)',
                paddingLeft: 4,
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

      {isContainer && (
        <PanelSection
          title="Auto Layout"
          action={
            <select
              className="field-select"
              style={{ width: 108, height: 22 }}
              value={node.auto_layout.mode}
              onChange={(e) =>
                onPatchNode(node.id, {
                  auto_layout: { ...node.auto_layout, mode: e.target.value as AutoLayoutMode },
                })
              }
            >
              <option value="NONE">Off</option>
              <option value="HORIZONTAL">Horizontal</option>
              <option value="VERTICAL">Vertical</option>
              <option value="GRID">Grid</option>
            </select>
          }
        >
          {node.auto_layout.mode !== 'NONE' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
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
            </div>
          )}
        </PanelSection>
      )}

      {node.parent_id && (
        <PanelSection title="Constraints & Child Sizing">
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
              <option value="FILL">W: Fill Container</option>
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
              <option value="FILL">H: Fill Container</option>
            </select>
          </div>
        </PanelSection>
      )}

      <PanelSection
        title="Fill"
        action={
          node.fills.length === 0 ? (
            <IconButton
              onClick={() =>
                onPatchNode(node.id, {
                  fills: [{ type: 'SOLID', color: hexToColor('#D99B52'), visible: true }],
                })
              }
            >
              <Plus size={12} />
            </IconButton>
          ) : (
            <IconButton onClick={() => onPatchNode(node.id, { fills: [] })}>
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
                  fills: [{ type: 'SOLID', color: hexToColor(hex, primaryFill.color.a), variable_id: null, visible: true }],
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
                <option value="">No bound token</option>
                {colorVars.map((v) => (
                  <option key={v.id} value={v.id}>
                    Token: {v.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </PanelSection>

      <PanelSection
        title="Stroke"
        action={
          node.strokes.length === 0 ? (
            <IconButton
              onClick={() =>
                onPatchNode(node.id, {
                  strokes: [
                    {
                      paint: { type: 'SOLID', color: hexToColor('#F3EDE6'), visible: true },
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
            <IconButton onClick={() => onPatchNode(node.id, { strokes: [] })}>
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
              <option value="Instrument Serif">Instrument Serif (Editorial)</option>
              <option value="JetBrains Mono">JetBrains Mono (Technical)</option>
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
            </div>
          </div>
        </PanelSection>
      )}

      <PanelSection
        title="Prototyping"
        action={
          frames.length > 0 && (
            <IconButton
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
          )
        }
      >
        {node.interactions.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
            Add an interaction to link this layer in Prototype Play mode.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {node.interactions.map((inter, idx) => (
              <div
                key={inter.id}
                style={{
                  padding: 8,
                  background: 'var(--bg-elevated)',
                  borderRadius: 'var(--radius-xs)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 10, fontWeight: 600 }}>On Click</span>
                  <IconButton
                    onClick={() =>
                      onPatchNode(node.id, {
                        interactions: node.interactions.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    <Trash2 size={11} />
                  </IconButton>
                </div>
                {inter.action.type === 'NAVIGATE' && (
                  <select
                    className="field-select"
                    value={inter.action.target_frame_id}
                    onChange={(e) => {
                      const next = [...node.interactions];
                      next[idx] = {
                        ...inter,
                        action: { type: 'NAVIGATE', target_frame_id: e.target.value },
                      };
                      onPatchNode(node.id, { interactions: next });
                    }}
                  >
                    {frames.map((f) => (
                      <option key={f.id} value={f.id}>
                        Navigate -&gt; {f.name}
                      </option>
                    ))}
                  </select>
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
            value={node.presenter_notes || ''}
            placeholder="Write speaking notes for Presentation Mode..."
            onChange={(e) => onPatchNode(node.id, { presenter_notes: e.target.value })}
            style={{
              width: '100%',
              background: 'var(--bg-input)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-xs)',
              color: 'var(--text-primary)',
              padding: 8,
              fontSize: 11,
            }}
          />
        </PanelSection>
      )}
    </aside>
  );
};
