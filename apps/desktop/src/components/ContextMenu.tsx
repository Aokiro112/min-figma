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
  onReorder: (nodeId: string, direction: 'BRING_FORWARD' | 'SEND_BACKWARD' | 'BRING_TO_FRONT' | 'SEND_TO_BACK') => void;
  onCreateComponent: (nodeId: string) => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  menu,
  nodes,
  hasClipboard,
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
}) => {
  const single = menu.targetIds.length === 1 ? nodes[menu.targetIds[0]] : null;
  const hasSelection = menu.targetIds.length > 0;

  return (
    <div
      className="popover-menu"
      role="menu"
      style={{
        left: Math.min(menu.x, window.innerWidth - 220),
        top: Math.min(menu.y, window.innerHeight - 360),
      }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {hasSelection && (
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
            onClick={() => {
              onDuplicate();
              onClose();
            }}
          >
            <span>Duplicate</span>
            <span className="menu-shortcut">Ctrl+D</span>
          </button>
        </>
      )}

      <button
        type="button"
        className="menu-item"
        disabled={!hasClipboard}
        onClick={() => {
          onPaste();
          onClose();
        }}
      >
        <span>Paste</span>
        <span className="menu-shortcut">Ctrl+V</span>
      </button>

      {hasSelection && (
        <>
          <div className="menu-sep" />
          {menu.targetIds.length >= 2 && (
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                onGroup();
                onClose();
              }}
            >
              <span>Group Selection</span>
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
            <span>Add Auto Layout</span>
            <span className="menu-shortcut">Shift+A</span>
          </button>
          {single && (
            <>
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
                  onReorder(single.id, 'BRING_FORWARD');
                  onClose();
                }}
              >
                <span>Bring Forward</span>
                <span className="menu-shortcut">]</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onReorder(single.id, 'SEND_BACKWARD');
                  onClose();
                }}
              >
                <span>Send Backward</span>
                <span className="menu-shortcut">[</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onToggleLock(single.id, !single.locked);
                  onClose();
                }}
              >
                <span>{single.locked ? 'Unlock' : 'Lock'}</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  onToggleVisible(single.id, !single.visible);
                  onClose();
                }}
              >
                <span>{single.visible ? 'Hide' : 'Show'}</span>
              </button>
              {single.kind !== 'COMPONENT' && single.kind !== 'INSTANCE' && (
                <button
                  type="button"
                  className="menu-item"
                  onClick={() => {
                    onCreateComponent(single.id);
                    onClose();
                  }}
                >
                  <span>Create Component</span>
                </button>
              )}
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
      )}
    </div>
  );
};
