import React from 'react';
import { ArrowLeft, RotateCcw, X } from 'lucide-react';
import { colorToHex, Page, StudioDocument, StudioNode } from '../types/studio';
import { IconButton } from './ui/Controls';

interface PrototypePlayerProps {
  document: StudioDocument;
  page: Page;
  onClose: () => void;
}

export const PrototypePlayer: React.FC<PrototypePlayerProps> = ({ document, page, onClose }) => {
  const frames = React.useMemo(
    () =>
      Object.values(page.nodes).filter(
        (n) =>
          (n.kind === 'FRAME' || n.kind === 'COMPONENT') &&
          (!n.parent_id || page.nodes[n.parent_id]?.kind === 'SECTION'),
      ),
    [page],
  );

  const startId =
    (page.prototype_settings?.starting_frame_id &&
      page.nodes[page.prototype_settings.starting_frame_id]?.id) ||
    frames[0]?.id;

  const [history, setHistory] = React.useState<string[]>(() => (startId ? [startId] : []));
  const [overlayId, setOverlayId] = React.useState<string | null>(null);
  const [activeTransition, setActiveTransition] = React.useState<string>('INSTANT');
  const [animating, setAnimating] = React.useState(false);

  const activeFrameId = history[history.length - 1];
  const activeFrame = activeFrameId ? page.nodes[activeFrameId] : null;
  const overlayFrame = overlayId ? page.nodes[overlayId] : null;

  const resolveColor = (node: StudioNode): string => {
    const f = node.fills[0];
    if (!f || f.type !== 'SOLID') return 'transparent';
    if (f.variable_id) {
      for (const col of document.collections) {
        const found = col.variables.find((v) => v.id === f.variable_id);
        const val = found?.values_by_mode[col.active_mode_id];
        if (val?.type === 'COLOR') return colorToHex(val.value);
      }
    }
    return colorToHex(f.color);
  };

  const runAction = (inter: StudioNode['interactions'][number]) => {
    setActiveTransition(inter.transition);
    if (inter.transition !== 'INSTANT') {
      setAnimating(true);
      setTimeout(() => setAnimating(false), Math.max(80, inter.duration_ms));
    }
    if (inter.action.type === 'NAVIGATE') {
      setOverlayId(null);
      const targetId = inter.action.target_frame_id;
      setHistory((h) => [...h, targetId]);
    } else if (inter.action.type === 'BACK') {
      setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h));
    } else if (inter.action.type === 'OPEN_OVERLAY') {
      setOverlayId(inter.action.target_frame_id);
    } else if (inter.action.type === 'CLOSE_OVERLAY') {
      setOverlayId(null);
    }
  };

  const renderNodeDom = (node: StudioNode, isRoot: boolean): React.ReactNode => {
    if (!node.visible) return null;
    const bg = resolveColor(node);
    const clickInter = node.interactions.find((i) => i.trigger === 'ON_CLICK');
    const hoverInter = node.interactions.find((i) => i.trigger === 'ON_HOVER');
    return (
      <div
        key={node.id}
        onClick={(e) => {
          if (clickInter) {
            e.stopPropagation();
            runAction(clickInter);
          }
        }}
        onMouseEnter={() => {
          if (hoverInter) runAction(hoverInter);
        }}
        style={{
          position: isRoot ? 'relative' : 'absolute',
          left: isRoot ? 0 : node.x,
          top: isRoot ? 0 : node.y,
          width: node.width,
          height: node.height,
          background: node.kind === 'TEXT' || node.kind === 'VECTOR' ? 'transparent' : bg,
          color: node.kind === 'TEXT' ? bg : 'inherit',
          borderRadius: node.kind === 'ELLIPSE' ? '50%' : `${node.corner_radii.top_left}px`,
          opacity: node.opacity,
          overflow: node.clip_content ? 'hidden' : 'visible',
          cursor: clickInter ? 'pointer' : 'default',
          outline: clickInter ? '1px dashed rgba(139, 128, 255, 0.55)' : undefined,
          fontFamily: node.text_style ? `"${node.text_style.font_family}", sans-serif` : undefined,
          fontSize: node.text_style?.font_size,
          fontWeight: node.text_style?.font_weight,
          lineHeight: node.text_style ? `${node.text_style.line_height}px` : undefined,
          textAlign: node.text_style?.text_align.toLowerCase() as React.CSSProperties['textAlign'],
          transform: node.rotation_deg ? `rotate(${node.rotation_deg}deg)` : undefined,
          transition: 'all 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {node.kind === 'TEXT' && node.text}
        {node.kind === 'VECTOR' && node.vector_network && (
          <svg
            width={node.width}
            height={node.height}
            viewBox={`0 0 ${node.width} ${node.height}`}
            style={{ display: 'block', overflow: 'visible' }}
          >
            <path
              d={vectorNetworkToSvgPath(node.vector_network)}
              fill={bg}
              stroke={
                node.strokes[0]?.paint.type === 'SOLID'
                  ? colorToHex(node.strokes[0].paint.color)
                  : 'none'
              }
              strokeWidth={node.strokes[0]?.weight ?? 0}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
        {node.children.map((cid) => {
          const child = page.nodes[cid];
          return child ? renderNodeDom(child, false) : null;
        })}
      </div>
    );
  };

  const device = page.prototype_settings?.device || 'NONE';
  const stageBg = page.prototype_settings?.background
    ? colorToHex(page.prototype_settings.background)
    : undefined;

  return (
    <div className="modal-overlay" role="dialog" aria-label="Prototype Player">
      <div className="modal-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontWeight: 600 }}>Prototype Player</span>
          <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>
            {activeFrame ? activeFrame.name : 'No top-level frames'}
            {device !== 'NONE' ? ` · ${device.replace('_', ' ')}` : ''}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <IconButton subtle disabled={history.length <= 1} onClick={() => setHistory((h) => h.slice(0, -1))}>
            <ArrowLeft size={14} />
            <span>Back</span>
          </IconButton>
          <IconButton subtle onClick={() => startId && setHistory([startId])}>
            <RotateCcw size={14} />
            <span>Restart</span>
          </IconButton>
          <IconButton primary onClick={onClose}>
            <X size={14} />
            <span>Close</span>
          </IconButton>
        </div>
      </div>

      <div className="modal-stage" style={{ background: stageBg }}>
        {activeFrame ? (
          <div
            style={{
              position: 'relative',
              boxShadow: '0 24px 70px rgba(0,0,0,0.65)',
              padding: device !== 'NONE' && device !== 'DESKTOP' ? 12 : 0,
              borderRadius: device !== 'NONE' && device !== 'DESKTOP' ? 36 : 0,
              background: device !== 'NONE' && device !== 'DESKTOP' ? '#111218' : 'transparent',
              border: device !== 'NONE' && device !== 'DESKTOP' ? '3px solid #41424F' : 'none',
              transform: animating && activeTransition === 'SLIDE_LEFT' ? 'translateX(8px)' : 'translateX(0)',
              opacity: animating && activeTransition === 'DISSOLVE' ? 0.85 : 1,
              transition: 'transform 220ms ease, opacity 220ms ease',
            }}
          >
            {renderNodeDom(activeFrame, true)}
            {overlayFrame && (
              <div
                onClick={() => setOverlayId(null)}
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(23, 25, 35, 0.55)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {renderNodeDom(overlayFrame, true)}
              </div>
            )}
          </div>
        ) : (
          <div style={{ color: 'var(--text-secondary)' }}>
            Add a Frame on the active page to preview an interactive prototype.
          </div>
        )}
      </div>
    </div>
  );
};

function vectorNetworkToSvgPath(net: NonNullable<StudioNode['vector_network']>): string {
  if (net.segments.length === 0) return '';
  const parts: string[] = [];
  net.segments.forEach((seg, idx) => {
    const v0 = net.vertices[seg.start];
    const v1 = net.vertices[seg.end];
    if (!v0 || !v1) return;
    if (idx === 0) parts.push(`M ${v0.x} ${v0.y}`);
    const isLine =
      seg.tangent_start[0] === 0 &&
      seg.tangent_start[1] === 0 &&
      seg.tangent_end[0] === 0 &&
      seg.tangent_end[1] === 0;
    if (isLine) {
      parts.push(`L ${v1.x} ${v1.y}`);
    } else {
      parts.push(
        `C ${v0.x + seg.tangent_start[0]} ${v0.y + seg.tangent_start[1]}, ${v1.x + seg.tangent_end[0]} ${v1.y + seg.tangent_end[1]}, ${v1.x} ${v1.y}`,
      );
    }
  });
  if (net.regions.length > 0) parts.push('Z');
  return parts.join(' ');
}
