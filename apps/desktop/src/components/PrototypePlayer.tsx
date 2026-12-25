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
    () => page.root_ids.map((id) => page.nodes[id]).filter((n): n is StudioNode => Boolean(n && (n.kind === 'FRAME' || n.kind === 'COMPONENT'))),
    [page],
  );

  const [history, setHistory] = React.useState<string[]>(() => (frames[0] ? [frames[0].id] : []));
  const [overlayId, setOverlayId] = React.useState<string | null>(null);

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

  const triggerNode = (node: StudioNode) => {
    const clickInter = node.interactions.find((i) => i.trigger === 'ON_CLICK');
    if (!clickInter) return;
    if (clickInter.action.type === 'NAVIGATE') {
      setOverlayId(null);
      setHistory((h) => [...h, clickInter.action.type === 'NAVIGATE' ? clickInter.action.target_frame_id : '']);
    } else if (clickInter.action.type === 'BACK') {
      setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h));
    } else if (clickInter.action.type === 'OPEN_OVERLAY') {
      setOverlayId(clickInter.action.target_frame_id);
    } else if (clickInter.action.type === 'CLOSE_OVERLAY') {
      setOverlayId(null);
    }
  };

  const renderNodeDom = (node: StudioNode, isRoot: boolean): React.ReactNode => {
    if (!node.visible) return null;
    const bg = resolveColor(node);
    const hasClick = node.interactions.some((i) => i.trigger === 'ON_CLICK');
    return (
      <div
        key={node.id}
        onClick={(e) => {
          if (hasClick) {
            e.stopPropagation();
            triggerNode(node);
          }
        }}
        style={{
          position: isRoot ? 'relative' : 'absolute',
          left: isRoot ? 0 : node.x,
          top: isRoot ? 0 : node.y,
          width: node.width,
          height: node.height,
          background: node.kind === 'TEXT' ? 'transparent' : bg,
          color: node.kind === 'TEXT' ? bg : 'inherit',
          borderRadius: `${node.corner_radii.top_left}px`,
          opacity: node.opacity,
          overflow: node.clip_content ? 'hidden' : 'visible',
          cursor: hasClick ? 'pointer' : 'default',
          outline: hasClick ? '1px dashed rgba(217, 155, 82, 0.35)' : undefined,
          fontFamily: node.text_style ? `"${node.text_style.font_family}", sans-serif` : undefined,
          fontSize: node.text_style?.font_size,
          fontWeight: node.text_style?.font_weight,
          lineHeight: node.text_style ? `${node.text_style.line_height}px` : undefined,
          textAlign: node.text_style?.text_align.toLowerCase() as React.CSSProperties['textAlign'],
          transition: 'transform 160ms ease, opacity 160ms ease',
        }}
      >
        {node.kind === 'TEXT' && node.text}
        {node.children.map((cid) => {
          const child = page.nodes[cid];
          return child ? renderNodeDom(child, false) : null;
        })}
      </div>
    );
  };

  return (
    <div className="modal-overlay" role="dialog" aria-label="Prototype Player">
      <div className="modal-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontWeight: 600 }}>Prototype Player</span>
          <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>
            {activeFrame ? activeFrame.name : 'No top-level frames'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <IconButton disabled={history.length <= 1} onClick={() => setHistory((h) => h.slice(0, -1))}>
            <ArrowLeft size={14} />
            <span>Back</span>
          </IconButton>
          <IconButton onClick={() => frames[0] && setHistory([frames[0].id])}>
            <RotateCcw size={14} />
            <span>Restart</span>
          </IconButton>
          <IconButton primary onClick={onClose}>
            <X size={14} />
            <span>Close</span>
          </IconButton>
        </div>
      </div>

      <div className="modal-stage">
        {activeFrame ? (
          <div style={{ position: 'relative', boxShadow: '0 24px 70px rgba(0,0,0,0.65)' }}>
            {renderNodeDom(activeFrame, true)}
            {overlayFrame && (
              <div
                onClick={() => setOverlayId(null)}
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(8,7,5,0.55)',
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
