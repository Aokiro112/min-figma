import React from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { colorToHex, Page, StudioNode } from '../types/studio';
import { IconButton } from './ui/Controls';

interface PresentationPlayerProps {
  page: Page;
  onClose: () => void;
}

export const PresentationPlayer: React.FC<PresentationPlayerProps> = ({ page, onClose }) => {
  const slides = React.useMemo(
    () =>
      page.root_ids
        .map((id) => page.nodes[id])
        .filter((n): n is StudioNode => Boolean(n && (n.kind === 'SLIDE' || n.kind === 'FRAME'))),
    [page],
  );
  const [index, setIndex] = React.useState(0);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'Space') setIndex((i) => Math.min(slides.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slides.length, onClose]);

  const slide = slides[index];

  return (
    <div className="modal-overlay" role="dialog" aria-label="Presentation Player">
      <div className="modal-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontWeight: 600 }}>Presentation Mode</span>
          <span className="statusbar-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {slides.length > 0 ? `${index + 1} / ${slides.length}` : '0 / 0'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <IconButton subtle disabled={index === 0} onClick={() => setIndex((i) => Math.max(0, i - 1))}>
            <ChevronLeft size={14} />
          </IconButton>
          <IconButton
            subtle
            disabled={index >= slides.length - 1}
            onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))}
          >
            <ChevronRight size={14} />
          </IconButton>
          <IconButton primary onClick={onClose}>
            <X size={14} />
            <span>Exit</span>
          </IconButton>
        </div>
      </div>

      <div className="modal-stage" style={{ flexDirection: 'column', gap: 16 }}>
        {slide ? (
          <>
            <div
              style={{
                position: 'relative',
                width: slide.width,
                height: slide.height,
                maxWidth: '90vw',
                maxHeight: '70vh',
                background: slide.fills[0]?.type === 'SOLID' ? colorToHex(slide.fills[0].color) : '#20212B',
                border: '1px solid var(--border-strong)',
                borderRadius: 12,
                overflow: 'hidden',
              }}
            >
              {slide.children.map((cid) => {
                const c = page.nodes[cid];
                if (!c) return null;
                return (
                  <div
                    key={c.id}
                    style={{
                      position: 'absolute',
                      left: c.x,
                      top: c.y,
                      width: c.width,
                      height: c.height,
                      color: c.fills[0]?.type === 'SOLID' ? colorToHex(c.fills[0].color) : '#F4F4F7',
                      fontFamily: c.text_style ? `"${c.text_style.font_family}", sans-serif` : undefined,
                      fontSize: c.text_style?.font_size,
                      fontWeight: c.text_style?.font_weight,
                    }}
                  >
                    {c.text}
                  </div>
                );
              })}
            </div>
            {slide.presenter_notes && (
              <div
                style={{
                  maxWidth: 720,
                  padding: '10px 14px',
                  background: 'var(--surface-1)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--text-secondary)',
                }}
              >
                <strong style={{ color: 'var(--accent)' }}>Presenter Notes:</strong> {slide.presenter_notes}
              </div>
            )}
          </>
        ) : (
          <div style={{ color: 'var(--text-secondary)' }}>No slides on this page yet.</div>
        )}
      </div>
    </div>
  );
};
