import React from 'react';
import { CanvasStage } from './components/CanvasStage';
import { LeftSidebar } from './components/LeftSidebar';
import { PresentationPlayer } from './components/PresentationPlayer';
import { PrototypePlayer } from './components/PrototypePlayer';
import { RightInspector } from './components/RightInspector';
import { TopBar } from './components/TopBar';
import {
  DevInspection,
  hexToColor,
  RenderScene,
  StudioMode,
  StudioState,
  ToolKind,
} from './types/studio';

export const App: React.FC = () => {
  const bridge = window.minFigma;
  const [state, setState] = React.useState<StudioState | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [mode, setMode] = React.useState<StudioMode>('design');
  const [tool, setTool] = React.useState<ToolKind>('select');
  const [theme, setTheme] = React.useState<'dark' | 'light'>('dark');
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [canUndo, setCanUndo] = React.useState(false);
  const [canRedo, setCanRedo] = React.useState(false);
  const [viewport, setViewport] = React.useState({ x: -60, y: -40, zoom: 0.9 });
  const [inspection, setInspection] = React.useState<DevInspection | null>(null);
  const [tokensJson, setTokensJson] = React.useState('{}');
  const [playingPrototype, setPlayingPrototype] = React.useState(false);
  const [presentingSlides, setPresentingSlides] = React.useState(false);
  const [metrics, setMetrics] = React.useState<{ rssMb: number; heapUsedMb: number } | null>(null);

  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const refreshState = React.useCallback(async () => {
    if (!bridge) {
      setError('Native Rust bridge (window.minFigma) is unavailable outside Electron.');
      return;
    }
    const next = await bridge.getState();
    setState(next);
  }, [bridge]);

  React.useEffect(() => {
    void refreshState();
  }, [refreshState]);

  React.useEffect(() => {
    if (!bridge) return;
    const poll = () => {
      void bridge.getMetrics().then(setMetrics).catch(() => {});
    };
    poll();
    const id = setInterval(poll, 10_000);
    return () => clearInterval(id);
  }, [bridge]);

  const dispatch = React.useCallback(
    async (cmd: unknown) => {
      if (!bridge) return;
      const out = await bridge.dispatch(cmd);
      setCanUndo(out.can_undo);
      setCanRedo(out.can_redo);
      if (out.created_ids && out.created_ids.length > 0) {
        setSelectedIds(out.created_ids);
      }
      await refreshState();
    },
    [bridge, refreshState],
  );

  const handleUndo = React.useCallback(async () => {
    if (!bridge) return;
    const out = await bridge.undo();
    if (out) {
      setCanUndo(out.can_undo);
      setCanRedo(out.can_redo);
      await refreshState();
    }
  }, [bridge, refreshState]);

  const handleRedo = React.useCallback(async () => {
    if (!bridge) return;
    const out = await bridge.redo();
    if (out) {
      setCanUndo(out.can_undo);
      setCanRedo(out.can_redo);
      await refreshState();
    }
  }, [bridge, refreshState]);

  // Dev Mode inspection fetch
  React.useEffect(() => {
    if (!bridge || mode !== 'dev') return;
    void bridge.exportTokens().then(setTokensJson);
    if (selectedIds.length === 1) {
      void bridge.inspectNode(selectedIds[0]).then(setInspection);
    } else {
      setInspection(null);
    }
  }, [bridge, mode, selectedIds, state?.revision]);

  // Menu actions from Electron native menu
  React.useEffect(() => {
    if (!bridge) return;
    return bridge.onMenuAction((action) => {
      if (action === 'new-blank') {
        void bridge.newBlank('Untitled Project').then((s) => {
          setState(s);
          setSelectedIds([]);
        });
      } else if (action === 'new-starter') {
        void bridge.newStarter().then((s) => {
          setState(s);
          setSelectedIds([]);
        });
      } else if (action === 'open') {
        void bridge.openDialog().then((s) => {
          if (s) {
            setState(s);
            setSelectedIds([]);
          }
        });
      } else if (action === 'save') {
        void bridge.save(false).then(() => refreshState());
      } else if (action === 'save-as') {
        void bridge.save(true).then(() => refreshState());
      } else if (action === 'export-svg') {
        void bridge.exportSvgDialog();
      } else if (action === 'export-tokens') {
        void bridge.exportTokensDialog();
      } else if (action === 'undo') {
        void handleUndo();
      } else if (action === 'redo') {
        void handleRedo();
      } else if (action === 'duplicate' && selectedIds.length > 0) {
        void dispatch({ type: 'DUPLICATE_NODES', node_ids: selectedIds });
      } else if (action === 'group' && selectedIds.length >= 2) {
        void dispatch({ type: 'GROUP_NODES', node_ids: selectedIds, name: 'Group' });
      } else if (action === 'delete' && selectedIds.length > 0) {
        void dispatch({ type: 'DELETE_NODES', node_ids: selectedIds }).then(() => setSelectedIds([]));
      } else if (action === 'zoom-in') {
        setViewport((v) => ({ ...v, zoom: Math.min(8, v.zoom * 1.2) }));
      } else if (action === 'zoom-out') {
        setViewport((v) => ({ ...v, zoom: Math.max(0.1, v.zoom / 1.2) }));
      } else if (action === 'zoom-100') {
        setViewport((v) => ({ ...v, zoom: 1 }));
      } else if (action === 'toggle-theme') {
        setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
      } else if (action === 'play-prototype') {
        setPlayingPrototype(true);
      }
    });
  }, [bridge, dispatch, handleRedo, handleUndo, refreshState, selectedIds]);

  // Global keyboard shortcuts inside canvas
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) void handleRedo();
        else void handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedIds.length > 0) {
        e.preventDefault();
        void dispatch({ type: 'DUPLICATE_NODES', node_ids: selectedIds });
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length > 0) {
        e.preventDefault();
        void dispatch({ type: 'DELETE_NODES', node_ids: selectedIds }).then(() => setSelectedIds([]));
        return;
      }

      const keyMap: Record<string, ToolKind> = {
        v: 'select',
        h: 'hand',
        f: 'frame',
        r: 'rectangle',
        o: 'ellipse',
        l: 'line',
        p: 'pen',
        t: 'text',
        s: 'sticky',
        c: 'connector',
      };
      if (!e.ctrlKey && !e.metaKey && keyMap[e.key.toLowerCase()]) {
        setTool(keyMap[e.key.toLowerCase()]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch, handleRedo, handleUndo, selectedIds]);

  if (error) {
    return (
      <div style={{ padding: 32, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
        <h2>MIN-FIGMA Desktop Runtime Required</h2>
        <p style={{ color: 'var(--text-secondary)' }}>{error}</p>
      </div>
    );
  }

  if (!state) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', height: '100%', color: 'var(--text-secondary)' }}>
        Loading Rust Core Studio...
      </div>
    );
  }

  const activePage =
    state.document.pages.find((p) => p.id === state.document.active_page_id) ?? state.document.pages[0];

  const selectedNodes = selectedIds
    .map((id) => activePage.nodes[id])
    .filter((n): n is NonNullable<typeof n> => Boolean(n));

  return (
    <div className="studio-shell">
      <TopBar
        docName={state.document.name}
        dirty={state.dirty}
        mode={mode}
        tool={tool}
        theme={theme}
        canUndo={canUndo}
        canRedo={canRedo}
        selectionCount={selectedIds.length}
        onRenameDoc={(name) => void dispatch({ type: 'RENAME_DOCUMENT', name })}
        onSetMode={(nextMode) => {
          setMode(nextMode);
          if (nextMode === 'whiteboard') setTool('sticky');
          else if (nextMode === 'draw') setTool('pen');
          else if (nextMode === 'slides') {
            const slidePage = state.document.pages.find((p) => p.name.toLowerCase().includes('slide'));
            if (slidePage) void dispatch({ type: 'SET_ACTIVE_PAGE', page_id: slidePage.id });
            setTool('select');
          } else setTool('select');
        }}
        onSetTool={setTool}
        onUndo={() => void handleUndo()}
        onRedo={() => void handleRedo()}
        onGroup={() => void dispatch({ type: 'GROUP_NODES', node_ids: selectedIds, name: 'Group' })}
        onBoolean={(op) => void dispatch({ type: 'BOOLEAN_COMBINE', node_ids: selectedIds, op })}
        onSave={() => void bridge?.save(false).then(() => refreshState())}
        onExportSvg={() => void bridge?.exportSvgDialog()}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onPlayPrototype={() => setPlayingPrototype(true)}
        onPresentSlides={() => setPresentingSlides(true)}
      />

      <main className="studio-body">
        <LeftSidebar
          document={state.document}
          page={activePage}
          selectedIds={selectedIds}
          onSelect={setSelectedIds}
          onSelectPage={(page_id) => {
            setSelectedIds([]);
            void dispatch({ type: 'SET_ACTIVE_PAGE', page_id });
          }}
          onAddPage={() =>
            void dispatch({ type: 'ADD_PAGE', name: `Page ${state.document.pages.length + 1}` })
          }
          onToggleVisible={(node_id, visible) =>
            void dispatch({ type: 'UPDATE_NODE', node_id, patch: { visible }, record_history: true })
          }
          onToggleLock={(node_id, locked) =>
            void dispatch({ type: 'UPDATE_NODE', node_id, patch: { locked }, record_history: true })
          }
          onInstantiateComponent={(component_id) =>
            void dispatch({
              type: 'INSTANTIATE_COMPONENT',
              component_id,
              x: viewport.x + 220,
              y: viewport.y + 180,
            })
          }
          onSetVariableMode={(collection_id, mode_id) =>
            void dispatch({ type: 'SET_VARIABLE_MODE', collection_id, mode_id })
          }
          onUpdateColorVariable={(collection_id, variable_id, mode_id, hex) =>
            void dispatch({
              type: 'SET_VARIABLE_VALUE',
              collection_id,
              variable_id,
              mode_id,
              value: { type: 'COLOR', value: hexToColor(hex) },
            })
          }
          onAddVariable={(collection_id, name, hex) =>
            void dispatch({
              type: 'ADD_VARIABLE',
              collection_id,
              name,
              value: { type: 'COLOR', value: hexToColor(hex) },
            })
          }
        />

        <CanvasStage
          page={activePage}
          revision={state.revision}
          tool={tool}
          selectedIds={selectedIds}
          viewport={viewport}
          onViewportChange={setViewport}
          onSelect={setSelectedIds}
          onToolComplete={() => setTool('select')}
          onDispatch={dispatch}
          onCheckpoint={async () => {
            await bridge?.pushCheckpoint();
          }}
          hitTest={async (wx, wy) => (bridge ? bridge.hitTest(wx, wy) : null)}
          hitTestBox={async (x, y, w, h) => (bridge ? bridge.hitTestBox(x, y, w, h) : [])}
          computeSnap={async (nid, x, y) =>
            bridge ? bridge.computeSnap(nid, x, y) : { dx: 0, dy: 0, guides: [] }
          }
          renderScene={async (x, y, w, h, z): Promise<RenderScene> =>
            bridge!.renderScene(x, y, w, h, z)
          }
          metrics={metrics}
        />

        <RightInspector
          mode={mode}
          document={state.document}
          page={activePage}
          selectedNodes={selectedNodes}
          inspection={inspection}
          tokensJson={tokensJson}
          onPatchNode={(node_id, patch) =>
            void dispatch({ type: 'UPDATE_NODE', node_id, patch, record_history: true })
          }
          onAlign={(align) => void dispatch({ type: 'ALIGN_NODES', node_ids: selectedIds, align })}
          onDistribute={(axis) =>
            void dispatch({ type: 'DISTRIBUTE_NODES', node_ids: selectedIds, axis })
          }
          onMakeComponent={(node_id) => void dispatch({ type: 'CREATE_COMPONENT', node_id })}
          onExportSvg={() => void bridge?.exportSvgDialog()}
          onExportTokens={() => void bridge?.exportTokensDialog()}
        />
      </main>

      {playingPrototype && (
        <PrototypePlayer
          document={state.document}
          page={activePage}
          onClose={() => setPlayingPrototype(false)}
        />
      )}

      {presentingSlides && (
        <PresentationPlayer page={activePage} onClose={() => setPresentingSlides(false)} />
      )}
    </div>
  );
};
