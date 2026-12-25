import React from 'react';
import { StudioNode } from '../types/studio';

export interface ContextMenuState {
  x: number;
  y: number;
  targetIds: string[];
}

interface ContextMenuProps {
  menu: ContextMenuState;
  nodes: Record<string, StudioNode>;
  hasClipboard: boolean;
  showRulers?: boolean;
  onClose: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onGroup: () => void;
  onUngroup: (groupId: string) => void;
  onAddAutoLayout: () => void;
  onRename: (nodeId: string) => void;
  onToggleLock: (nodeId: string, locked: boolean) => void;
  onToggleVisible: (nodeId: string, visible: boolean) => void;
  onReorder: (
    nodeId: string,
    direction: 'BRING_FORWARD' | 'SEND_BACKWARD' | 'BRING_TO_FRONT' | 'SEND_TO_BACK',
  ) => void;
  onCreateComponent: (nodeId: string) => void;
  onFitCanvas?: () => void;
  onToggleRulers?: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  menu,
  nodes,
  hasClipboard,
  showRulers,
  onClose,
  onCopy,
  onPaste,
  onDuplicate,
  onDelete,
  onGroup,
  onUngroup,
  onAddAutoLayout,
  onRename,
  onToggleLock,
  onToggleVisible,
  onReorder,
  onCreateComponent,
  onFitCanvas,
  onToggleRulers,
}) => {
  const single = menu.targetIds.length === 1 ? nodes[menu.targetIds[0]] : null;
  const hasSelection = menu.targetIds.length > 0;

  return (
    <div
      className="popover-menu"
      role="menu"
      style={{
        left: Math.min(menu.x, window.innerWidth - 224),
        top: Math.min(menu.y, window.innerHeight - (hasSelection ? 410 : 180)),
      }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {hasSelection ? (
        <>
          <button
            type="button"
            className="menu-item"
            onClick={() => {
              onCopy();
              onClose();
            }}
          >
            <span>Copy</span>
            <span className="menu-shortcut">Ctrl+C</span>
          </button>
          <button
            type="button"
            className="menu-item"
            disabled={!hasClipboard}
            onClick={() => {
              onPaste();
              onClose();
            }}
          >
            <span>Paste here</span>
            <span className="menu-shortcut">Ctrl+V</span>
          </button>
          <button
            type="button"
            className="menu-item"
            onClick={() => {
              onDuplicate();
              onClose();
            }}
          >
            <span>Duplicate</span>
            <span className="menu-shortcut">Ctrl+D</span>
          </button>

          <div className="menu-sep" />

          {single && (
            <>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onReorder(single.id, 'BRING_TO_FRONT');
                  onClose();
                }}
              >
                <span>Bring to front</span>
                <span className="menu-shortcut">]</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onReorder(single.id, 'BRING_FORWARD');
                  onClose();
                }}
              >
                <span>Bring forward</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onReorder(single.id, 'SEND_BACKWARD');
                  onClose();
                }}
              >
                <span>Send backward</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onReorder(single.id, 'SEND_TO_BACK');
                  onClose();
                }}
              >
                <span>Send to back</span>
                <span className="menu-shortcut">[</span>
              </button>
              <div className="menu-sep" />
            </>
          )}

          {menu.targetIds.length >= 2 && (
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                onGroup();
                onClose();
              }}
            >
              <span>Group selection</span>
              <span className="menu-shortcut">Ctrl+G</span>
            </button>
          )}
          {single && single.kind === 'GROUP' && (
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                onUngroup(single.id);
                onClose();
              }}
            >
              <span>Ungroup</span>
              <span className="menu-shortcut">Ctrl+Shift+G</span>
            </button>
          )}
          <button
            type="button"
            className="menu-item"
            onClick={() => {
              onAddAutoLayout();
              onClose();
            }}
          >
            <span>Add auto layout</span>
            <span className="menu-shortcut">Shift+A</span>
          </button>

          {single && (
            <>
              {single.kind !== 'COMPONENT' && single.kind !== 'INSTANCE' && (
                <button
                  type="button"
                  className="menu-item"
                  onClick={() => {
                    onCreateComponent(single.id);
                    onClose();
                  }}
                >
                  <span>Create component</span>
                </button>
              )}
              <div className="menu-sep" />
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onRename(single.id);
                  onClose();
                }}
              >
                <span>Rename</span>
                <span className="menu-shortcut">Ctrl+R</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onToggleLock(single.id, !single.locked);
                  onClose();
                }}
              >
                <span>{single.locked ? 'Unlock' : 'Lock/Unlock'}</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onToggleVisible(single.id, !single.visible);
                  onClose();
                }}
              >
                <span>{single.visible ? 'Show/Hide' : 'Show'}</span>
              </button>
            </>
          )}

          <div className="menu-sep" />
          <button
            type="button"
            className="menu-item danger"
            onClick={() => {
              onDelete();
              onClose();
            }}
          >
            <span>Delete</span>
            <span className="menu-shortcut">Del</span>
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            className="menu-item"
            disabled={!hasClipboard}
            onClick={() => {
              onPaste();
              onClose();
            }}
          >
            <span>Paste here</span>
            <span className="menu-shortcut">Ctrl+V</span>
          </button>
          <div className="menu-sep" />
          {onFitCanvas && (
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                onFitCanvas();
                onClose();
              }}
            >
              <span>Zoom to fit</span>
              <span className="menu-shortcut">Shift+1</span>
            </button>
          )}
          {onToggleRulers && (
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                onToggleRulers();
                onClose();
              }}
            >
              <span>{showRulers ? 'Hide rulers' : 'Show rulers'}</span>
              <span className="menu-shortcut">Shift+R</span>
            </button>
          )}
        </>
      )}
    </div>
  );
};
