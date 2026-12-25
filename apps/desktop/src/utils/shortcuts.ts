import { ToolKind } from '../types/studio';

export interface ShortcutDef {
  id: string;
  label: string;
  keys: string;
  category: 'File' | 'Edit' | 'Tools' | 'View' | 'Arrange';
}

export const SHORTCUT_LIST: ShortcutDef[] = [
  { id: 'save', label: 'Save document', keys: 'Ctrl/Cmd + S', category: 'File' },
  { id: 'save-as', label: 'Save As...', keys: 'Ctrl/Cmd + Shift + S', category: 'File' },
  { id: 'open', label: 'Open document', keys: 'Ctrl/Cmd + O', category: 'File' },
  { id: 'new-blank', label: 'New blank document', keys: 'Ctrl/Cmd + N', category: 'File' },
  { id: 'undo', label: 'Undo', keys: 'Ctrl/Cmd + Z', category: 'Edit' },
  { id: 'redo', label: 'Redo', keys: 'Ctrl/Cmd + Shift + Z', category: 'Edit' },
  { id: 'copy', label: 'Copy selection', keys: 'Ctrl/Cmd + C', category: 'Edit' },
  { id: 'paste', label: 'Paste', keys: 'Ctrl/Cmd + V', category: 'Edit' },
  { id: 'duplicate', label: 'Duplicate selection', keys: 'Ctrl/Cmd + D', category: 'Edit' },
  { id: 'select-all', label: 'Select all on page', keys: 'Ctrl/Cmd + A', category: 'Edit' },
  { id: 'rename', label: 'Rename selected layer', keys: 'Ctrl/Cmd + R', category: 'Edit' },
  { id: 'delete', label: 'Delete selection', keys: 'Backspace / Del', category: 'Edit' },
  { id: 'group', label: 'Group selection', keys: 'Ctrl/Cmd + G', category: 'Arrange' },
  { id: 'ungroup', label: 'Ungroup selection', keys: 'Ctrl/Cmd + Shift + G', category: 'Arrange' },
  { id: 'auto-layout', label: 'Add Auto Layout', keys: 'Shift + A', category: 'Arrange' },
  { id: 'flip-h', label: 'Flip Horizontal', keys: 'Shift + H', category: 'Arrange' },
  { id: 'flip-v', label: 'Flip Vertical', keys: 'Shift + V', category: 'Arrange' },
  { id: 'bring-forward', label: 'Bring forward', keys: ']', category: 'Arrange' },
  { id: 'send-backward', label: 'Send backward', keys: '[', category: 'Arrange' },
  { id: 'quick-actions', label: 'Quick Actions palette', keys: 'Ctrl/Cmd + K', category: 'View' },
  { id: 'minimize-ui', label: 'Minimize / restore UI', keys: 'Ctrl/Cmd + \\', category: 'View' },
  { id: 'dev-mode', label: 'Toggle Dev Mode', keys: 'Shift + D', category: 'View' },
  { id: 'tab-file', label: 'Open File & Layers tab', keys: 'Alt + 1', category: 'View' },
  { id: 'tab-assets', label: 'Open Assets tab', keys: 'Alt + 2', category: 'View' },
  { id: 'tab-tools', label: 'Open Tools & Plugins tab', keys: 'Alt + 3', category: 'View' },
  { id: 'zoom-in', label: 'Zoom in', keys: 'Ctrl/Cmd + +', category: 'View' },
  { id: 'zoom-out', label: 'Zoom out', keys: 'Ctrl/Cmd + -', category: 'View' },
  { id: 'zoom-100', label: 'Zoom to 100%', keys: 'Ctrl/Cmd + 0', category: 'View' },
  { id: 'zoom-fit', label: 'Fit canvas to screen', keys: 'Shift + 1', category: 'View' },
  { id: 'pan-hold', label: 'Pan canvas (hold)', keys: 'Space + Drag', category: 'View' },
  { id: 'tool-select', label: 'Select / Move', keys: 'V', category: 'Tools' },
  { id: 'tool-hand', label: 'Hand / Pan', keys: 'H', category: 'Tools' },
  { id: 'tool-scale', label: 'Scale', keys: 'K', category: 'Tools' },
  { id: 'tool-frame', label: 'Frame', keys: 'F', category: 'Tools' },
  { id: 'tool-section', label: 'Section', keys: 'Shift + S', category: 'Tools' },
  { id: 'tool-rect', label: 'Rectangle', keys: 'R', category: 'Tools' },
  { id: 'tool-ellipse', label: 'Ellipse', keys: 'O', category: 'Tools' },
  { id: 'tool-line', label: 'Line', keys: 'L', category: 'Tools' },
  { id: 'tool-arrow', label: 'Arrow', keys: 'Shift + L', category: 'Tools' },
  { id: 'tool-pen', label: 'Pen (Vector)', keys: 'P', category: 'Tools' },
  { id: 'tool-pencil', label: 'Pencil (Freehand)', keys: 'Shift + P', category: 'Tools' },
  { id: 'tool-text', label: 'Text', keys: 'T', category: 'Tools' },
  { id: 'tool-comment', label: 'Comment', keys: 'C', category: 'Tools' },
  { id: 'toggle-rulers', label: 'Toggle Rulers', keys: 'Shift + R', category: 'View' },
  { id: 'play', label: 'Play Prototype', keys: 'Ctrl/Cmd + Enter', category: 'View' },
];

export function matchToolShortcut(e: KeyboardEvent): ToolKind | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  const k = e.key.toLowerCase();
  if (e.shiftKey) {
    if (k === 's') return 'section';
    if (k === 'l') return 'arrow';
    if (k === 'p') return 'pencil';
    return null;
  }
  const map: Record<string, ToolKind> = {
    v: 'select',
    h: 'hand',
    k: 'scale',
    f: 'frame',
    r: 'rectangle',
    o: 'ellipse',
    l: 'line',
    p: 'pen',
    t: 'text',
    c: 'comment',
  };
  return map[k] ?? null;
}
