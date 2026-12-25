import React from 'react';
import {
  ArrowUpRight,
  Circle,
  Code2,
  Combine,
  Download,
  Frame,
  Hand,
  Hexagon,
  Minus,
  Moon,
  MousePointer2,
  PenTool,
  Play,
  Presentation,
  Redo2,
  Save,
  Sparkles,
  Square,
  Star,
  StickyNote,
  Sun,
  Type,
  Undo2,
  Workflow,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { IconButton } from './ui/Controls';
import { StudioMode, ToolKind } from '../types/studio';

interface TopBarProps {
  docName: string;
  dirty: boolean;
  mode: StudioMode;
  tool: ToolKind;
  theme: 'dark' | 'light';
  canUndo: boolean;
  canRedo: boolean;
  selectionCount: number;
  onRenameDoc: (name: string) => void;
  onSetMode: (mode: StudioMode) => void;
  onSetTool: (tool: ToolKind) => void;
  onUndo: () => void;
  onRedo: () => void;
  onGroup: () => void;
  onBoolean: (op: 'UNION' | 'SUBTRACT' | 'INTERSECT' | 'EXCLUDE') => void;
  onSave: () => void;
  onExportSvg: () => void;
  onToggleTheme: () => void;
  onPlayPrototype: () => void;
  onPresentSlides: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  docName,
  dirty,
  mode,
  tool,
  theme,
  canUndo,
  canRedo,
  selectionCount,
  onRenameDoc,
  onSetMode,
  onSetTool,
  onUndo,
  onRedo,
  onGroup,
  onBoolean,
  onSave,
  onExportSvg,
  onToggleTheme,
  onPlayPrototype,
  onPresentSlides,
}) => {
  const [nameDraft, setNameDraft] = React.useState(docName);
  React.useEffect(() => setNameDraft(docName), [docName]);

  const tools: Array<{ id: ToolKind; label: string; icon: React.ReactNode }> = [
    { id: 'select', label: 'Move (V)', icon: <MousePointer2 size={14} /> },
    { id: 'hand', label: 'Hand (H)', icon: <Hand size={14} /> },
    { id: 'frame', label: 'Frame (F)', icon: <Frame size={14} /> },
    { id: 'rectangle', label: 'Rectangle (R)', icon: <Square size={14} /> },
    { id: 'ellipse', label: 'Ellipse (O)', icon: <Circle size={14} /> },
    { id: 'line', label: 'Line (L)', icon: <Minus size={14} /> },
    { id: 'arrow', label: 'Arrow', icon: <ArrowUpRight size={14} /> },
    { id: 'polygon', label: 'Polygon', icon: <Hexagon size={14} /> },
    { id: 'star', label: 'Star', icon: <Star size={14} /> },
    { id: 'pen', label: 'Pen / Vector (P)', icon: <PenTool size={14} /> },
    { id: 'text', label: 'Text (T)', icon: <Type size={14} /> },
    { id: 'sticky', label: 'Sticky Note (S)', icon: <StickyNote size={14} /> },
    { id: 'connector', label: 'Connector (C)', icon: <Workflow size={14} /> },
    { id: 'slide', label: 'Slide (16:9)', icon: <Presentation size={14} /> },
  ];

  return (
    <header className="topbar">
      <div className="topbar-group">
        <div className="brand-pill">
          <BrandMark size={18} />
          <input
            className="doc-title-input"
            aria-label="Document Name"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={() => {
              if (nameDraft.trim() && nameDraft !== docName) onRenameDoc(nameDraft.trim());
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            }}
          />
          {dirty && <span className="dirty-dot" title="Unsaved changes" />}
        </div>

        <div className="tool-divider" />

        <div className="segmented" role="tablist" aria-label="Workspace Mode">
          {(['design', 'draw', 'whiteboard', 'slides', 'dev'] as StudioMode[]).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              className={mode === m ? 'active' : ''}
              onClick={() => onSetMode(m)}
            >
              {m === 'dev' ? 'Dev Mode' : m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="topbar-group" style={{ overflowX: 'auto' }}>
        {tools.map((t) => (
          <IconButton
            key={t.id}
            active={tool === t.id}
            title={t.label}
            onClick={() => onSetTool(t.id)}
          >
            {t.icon}
          </IconButton>
        ))}
        <div className="tool-divider" />
        <IconButton disabled={!canUndo} title="Undo (Ctrl+Z)" onClick={onUndo}>
          <Undo2 size={14} />
        </IconButton>
        <IconButton disabled={!canRedo} title="Redo (Ctrl+Shift+Z)" onClick={onRedo}>
          <Redo2 size={14} />
        </IconButton>
        {selectionCount >= 2 && (
          <>
            <div className="tool-divider" />
            <IconButton title="Group Selection (Ctrl+G)" onClick={onGroup}>
              <Combine size={14} />
              <span>Group</span>
            </IconButton>
            <IconButton title="Boolean Union" onClick={() => onBoolean('UNION')}>
              <Sparkles size={13} />
              <span>Union</span>
            </IconButton>
            <IconButton title="Boolean Subtract" onClick={() => onBoolean('SUBTRACT')}>
              <span>Sub</span>
            </IconButton>
          </>
        )}
      </div>

      <div className="topbar-group">
        {mode === 'slides' ? (
          <IconButton primary title="Present Slide Deck" onClick={onPresentSlides}>
            <Presentation size={14} />
            <span>Present</span>
          </IconButton>
        ) : (
          <IconButton primary title="Play Interactive Prototype (Ctrl+Enter)" onClick={onPlayPrototype}>
            <Play size={14} />
            <span>Play</span>
          </IconButton>
        )}
        <IconButton title="Toggle Dark/Light Theme" onClick={onToggleTheme}>
          {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
        </IconButton>
        <IconButton title="Export SVG" onClick={onExportSvg}>
          <Download size={14} />
          <span>SVG</span>
        </IconButton>
        <IconButton title="Save .minfigma (Ctrl+S)" onClick={onSave}>
          <Save size={14} />
          <span>Save</span>
        </IconButton>
        {mode !== 'dev' && (
          <IconButton title="Switch to Dev Mode" onClick={() => onSetMode('dev')}>
            <Code2 size={14} />
          </IconButton>
        )}
      </div>
    </header>
  );
};
