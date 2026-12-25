import React from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  Circle,
  Code2,
  Combine,
  Crop,
  Frame,
  Hand,
  Hexagon,
  ImagePlus,
  LayoutGrid,
  Maximize2,
  MessageSquarePlus,
  Minus,
  MousePointer2,
  Pencil,
  PenTool,
  Presentation,
  Ruler,
  Shapes,
  Sparkles,
  Square,
  Star,
  StickyNote,
  Type,
  Workflow,
} from 'lucide-react';
import { StudioMode, ToolKind } from '../types/studio';

interface BottomToolbarProps {
  tool: ToolKind;
  mode: StudioMode;
  selectionCount: number;
  onSetTool: (tool: ToolKind) => void;
  onSetMode: (mode: StudioMode) => void;
  onInsertImage: () => void;
  onOpenQuickActions: () => void;
  onGroup: () => void;
  onBoolean: (op: 'UNION' | 'SUBTRACT' | 'INTERSECT' | 'EXCLUDE') => void;
}

type GroupMenu = 'move' | 'region' | 'shape' | 'draw' | 'comment' | null;

export const BottomToolbar: React.FC<BottomToolbarProps> = ({
  tool,
  mode,
  selectionCount,
  onSetTool,
  onSetMode,
  onInsertImage,
  onOpenQuickActions,
  onGroup,
  onBoolean,
}) => {
  const [openMenu, setOpenMenu] = React.useState<GroupMenu>(null);

  React.useEffect(() => {
    if (!openMenu) return;
    const close = () => setOpenMenu(null);
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [openMenu]);

  const moveIcon =
    tool === 'hand' ? (
      <Hand size={16} strokeWidth={1.75} />
    ) : tool === 'scale' ? (
      <Maximize2 size={16} strokeWidth={1.75} />
    ) : (
      <MousePointer2 size={16} strokeWidth={1.75} />
    );
  const regionIcon =
    tool === 'section' ? (
      <LayoutGrid size={16} strokeWidth={1.75} />
    ) : tool === 'slice' ? (
      <Crop size={16} strokeWidth={1.75} />
    ) : (
      <Frame size={16} strokeWidth={1.75} />
    );
  const shapeIcon =
    tool === 'ellipse' ? (
      <Circle size={16} strokeWidth={1.75} />
    ) : tool === 'line' ? (
      <Minus size={16} strokeWidth={1.75} />
    ) : tool === 'arrow' ? (
      <ArrowUpRight size={16} strokeWidth={1.75} />
    ) : tool === 'polygon' ? (
      <Hexagon size={16} strokeWidth={1.75} />
    ) : tool === 'star' ? (
      <Star size={16} strokeWidth={1.75} />
    ) : (
      <Square size={16} strokeWidth={1.75} />
    );
  const drawIcon =
    tool === 'pencil' ? (
      <Pencil size={16} strokeWidth={1.75} />
    ) : (
      <PenTool size={16} strokeWidth={1.75} />
    );
  const commentIcon =
    tool === 'sticky' ? (
      <StickyNote size={16} strokeWidth={1.75} />
    ) : tool === 'connector' ? (
      <Workflow size={16} strokeWidth={1.75} />
    ) : tool === 'slide' ? (
      <Presentation size={16} strokeWidth={1.75} />
    ) : (
      <MessageSquarePlus size={16} strokeWidth={1.75} />
    );

  const isMoveActive = tool === 'select' || tool === 'hand' || tool === 'scale';
  const isRegionActive = tool === 'frame' || tool === 'section' || tool === 'slice';
  const isShapeActive =
    tool === 'rectangle' ||
    tool === 'ellipse' ||
    tool === 'line' ||
    tool === 'arrow' ||
    tool === 'polygon' ||
    tool === 'star';
  const isDrawActive = tool === 'pen' || tool === 'pencil';
  const isCommentActive =
    tool === 'comment' || tool === 'sticky' || tool === 'connector' || tool === 'slide';

  return (
    <div className="bottom-toolbar-wrap">
      <div className="bottom-toolbar" role="toolbar" aria-label="Creation Tools">
        {mode === 'dev' ? (
          <>
            <button
              type="button"
              className={`tool-btn${tool === 'select' ? ' active' : ''}`}
              title="Move / Inspect (V)"
              aria-label="Select (V)"
              onClick={() => onSetTool('select')}
            >
              <MousePointer2 size={16} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className={`tool-btn${tool === 'hand' ? ' active' : ''}`}
              title="Measure / Hand (H)"
              aria-label="Hand (H)"
              onClick={() => onSetTool('hand')}
            >
              <Ruler size={16} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className={`tool-btn${tool === 'comment' ? ' active' : ''}`}
              title="Add Comment (C)"
              aria-label="Add Comment (C)"
              onClick={() => onSetTool('comment')}
            >
              <MessageSquarePlus size={16} strokeWidth={1.75} />
            </button>
          </>
        ) : (
          <>
            {/* Move Tools Group */}
            <div className="tool-group-split">
              <button
                type="button"
                className={`tool-btn${isMoveActive ? ' active' : ''}`}
                title={
                  tool === 'hand'
                    ? 'Hand / Pan (H)'
                    : tool === 'scale'
                      ? 'Scale (K)'
                      : 'Move / Select (V)'
                }
                aria-label={
                  tool === 'hand' ? 'Hand (H)' : tool === 'scale' ? 'Scale (K)' : 'Select (V)'
                }
                onClick={() =>
                  onSetTool(tool === 'hand' ? 'hand' : tool === 'scale' ? 'scale' : 'select')
                }
              >
                {moveIcon}
              </button>
              <button
                type="button"
                className="tool-chevron-btn"
                aria-label="Move tools menu"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenMenu(openMenu === 'move' ? null : 'move');
                }}
              >
                <ChevronDown size={10} />
              </button>
              {openMenu === 'move' && (
                <div
                  className="popover-menu"
                  style={{ position: 'absolute', bottom: 52, left: 0 }}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('select');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <MousePointer2 size={13} /> Move
                    </span>
                    <span className="menu-shortcut">V</span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('hand');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Hand size={13} /> Hand tool
                    </span>
                    <span className="menu-shortcut">H</span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('scale');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Maximize2 size={13} /> Scale
                    </span>
                    <span className="menu-shortcut">K</span>
                  </button>
                </div>
              )}
            </div>

            {/* Region Tools Group */}
            <div className="tool-group-split">
              <button
                type="button"
                className={`tool-btn${isRegionActive ? ' active' : ''}`}
                title={
                  tool === 'section'
                    ? 'Section (Shift+S)'
                    : tool === 'slice'
                      ? 'Slice'
                      : 'Frame (F)'
                }
                aria-label={
                  tool === 'section'
                    ? 'Section (Shift+S)'
                    : tool === 'slice'
                      ? 'Slice'
                      : 'Frame (F)'
                }
                onClick={() =>
                  onSetTool(tool === 'section' ? 'section' : tool === 'slice' ? 'slice' : 'frame')
                }
              >
                {regionIcon}
              </button>
              <button
                type="button"
                className="tool-chevron-btn"
                aria-label="Region tools menu"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenMenu(openMenu === 'region' ? null : 'region');
                }}
              >
                <ChevronDown size={10} />
              </button>
              {openMenu === 'region' && (
                <div
                  className="popover-menu"
                  style={{ position: 'absolute', bottom: 52, left: 0 }}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('frame');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Frame size={13} /> Frame
                    </span>
                    <span className="menu-shortcut">F</span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('section');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <LayoutGrid size={13} /> Section
                    </span>
                    <span className="menu-shortcut">Shift+S</span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('slice');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Crop size={13} /> Slice
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Shape Tools Group */}
            <div className="tool-group-split">
              <button
                type="button"
                className={`tool-btn${isShapeActive ? ' active' : ''}`}
                title="Shape Tools (R / O / L)"
                aria-label="Rectangle (R)"
                onClick={() => onSetTool(isShapeActive ? tool : 'rectangle')}
              >
                {shapeIcon}
              </button>
              <button
                type="button"
                className="tool-chevron-btn"
                aria-label="Shape tools menu"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenMenu(openMenu === 'shape' ? null : 'shape');
                }}
              >
                <ChevronDown size={10} />
              </button>
              {openMenu === 'shape' && (
                <div
                  className="popover-menu"
                  style={{ position: 'absolute', bottom: 52, left: 0 }}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('rectangle');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Square size={13} /> Rectangle
                    </span>
                    <span className="menu-shortcut">R</span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('line');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Minus size={13} /> Line
                    </span>
                    <span className="menu-shortcut">L</span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('arrow');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <ArrowUpRight size={13} /> Arrow
                    </span>
                    <span className="menu-shortcut">Shift+L</span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('ellipse');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Circle size={13} /> Ellipse
                    </span>
                    <span className="menu-shortcut">O</span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('polygon');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Hexagon size={13} /> Polygon
                    </span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('star');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Star size={13} /> Star
                    </span>
                  </button>
                  <div className="menu-sep" />
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      setOpenMenu(null);
                      onInsertImage();
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <ImagePlus size={13} /> Place image...
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Creation Tools Group (Pen / Pencil) */}
            <div className="tool-group-split">
              <button
                type="button"
                className={`tool-btn${isDrawActive ? ' active' : ''}`}
                title={tool === 'pencil' ? 'Pencil (Shift+P)' : 'Pen (P)'}
                aria-label={tool === 'pencil' ? 'Pencil (Shift+P)' : 'Pen (P)'}
                onClick={() => onSetTool(tool === 'pencil' ? 'pencil' : 'pen')}
              >
                {drawIcon}
              </button>
              <button
                type="button"
                className="tool-chevron-btn"
                aria-label="Creation tools menu"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenMenu(openMenu === 'draw' ? null : 'draw');
                }}
              >
                <ChevronDown size={10} />
              </button>
              {openMenu === 'draw' && (
                <div
                  className="popover-menu"
                  style={{ position: 'absolute', bottom: 52, left: 0 }}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('pen');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <PenTool size={13} /> Pen
                    </span>
                    <span className="menu-shortcut">P</span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('pencil');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Pencil size={13} /> Pencil
                    </span>
                    <span className="menu-shortcut">Shift+P</span>
                  </button>
                </div>
              )}
            </div>

            {/* Text Tool */}
            <button
              type="button"
              className={`tool-btn${tool === 'text' ? ' active' : ''}`}
              title="Text (T)"
              aria-label="Text (T)"
              onClick={() => onSetTool('text')}
            >
              <Type size={16} strokeWidth={1.75} />
            </button>

            {/* Comment / Board Tools Group */}
            <div className="tool-group-split">
              <button
                type="button"
                className={`tool-btn${isCommentActive ? ' active' : ''}`}
                title="Comment / Sticky Note / Connector / Slide"
                aria-label="Add Comment (C)"
                onClick={() => onSetTool(isCommentActive ? tool : 'comment')}
              >
                {commentIcon}
              </button>
              <button
                type="button"
                className="tool-chevron-btn"
                aria-label="Comment and board tools menu"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenMenu(openMenu === 'comment' ? null : 'comment');
                }}
              >
                <ChevronDown size={10} />
              </button>
              {openMenu === 'comment' && (
                <div
                  className="popover-menu"
                  style={{ position: 'absolute', bottom: 52, left: 0 }}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('comment');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <MessageSquarePlus size={13} /> Add comment
                    </span>
                    <span className="menu-shortcut">C</span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('sticky');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <StickyNote size={13} /> Sticky note
                    </span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('connector');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Workflow size={13} /> Connector
                    </span>
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      onSetTool('slide');
                      setOpenMenu(null);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Presentation size={13} /> Slide (16:9)
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Actions / Quick Command */}
            <button
              type="button"
              className="tool-btn"
              title="Actions (Ctrl+K)"
              aria-label="Actions (Ctrl+K)"
              onClick={onOpenQuickActions}
            >
              <Sparkles size={16} strokeWidth={1.75} />
            </button>

            {selectionCount >= 2 && (
              <>
                <div className="tool-divider" />
                <button
                  type="button"
                  className="tool-btn"
                  title="Group Selection (Ctrl+G)"
                  onClick={onGroup}
                >
                  <Combine size={15} strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  className="tool-btn"
                  title="Boolean Union"
                  onClick={() => onBoolean('UNION')}
                >
                  <span style={{ fontSize: 11 }}>Union</span>
                </button>
                <button
                  type="button"
                  className="tool-btn"
                  title="Boolean Subtract"
                  onClick={() => onBoolean('SUBTRACT')}
                >
                  <span style={{ fontSize: 11 }}>Sub</span>
                </button>
              </>
            )}
          </>
        )}

        <div className="toolbar-mode-divider" />

        {/* UI3 Mode Switcher Segment inside Toolbar Pill */}
        <div className="toolbar-mode-well" role="tablist" aria-label="Workspace Mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'draw'}
            className={`toolbar-mode-btn${mode === 'draw' ? ' active' : ''}`}
            title="Draw Mode (Illustration)"
            aria-label="Draw Mode"
            onClick={() => onSetMode('draw')}
          >
            <Pencil size={14} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'design'}
            className={`toolbar-mode-btn${mode === 'design' ? ' active' : ''}`}
            title="Design Mode"
            aria-label="Design Mode"
            onClick={() => onSetMode('design')}
          >
            <Shapes size={14} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'whiteboard'}
            className={`toolbar-mode-btn${mode === 'whiteboard' ? ' active' : ''}`}
            title="Whiteboard Mode (Sticky Notes & Connectors)"
            aria-label="Whiteboard Mode"
            onClick={() => onSetMode('whiteboard')}
          >
            <StickyNote size={14} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'slides'}
            className={`toolbar-mode-btn${mode === 'slides' ? ' active' : ''}`}
            title="Slides Mode"
            aria-label="Slides Mode"
            onClick={() => onSetMode('slides')}
          >
            <Presentation size={14} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'dev'}
            className={`toolbar-mode-btn dev-btn${mode === 'dev' ? ' active' : ''}`}
            title="Dev Mode (Shift+D)"
            aria-label="Dev Mode"
            onClick={() => onSetMode(mode === 'dev' ? 'design' : 'dev')}
          >
            <Code2 size={14} strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </div>
  );
};
