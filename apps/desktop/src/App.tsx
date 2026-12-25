import React from 'react';
import { PanelLeftOpen } from 'lucide-react';
import { BottomToolbar } from './components/BottomToolbar';
import { CanvasStage, drawCommand, ViewportState } from './components/CanvasStage';
import { ContextMenu, ContextMenuState } from './components/ContextMenu';
import { FileBrowserModal } from './components/FileBrowserModal';
import { LeftSidebar } from './components/LeftSidebar';
import { NavRail } from './components/NavRail';
import { PresentationPlayer } from './components/PresentationPlayer';
import { PrototypePlayer } from './components/PrototypePlayer';
import { QuickActionItem, QuickActionsModal } from './components/QuickActionsModal';
import { RightInspector } from './components/RightInspector';
import { ShortcutsModal } from './components/ShortcutsModal';
import { VariablesModal } from './components/VariablesModal';
import {
  AssetEntry,
  DevInspection,
  hexToColor,
  InspectorTab,
  NavRailTab,
  RecentFileEntry,
  RenderScene,
  StudioMode,
  StudioNode,
  StudioState,
  ToolKind,
} from './types/studio';
import { matchToolShortcut } from './utils/shortcuts';

export const App: React.FC = () => {
  const bridge = window.minFigma;
  const [state, setState] = React.useState<StudioState | null>(null);
  const [assetsCache, setAssetsCache] = React.useState<Record<string, AssetEntry>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [mode, setMode] = React.useState<StudioMode>('design');
  const [navTab, setNavTab] = React.useState<NavRailTab>('layers');
  const [inspectorTab, setInspectorTab] = React.useState<InspectorTab>('design');
  const [tool, setTool] = React.useState<ToolKind>('select');
  const [theme, setTheme] = React.useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('minfigma:theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [uiMinimized, setUiMinimized] = React.useState(false);
  const [sidebarOpen, setSidebarOpen] = React.useState(true);
  const [inspectorOpen, setInspectorOpen] = React.useState(true);
  const [propertyLabels, setPropertyLabels] = React.useState(false);
  const [showRulers, setShowRulers] = React.useState(false);
  const [sidebarWidth, setSidebarWidth] = React.useState<number>(() => {
    try {
      const w = Number(localStorage.getItem('minfigma:sidebarWidth'));
      return w >= 196 && w <= 380 ? w : 244;
    } catch {
      return 244;
    }
  });
  const [inspectorWidth, setInspectorWidth] = React.useState<number>(() => {
    try {
      const w = Number(localStorage.getItem('minfigma:inspectorWidth'));
      return w >= 220 && w <= 400 ? w : 284;
    } catch {
      return 284;
    }
  });

  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [renamingNodeId, setRenamingNodeId] = React.useState<string | null>(null);
  const [canUndo, setCanUndo] = React.useState(false);
  const [canRedo, setCanRedo] = React.useState(false);
  const [viewport, setViewport] = React.useState<ViewportState>({ x: -40, y: -40, zoom: 1 });
  const [cursorWorld, setCursorWorld] = React.useState({ x: 0, y: 0 });
  const [renderStats, setRenderStats] = React.useState<{ drawn: number; total: number } | null>(null);
  const [inspection, setInspection] = React.useState<DevInspection | null>(null);
  const [tokensJson, setTokensJson] = React.useState('{}');
  const [playingPrototype, setPlayingPrototype] = React.useState(false);
  const [presentingSlides, setPresentingSlides] = React.useState(false);
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false);
  const [quickActionsOpen, setQuickActionsOpen] = React.useState(false);
  const [variablesModalOpen, setVariablesModalOpen] = React.useState(false);
  const [fileBrowserTab, setFileBrowserTab] = React.useState<'files' | 'history' | null>(null);
  const [recentFiles, setRecentFiles] = React.useState<RecentFileEntry[]>([]);
  const [saveNotice, setSaveNotice] = React.useState<string | null>(null);
  const [hasRecovery, setHasRecovery] = React.useState(false);
  const [contextMenu, setContextMenu] = React.useState<ContextMenuState | null>(null);
  const [clipboardBundle, setClipboardBundle] = React.useState<string | null>(null);
  const [clipboardNodes, setClipboardNodes] = React.useState<StudioNode[]>([]);
  const [metrics, setMetrics] = React.useState<{ rssMb: number; heapUsedMb: number } | null>(null);
  const canvasElementRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('minfigma:theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  React.useEffect(() => {
    try {
      localStorage.setItem('minfigma:sidebarWidth', String(sidebarWidth));
      localStorage.setItem('minfigma:inspectorWidth', String(inspectorWidth));
    } catch {
      // ignore
    }
  }, [sidebarWidth, inspectorWidth]);

  React.useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 960 && sidebarOpen && inspectorOpen) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [sidebarOpen, inspectorOpen]);

  const syncAssets = React.useCallback(async () => {
    if (!bridge) return;
    if (bridge.getAssets) {
      const a = await bridge.getAssets();
      setAssetsCache(a || {});
    }
  }, [bridge]);

  const refreshState = React.useCallback(
    async (withAssets = false) => {
      if (!bridge) {
        setError('Native Rust bridge (window.minFigma) is unavailable outside Electron.');
        return;
      }
      const next = bridge.getLightState ? await bridge.getLightState() : await bridge.getState();
      if (next.document.assets) {
        setAssetsCache(next.document.assets);
      } else if (withAssets) {
        await syncAssets();
      }
      setState(next);
    },
    [bridge, syncAssets],
  );

  React.useEffect(() => {
    void refreshState(true);
    if (bridge?.hasRecovery) {
      void bridge.hasRecovery().then(setHasRecovery).catch(() => {});
    }
    if (bridge?.getRecentFiles) {
      void bridge.getRecentFiles().then(setRecentFiles).catch(() => {});
    }
  }, [refreshState, bridge]);

  React.useEffect(() => {
    if (!bridge) return;
    const poll = () => {
      void bridge.getMetrics().then(setMetrics).catch(() => {});
    };
    poll();
    const id = setInterval(poll, 10_000);
    return () => clearInterval(id);
  }, [bridge]);

  React.useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [contextMenu]);

  const showToast = React.useCallback((msg: string) => {
    setSaveNotice(msg);
    setTimeout(() => setSaveNotice((cur) => (cur === msg ? null : cur)), 2400);
  }, []);

  const dispatch = React.useCallback(
    async (cmd: unknown) => {
      if (!bridge) return;
      const out = await bridge.dispatch(cmd);
      setCanUndo(out.can_undo);
      setCanRedo(out.can_redo);
      if (out.created_ids && out.created_ids.length > 0) {
        const t = (cmd as { type?: string })?.type;
        if (
          t === 'CREATE_NODE' ||
          t === 'DUPLICATE_NODES' ||
          t === 'GROUP_NODES' ||
          t === 'BOOLEAN_COMBINE' ||
          t === 'INSTANTIATE_COMPONENT' ||
          t === 'CREATE_COMPONENT_SET' ||
          t === 'WRAP_IN_AUTO_LAYOUT'
        ) {
          setSelectedIds(out.created_ids);
        }
      }
      const isAssetMutation = (cmd as { type?: string })?.type === 'ADD_ASSET';
      await refreshState(isAssetMutation);
    },
    [bridge, refreshState],
  );

  const handleSave = React.useCallback(
    async (saveAs = false) => {
      if (!bridge) return;
      const res = await bridge.save(saveAs);
      if (res?.savedPath) {
        await refreshState();
        if (bridge.getRecentFiles) {
          void bridge.getRecentFiles().then(setRecentFiles).catch(() => {});
        }
        const shortName = res.savedPath.split(/[\\/]/).pop() || res.savedPath;
        showToast(`Saved ${shortName}`);
      }
    },
    [bridge, refreshState, showToast],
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

  React.useEffect(() => {
    if (!bridge || inspectorTab !== 'dev') return;
    void bridge.exportTokens().then(setTokensJson);
    if (selectedIds.length === 1) {
      void bridge.inspectNode(selectedIds[0]).then(setInspection);
    } else {
      setInspection(null);
    }
  }, [bridge, inspectorTab, selectedIds, state?.revision]);

  const activePage = React.useMemo(() => {
    if (!state) return null;
    return (
      state.document.pages.find((p) => p.id === state.document.active_page_id) ??
      state.document.pages[0]
    );
  }, [state]);

  const handleCopy = React.useCallback(async () => {
    if (!activePage || selectedIds.length === 0) return;
    if (bridge?.serializeNodesBundle) {
      const bundle = await bridge.serializeNodesBundle(selectedIds);
      setClipboardBundle(bundle);
      return;
    }
    const nodes = selectedIds
      .map((id) => activePage.nodes[id])
      .filter((n): n is StudioNode => Boolean(n));
    if (nodes.length > 0) setClipboardNodes(nodes);
  }, [activePage, bridge, selectedIds]);

  const handlePaste = React.useCallback(async () => {
    if (clipboardBundle && bridge?.pasteNodesBundle) {
      const out = await bridge.pasteNodesBundle(clipboardBundle, 24, 24);
      setCanUndo(out.can_undo);
      setCanRedo(out.can_redo);
      if (out.created_ids?.length > 0) setSelectedIds(out.created_ids);
      await refreshState();
      return;
    }
    if (clipboardNodes.length === 0) return;
    const created: string[] = [];
    for (const src of clipboardNodes) {
      const id = `node_${Math.random().toString(36).slice(2, 12)}`;
      const copy: StudioNode = {
        ...src,
        id,
        children: [],
        parent_id: null,
        x: src.x + 24,
        y: src.y + 24,
      };
      await dispatch({ type: 'CREATE_NODE', node: copy, parent_id: null });
      created.push(id);
    }
    if (created.length > 0) setSelectedIds(created);
  }, [bridge, clipboardBundle, clipboardNodes, dispatch, refreshState]);

  const handleFitCanvas = React.useCallback(() => {
    if (!activePage) return;
    const nodes = Object.values(activePage.nodes).filter((n) => !n.parent_id && n.visible);
    if (nodes.length === 0) {
      setViewport({ x: -60, y: -40, zoom: 1 });
      return;
    }
    const minX = Math.min(...nodes.map((n) => n.x));
    const minY = Math.min(...nodes.map((n) => n.y));
    const maxX = Math.max(...nodes.map((n) => n.x + n.width));
    const maxY = Math.max(...nodes.map((n) => n.y + n.height));
    const leftOffset = uiMinimized ? 0 : 56 + (sidebarOpen ? sidebarWidth : 0);
    const rightOffset = uiMinimized ? 0 : inspectorOpen ? inspectorWidth : 0;
    const availW = Math.max(300, window.innerWidth - leftOffset - rightOffset - 80);
    const availH = Math.max(240, window.innerHeight - 120);
    const zoom = Math.min(
      1.5,
      Math.max(0.15, Math.min(availW / (maxX - minX + 80), availH / (maxY - minY + 80))),
    );
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    setViewport({
      zoom,
      x: cx - availW / (2 * zoom),
      y: cy - availH / (2 * zoom),
    });
  }, [activePage, uiMinimized, sidebarOpen, sidebarWidth, inspectorOpen, inspectorWidth]);

  const handleInsertImage = React.useCallback(async () => {
    if (!bridge) return;
    const picked = await bridge.openImageDialog();
    if (!picked) return;

    const dims = await new Promise<{ w: number; h: number }>((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.naturalWidth || 320, h: img.naturalHeight || 240 });
      img.onerror = () => resolve({ w: 320, h: 240 });
      img.src = `data:${picked.mimeType};base64,${picked.dataBase64}`;
    });

    const assetId = `asset_${Math.random().toString(36).slice(2, 10)}`;
    await dispatch({
      type: 'ADD_ASSET',
      entry: {
        id: assetId,
        mime_type: picked.mimeType,
        data_base64: picked.dataBase64,
        width: dims.w,
        height: dims.h,
      },
    });

    const maxW = 480;
    const scale = dims.w > maxW ? maxW / dims.w : 1;
    const nodeW = Math.max(40, Math.round(dims.w * scale));
    const nodeH = Math.max(40, Math.round(dims.h * scale));

    await dispatch({
      type: 'CREATE_NODE',
      parent_id: null,
      node: {
        id: `node_${Math.random().toString(36).slice(2, 12)}`,
        name: picked.name || 'Image',
        kind: 'IMAGE',
        parent_id: null,
        children: [],
        x: Math.round(viewport.x + 180),
        y: Math.round(viewport.y + 140),
        width: nodeW,
        height: nodeH,
        rotation_deg: 0,
        flip_x: false,
        flip_y: false,
        aspect_ratio_locked: true,
        visible: true,
        locked: false,
        opacity: 1,
        blend_mode: 'NORMAL',
        clip_content: false,
        fills: [{ type: 'IMAGE', asset_id: assetId, visible: true }],
        strokes: [],
        effects: [],
        corner_radii: { top_left: 0, top_right: 0, bottom_right: 0, bottom_left: 0 },
        constraints: { horizontal: 'MIN', vertical: 'MIN' },
        auto_layout: {
          mode: 'NONE',
          padding_top: 0,
          padding_right: 0,
          padding_bottom: 0,
          padding_left: 0,
          item_spacing: 0,
          counter_axis_spacing: 0,
          primary_align: 'MIN',
          counter_align: 'MIN',
          primary_sizing: 'FIXED',
          counter_sizing: 'FIXED',
          wrap: false,
          grid_columns: 2,
        },
        child_layout: { sizing_horizontal: 'FIXED', sizing_vertical: 'FIXED', positioning: 'AUTO' },
        text: null,
        text_style: null,
        text_auto_resize: 'FIXED',
        text_decoration: 'NONE',
        image_scale_mode: 'FILL',
        vector_network: null,
        polygon_sides: 3,
        star_inner_ratio: 0.45,
        component_id: null,
        variant_properties: {},
        bound_variables: {},
        applied_styles: {},
        interactions: [],
        dev: { ready_for_dev: false, notes: '', links: [] },
      },
    });
  }, [bridge, dispatch, viewport.x, viewport.y]);

  const handleExportPng = React.useCallback(async () => {
    if (!bridge || !canvasElementRef.current) return;
    if (selectedIds.length === 1 && activePage?.nodes[selectedIds[0]] && bridge.renderNodeScene) {
      const targetNode = activePage.nodes[selectedIds[0]];
      const nodeScene = await bridge.renderNodeScene(targetNode.id);
      if (nodeScene && nodeScene.commands.length > 0) {
        const off = document.createElement('canvas');
        const scale = 2;
        off.width = Math.max(2, Math.round(targetNode.width * scale));
        off.height = Math.max(2, Math.round(targetNode.height * scale));
        const octx = off.getContext('2d');
        if (octx) {
          const cmd0 = nodeScene.commands.find((c) => c.op === 'DRAW_NODE');
          const ox = cmd0 && cmd0.op === 'DRAW_NODE' ? cmd0.x : targetNode.x;
          const oy = cmd0 && cmd0.op === 'DRAW_NODE' ? cmd0.y : targetNode.y;
          octx.scale(scale, scale);
          octx.translate(-ox, -oy);
          const imgMap = new Map<string, HTMLImageElement>();
          for (const [id, entry] of Object.entries(assetsCache)) {
            const img = new Image();
            img.src = `data:${entry.mime_type};base64,${entry.data_base64}`;
            imgMap.set(id, img);
          }
          for (const cmd of nodeScene.commands) {
            drawCommand(octx, cmd, imgMap);
          }
          await bridge.exportPngDialog(off.toDataURL('image/png'));
          return;
        }
      }
    }
    const dataUrl = canvasElementRef.current.toDataURL('image/png');
    await bridge.exportPngDialog(dataUrl);
  }, [activePage, assetsCache, bridge, selectedIds]);

  const handleModeChange = React.useCallback(
    (nextMode: StudioMode) => {
      setMode(nextMode);
      if (nextMode === 'dev') {
        setInspectorTab('dev');
        setTool('select');
      } else if (nextMode === 'whiteboard') {
        setInspectorTab('design');
        setTool('sticky');
      } else if (nextMode === 'draw') {
        setInspectorTab('design');
        setTool('pen');
      } else if (nextMode === 'slides') {
        setInspectorTab('design');
        const slidePage = state?.document.pages.find(
          (p) =>
            p.name.toLowerCase().includes('slide') || p.name.toLowerCase().includes('presentation'),
        );
        if (slidePage) {
          void dispatch({ type: 'SET_ACTIVE_PAGE', page_id: slidePage.id });
        }
        setTool('select');
      } else {
        setInspectorTab('design');
        setTool('select');
      }
    },
    [dispatch, state?.document.pages],
  );

  // Electron native menu actions
  React.useEffect(() => {
    if (!bridge) return;
    return bridge.onMenuAction((action) => {
      if (action === 'new-blank') {
        void bridge.newBlank('Untitled').then(async (s) => {
          setState(s);
          await syncAssets();
          setSelectedIds([]);
          setHasRecovery(false);
          setViewport({ x: -40, y: -40, zoom: 1 });
        });
      } else if (action === 'new-starter') {
        void bridge.newStarter().then(async (s) => {
          setState(s);
          await syncAssets();
          setSelectedIds([]);
          setHasRecovery(false);
          setViewport({ x: -24, y: -22, zoom: 0.62 });
        });
      } else if (action === 'open') {
        void bridge.openDialog().then(async (s) => {
          if (s) {
            setState(s);
            await syncAssets();
            setSelectedIds([]);
            setHasRecovery(false);
            if (bridge.getRecentFiles) {
              void bridge.getRecentFiles().then(setRecentFiles).catch(() => {});
            }
          }
        });
      } else if (action === 'save') {
        void handleSave(false);
      } else if (action === 'save-as') {
        void handleSave(true);
      } else if (action === 'import-image') {
        void handleInsertImage();
      } else if (action === 'export-svg') {
        void bridge.exportSvgDialog();
      } else if (action === 'export-png') {
        void handleExportPng();
      } else if (action === 'export-tokens') {
        void bridge.exportTokensDialog();
      } else if (action === 'undo') {
        void handleUndo();
      } else if (action === 'redo') {
        void handleRedo();
      } else if (action === 'copy') {
        void handleCopy();
      } else if (action === 'paste') {
        void handlePaste();
      } else if (action === 'duplicate' && selectedIds.length > 0) {
        void dispatch({ type: 'DUPLICATE_NODES', node_ids: selectedIds });
      } else if (action === 'select-all' && activePage) {
        setSelectedIds([...activePage.root_ids]);
      } else if (action === 'group' && selectedIds.length >= 2) {
        void dispatch({ type: 'GROUP_NODES', node_ids: selectedIds, name: 'Group' });
      } else if (action === 'ungroup' && selectedIds.length === 1) {
        void dispatch({ type: 'UNGROUP_NODE', group_id: selectedIds[0] });
      } else if (action === 'delete' && selectedIds.length > 0) {
        void dispatch({ type: 'DELETE_NODES', node_ids: selectedIds }).then(() => setSelectedIds([]));
      } else if (action === 'zoom-in') {
        setViewport((v) => ({ ...v, zoom: Math.min(8, v.zoom * 1.2) }));
      } else if (action === 'zoom-out') {
        setViewport((v) => ({ ...v, zoom: Math.max(0.1, v.zoom / 1.2) }));
      } else if (action === 'zoom-100') {
        setViewport((v) => ({ ...v, zoom: 1 }));
      } else if (action === 'zoom-fit') {
        handleFitCanvas();
      } else if (action === 'toggle-theme') {
        setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
      } else if (action === 'play-prototype') {
        setPlayingPrototype(true);
      } else if (action === 'shortcuts') {
        setShortcutsOpen(true);
      }
    });
  }, [
    activePage,
    bridge,
    dispatch,
    handleCopy,
    handleExportPng,
    handleFitCanvas,
    handleInsertImage,
    handlePaste,
    handleRedo,
    handleSave,
    handleUndo,
    selectedIds,
    syncAssets,
  ]);

  // Central keyboard shortcut handler
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'k') {
        e.preventDefault();
        setQuickActionsOpen((v) => !v);
        return;
      }
      if (mod && e.key === '\\') {
        e.preventDefault();
        setUiMinimized((v) => !v);
        return;
      }
      if (mod && key === 'f') {
        e.preventDefault();
        setUiMinimized(false);
        setNavTab('search');
        setSidebarOpen(true);
        return;
      }
      if (e.altKey && key === '1') {
        e.preventDefault();
        setUiMinimized(false);
        setNavTab('layers');
        setSidebarOpen(true);
        return;
      }
      if (e.altKey && key === '2') {
        e.preventDefault();
        setUiMinimized(false);
        setNavTab('assets');
        setSidebarOpen(true);
        return;
      }
      if (e.altKey && key === '3') {
        e.preventDefault();
        setUiMinimized(false);
        setNavTab('plugins');
        setSidebarOpen(true);
        return;
      }
      if (e.shiftKey && key === 'd') {
        e.preventDefault();
        handleModeChange(mode === 'dev' ? 'design' : 'dev');
        return;
      }
      if (e.shiftKey && key === 'r') {
        e.preventDefault();
        setShowRulers((v) => !v);
        return;
      }
      if (e.shiftKey && key === 'a' && selectedIds.length > 0) {
        e.preventDefault();
        void dispatch({ type: 'WRAP_IN_AUTO_LAYOUT', node_ids: selectedIds });
        return;
      }
      if (e.shiftKey && key === 'h' && selectedIds.length > 0) {
        e.preventDefault();
        void dispatch({ type: 'FLIP_NODES', node_ids: selectedIds, horizontal: true });
        return;
      }
      if (e.shiftKey && key === 'v' && selectedIds.length > 0) {
        e.preventDefault();
        void dispatch({ type: 'FLIP_NODES', node_ids: selectedIds, horizontal: false });
        return;
      }
      if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) void handleRedo();
        else void handleUndo();
        return;
      }
      if (mod && key === 'c') {
        e.preventDefault();
        void handleCopy();
        return;
      }
      if (mod && key === 'v') {
        e.preventDefault();
        void handlePaste();
        return;
      }
      if (mod && key === 'd' && selectedIds.length > 0) {
        e.preventDefault();
        void dispatch({ type: 'DUPLICATE_NODES', node_ids: selectedIds });
        return;
      }
      if (mod && key === 'a' && activePage) {
        e.preventDefault();
        setSelectedIds([...activePage.root_ids]);
        return;
      }
      if (mod && key === 'g' && selectedIds.length >= 2) {
        e.preventDefault();
        void dispatch({ type: 'GROUP_NODES', node_ids: selectedIds, name: 'Group' });
        return;
      }
      if (mod && key === 'r' && selectedIds.length === 1) {
        e.preventDefault();
        setUiMinimized(false);
        setNavTab('layers');
        setSidebarOpen(true);
        setRenamingNodeId(selectedIds[0]);
        return;
      }
      if (mod && e.key === 'Enter') {
        e.preventDefault();
        setPlayingPrototype(true);
        return;
      }
      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }
      if (e.shiftKey && e.key === '!') {
        e.preventDefault();
        handleFitCanvas();
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length > 0) {
        e.preventDefault();
        void dispatch({ type: 'DELETE_NODES', node_ids: selectedIds }).then(() => setSelectedIds([]));
        return;
      }
      if (!mod && e.key === ']' && selectedIds.length === 1) {
        void dispatch({ type: 'REORDER_NODE', node_id: selectedIds[0], direction: 'BRING_FORWARD' });
        return;
      }
      if (!mod && e.key === '[' && selectedIds.length === 1) {
        void dispatch({ type: 'REORDER_NODE', node_id: selectedIds[0], direction: 'SEND_BACKWARD' });
        return;
      }

      const matchedTool = matchToolShortcut(e);
      if (matchedTool) {
        setTool(matchedTool);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    activePage,
    dispatch,
    handleCopy,
    handleFitCanvas,
    handleModeChange,
    handlePaste,
    handleRedo,
    handleUndo,
    mode,
    selectedIds,
  ]);

  const startResizeDrag = (which: 'left' | 'right', startX: number) => {
    const orig = which === 'left' ? sidebarWidth : inspectorWidth;
    const onMove = (ev: MouseEvent) => {
      const delta = ev.clientX - startX;
      if (which === 'left') {
        setSidebarWidth(Math.max(196, Math.min(380, orig + delta)));
      } else {
        setInspectorWidth(Math.max(220, Math.min(400, orig - delta)));
      }
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const quickActions: QuickActionItem[] = React.useMemo(
    () => [
      { id: 'act-files', label: 'Open File Browser & Templates...', category: 'File', run: () => setFileBrowserTab('files') },
      { id: 'act-history', label: 'Open Version History...', category: 'File', run: () => setFileBrowserTab('history') },
      { id: 'act-vars', label: 'Open Variables Manager...', category: 'Tokens', run: () => setVariablesModalOpen(true) },
      { id: 'act-fit', label: 'Zoom to fit canvas', shortcut: 'Shift+1', category: 'View', run: handleFitCanvas },
      {
        id: 'act-100',
        label: 'Zoom to 100%',
        shortcut: 'Ctrl+0',
        category: 'View',
        run: () => setViewport((v) => ({ ...v, zoom: 1 })),
      },
      {
        id: 'act-rulers',
        label: showRulers ? 'Hide Rulers' : 'Show Rulers',
        shortcut: 'Shift+R',
        category: 'View',
        run: () => setShowRulers((v) => !v),
      },
      {
        id: 'act-theme',
        label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`,
        category: 'View',
        run: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
      },
      {
        id: 'act-labels',
        label: 'Toggle property labels',
        category: 'View',
        run: () => setPropertyLabels((v) => !v),
      },
      {
        id: 'act-minimize',
        label: uiMinimized ? 'Restore UI panels' : 'Minimize UI panels',
        shortcut: 'Ctrl+\\',
        category: 'View',
        run: () => setUiMinimized((v) => !v),
      },
      {
        id: 'act-dev',
        label: mode === 'dev' ? 'Exit Dev Mode' : 'Enter Dev Mode',
        shortcut: 'Shift+D',
        category: 'Mode',
        run: () => handleModeChange(mode === 'dev' ? 'design' : 'dev'),
      },
      {
        id: 'act-proto',
        label: 'Play Prototype',
        shortcut: 'Ctrl+Enter',
        category: 'Mode',
        run: () => setPlayingPrototype(true),
      },
      {
        id: 'act-image',
        label: 'Place image from disk...',
        category: 'Insert',
        run: () => void handleInsertImage(),
      },
      {
        id: 'act-svg',
        label: 'Export page as SVG...',
        category: 'Export',
        run: () => void bridge?.exportSvgDialog(),
      },
      {
        id: 'act-png',
        label: 'Export viewport as PNG...',
        category: 'Export',
        run: () => void handleExportPng(),
      },
      {
        id: 'act-tokens',
        label: 'Export W3C Design Tokens JSON...',
        category: 'Export',
        run: () => void bridge?.exportTokensDialog(),
      },
      {
        id: 'act-plugins',
        label: 'Open Plugins & MCP Inspector',
        shortcut: 'Alt+3',
        category: 'Tools',
        run: () => {
          setUiMinimized(false);
          setNavTab('plugins');
          setSidebarOpen(true);
        },
      },
    ],
    [bridge, handleExportPng, handleFitCanvas, handleInsertImage, handleModeChange, mode, showRulers, theme, uiMinimized],
  );

  if (error) {
    return (
      <div style={{ padding: 32, color: 'var(--text-primary)', fontFamily: 'var(--font-ui)' }}>
        <h2>MIN-FIGMA Desktop Runtime Required</h2>
        <p style={{ color: 'var(--text-secondary)' }}>{error}</p>
      </div>
    );
  }

  if (!state || !activePage) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', height: '100%', color: 'var(--text-secondary)' }}>
        Loading MIN-FIGMA Studio...
      </div>
    );
  }

  const selectedNodes = selectedIds
    .map((id) => activePage.nodes[id])
    .filter((n): n is NonNullable<typeof n> => Boolean(n));

  const showLeftChrome = !uiMinimized;
  const showRightInspector = !uiMinimized ? inspectorOpen : selectedNodes.length > 0;
  const hasClipboard = Boolean(clipboardBundle) || clipboardNodes.length > 0;

  return (
    <div className="studio-shell">
      {showLeftChrome && (
        <NavRail
          activeTab={navTab}
          sidebarOpen={sidebarOpen}
          showLabels
          theme={theme}
          commentCount={(activePage.comments ?? []).filter((c) => !c.resolved).length}
          dirty={state.dirty}
          onSelectTab={(tab) => {
            if (sidebarOpen && navTab === tab) {
              setSidebarOpen(false);
            } else {
              setNavTab(tab);
              setSidebarOpen(true);
            }
          }}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          onOpenQuickActions={() => setQuickActionsOpen(true)}
          onNewBlank={() =>
            void bridge?.newBlank('Untitled').then(async (s) => {
              setState(s);
              await syncAssets();
              setSelectedIds([]);
              setViewport({ x: -40, y: -40, zoom: 1 });
            })
          }
          onNewStarter={() =>
            void bridge?.newStarter().then(async (s) => {
              setState(s);
              await syncAssets();
              setSelectedIds([]);
              setViewport({ x: -24, y: -22, zoom: 0.62 });
            })
          }
          onOpenFile={() =>
            void bridge?.openDialog().then(async (s) => {
              if (s) {
                setState(s);
                await syncAssets();
                setSelectedIds([]);
              }
            })
          }
          onOpenFileBrowser={(tab = 'files') => setFileBrowserTab(tab)}
          onSave={(saveAs = false) => void handleSave(saveAs)}
          onExportSvg={() => void bridge?.exportSvgDialog()}
          onExportPng={() => void handleExportPng()}
          onExportTokens={() => void bridge?.exportTokensDialog()}
          onToggleRulers={() => setShowRulers((v) => !v)}
          onMinimizeUi={() => setUiMinimized(true)}
        />
      )}

      {showLeftChrome && sidebarOpen && (
        <>
          <div style={{ width: sidebarWidth, display: 'flex', flexShrink: 0, minHeight: 0 }}>
            <LeftSidebar
              activeTab={navTab}
              document={{ ...state.document, assets: assetsCache }}
              page={activePage}
              filePath={state.filePath}
              stats={state.stats}
              dirty={state.dirty}
              canUndo={canUndo}
              canRedo={canRedo}
              selectedIds={selectedIds}
              renamingNodeId={renamingNodeId}
              onRenameDoc={(name) => void dispatch({ type: 'RENAME_DOCUMENT', name })}
              onUndo={() => void handleUndo()}
              onRedo={() => void handleRedo()}
              onSave={(saveAs = false) => void handleSave(saveAs)}
              onOpenFileBrowser={(tab = 'files') => setFileBrowserTab(tab)}
              onOpenVariablesModal={() => setVariablesModalOpen(true)}
              onExportSvg={() => void bridge?.exportSvgDialog()}
              onExportPng={() => void handleExportPng()}
              onExportTokens={() => void bridge?.exportTokensDialog()}
              onMinimizeUi={() => setUiMinimized(true)}
              onStartRename={(id) => setRenamingNodeId(id)}
              onFinishRename={() => setRenamingNodeId(null)}
              onRenameNode={(node_id, name) =>
                void dispatch({ type: 'UPDATE_NODE', node_id, patch: { name }, record_history: true })
              }
              onReparentNode={(node_id, new_parent_id, index) =>
                void dispatch({
                  type: 'REPARENT_KEEPING_WORLD',
                  node_id,
                  new_parent_id,
                  index: index ?? null,
                })
              }
              onSelect={setSelectedIds}
              onContextMenuNode={(e, nodeId) => {
                e.preventDefault();
                const targets = selectedIds.includes(nodeId) ? selectedIds : [nodeId];
                setSelectedIds(targets);
                setContextMenu({ x: e.clientX, y: e.clientY, targetIds: targets });
              }}
              onSelectPage={(page_id) => {
                setSelectedIds([]);
                void dispatch({ type: 'SET_ACTIVE_PAGE', page_id });
              }}
              onAddPage={() =>
                void dispatch({ type: 'ADD_PAGE', name: `Page ${state.document.pages.length + 1}` })
              }
              onDeletePage={(page_id) => void dispatch({ type: 'DELETE_PAGE', page_id })}
              onRenamePage={(page_id, name) => void dispatch({ type: 'RENAME_PAGE', page_id, name })}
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
                  x: Math.round(viewport.x + 220),
                  y: Math.round(viewport.y + 180),
                })
              }
              onDeleteStyle={(style_id) => void dispatch({ type: 'DELETE_SHARED_STYLE', style_id })}
              onInsertImage={() => void handleInsertImage()}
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
              onDeleteVariable={(collection_id, variable_id) =>
                void dispatch({ type: 'DELETE_VARIABLE', collection_id, variable_id })
              }
              onValidatePluginManifest={(raw) => bridge!.validatePluginManifest(raw)}
              onDispatch={dispatch}
              onReplyComment={(thread_id, text) =>
                void dispatch({ type: 'REPLY_COMMENT', thread_id, text })
              }
              onResolveComment={(thread_id, resolved) =>
                void dispatch({ type: 'RESOLVE_COMMENT', thread_id, resolved })
              }
              onDeleteComment={(thread_id) =>
                void dispatch({ type: 'DELETE_COMMENT', thread_id })
              }
              onFocusCoords={(wx, wy) =>
                setViewport((v) => ({
                  ...v,
                  x: wx - 360 / v.zoom,
                  y: wy - 260 / v.zoom,
                }))
              }
            />
          </div>
          <div
            className="resize-handle-v"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize left sidebar"
            onMouseDown={(e) => startResizeDrag('left', e.clientX)}
          />
        </>
      )}

      {/* Region C: Central Full-Height Infinite Canvas */}
      <div style={{ position: 'relative', flex: 1, display: 'flex', minWidth: 0, minHeight: 0 }}>
        <CanvasStage
          page={activePage}
          assets={assetsCache}
          revision={state.revision}
          tool={tool}
          inspectorTab={inspectorTab}
          selectedIds={selectedIds}
          viewport={viewport}
          showRulers={showRulers}
          theme={theme}
          onViewportChange={setViewport}
          onCursorWorldChange={setCursorWorld}
          onRenderStatsChange={setRenderStats}
          onSelect={setSelectedIds}
          onToolComplete={() => setTool('select')}
          onContextMenuCanvas={(e, hitId) => {
            const targets = hitId
              ? selectedIds.includes(hitId)
                ? selectedIds
                : [hitId]
              : [];
            if (hitId && !selectedIds.includes(hitId)) {
              setSelectedIds([hitId]);
            }
            setContextMenu({ x: e.clientX, y: e.clientY, targetIds: targets });
          }}
          onAddComment={(wx, wy, text) =>
            void dispatch({
              type: 'ADD_COMMENT',
              x: Math.round(wx),
              y: Math.round(wy),
              node_id: selectedIds[0] ?? null,
              text,
            })
          }
          onDispatch={dispatch}
          onCheckpoint={async () => {
            await bridge?.pushCheckpoint();
          }}
          hitTest={async (wx, wy) => (bridge ? bridge.hitTest(wx, wy) : null)}
          hitTestEx={
            bridge?.hitTestEx
              ? async (wx, wy, deep, scope) => bridge.hitTestEx!(wx, wy, deep, scope)
              : undefined
          }
          hitTestBox={async (x, y, w, h) => (bridge ? bridge.hitTestBox(x, y, w, h) : [])}
          findDropContainer={
            bridge?.findDropContainer
              ? async (wx, wy, exc) => bridge.findDropContainer!(wx, wy, exc)
              : undefined
          }
          computeSnap={async (nid, x, y) =>
            bridge ? bridge.computeSnap(nid, x, y) : { dx: 0, dy: 0, guides: [] }
          }
          renderScene={async (x, y, w, h, z): Promise<RenderScene> =>
            bridge!.renderScene(x, y, w, h, z)
          }
          canvasElementRef={canvasElementRef}
        />

        {uiMinimized && (
          <div className="restore-ui-pill">
            <button
              type="button"
              className="icon-btn subtle"
              title="Restore UI (Ctrl+\)"
              onClick={() => setUiMinimized(false)}
            >
              <PanelLeftOpen size={13} />
              <span>Show UI</span>
            </button>
          </div>
        )}

        {saveNotice && (
          <div className="canvas-banner" style={{ top: 12 }}>
            <span style={{ color: 'var(--success)', fontWeight: 600 }}>{saveNotice}</span>
          </div>
        )}

        {hasRecovery && (
          <div className="canvas-banner" style={{ top: 12 }}>
            <span>Autosaved recovery snapshot found from an earlier session.</span>
            <button
              type="button"
              className="icon-btn primary"
              onClick={() => {
                void bridge?.restoreRecovery().then(async (s) => {
                  if (s) {
                    setState(s);
                    await syncAssets();
                  }
                  setHasRecovery(false);
                });
              }}
            >
              Restore
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => {
                void bridge?.discardRecovery().then(() => setHasRecovery(false));
              }}
            >
              Discard
            </button>
          </div>
        )}

        <div className="canvas-hud-pill hide-compact" style={{ top: showRulers ? 28 : 10 }}>
          <span>
            X:{cursorWorld.x} Y:{cursorWorld.y}
          </span>
          {renderStats && (
            <span>
              · {renderStats.drawn}/{renderStats.total}
            </span>
          )}
          {metrics && <span>· {metrics.rssMb} MB</span>}
        </div>

        <BottomToolbar
          tool={tool}
          mode={mode}
          selectionCount={selectedIds.length}
          onSetTool={setTool}
          onSetMode={handleModeChange}
          onInsertImage={() => void handleInsertImage()}
          onOpenQuickActions={() => setQuickActionsOpen(true)}
          onGroup={() => void dispatch({ type: 'GROUP_NODES', node_ids: selectedIds, name: 'Group' })}
          onBoolean={(op) => void dispatch({ type: 'BOOLEAN_COMBINE', node_ids: selectedIds, op })}
        />
      </div>

      {/* Region D: Right Properties Sidebar */}
      {showRightInspector && (
        <>
          <div
            className="resize-handle-v"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize right sidebar"
            onMouseDown={(e) => startResizeDrag('right', e.clientX)}
          />
          <div style={{ width: inspectorWidth, display: 'flex', flexShrink: 0, minHeight: 0 }}>
            <RightInspector
              mode={mode}
              tool={tool}
              inspectorTab={inspectorTab}
              onSetInspectorTab={(tab) => {
                setInspectorTab(tab);
                if (tab !== 'dev' && mode === 'dev') setMode('design');
              }}
              onToggleDevMode={() => handleModeChange(mode === 'dev' ? 'design' : 'dev')}
              document={state.document}
              page={activePage}
              selectedNodes={selectedNodes}
              inspection={inspection}
              tokensJson={tokensJson}
              zoom={viewport.zoom}
              propertyLabels={propertyLabels}
              showRulers={showRulers}
              onTogglePropertyLabels={() => setPropertyLabels((v) => !v)}
              onToggleRulers={() => setShowRulers((v) => !v)}
              onZoomIn={() => setViewport((v) => ({ ...v, zoom: Math.min(8, v.zoom * 1.2) }))}
              onZoomOut={() => setViewport((v) => ({ ...v, zoom: Math.max(0.1, v.zoom / 1.2) }))}
              onZoom100={() => setViewport((v) => ({ ...v, zoom: 1 }))}
              onFitCanvas={handleFitCanvas}
              onPatchNode={(node_id, patch) =>
                void dispatch({ type: 'UPDATE_NODE', node_id, patch, record_history: true })
              }
              onBatchPatchNodes={(updates) =>
                void dispatch({ type: 'BATCH_UPDATE_NODES', updates, record_history: true })
              }
              onDispatch={dispatch}
              onSetPageBackground={(hex) =>
                void dispatch({ type: 'SET_PAGE_BACKGROUND', color: hexToColor(hex) })
              }
              onAlign={(align) => void dispatch({ type: 'ALIGN_NODES', node_ids: selectedIds, align })}
              onAlignToParent={(node_id, align) =>
                void dispatch({ type: 'ALIGN_TO_PARENT', node_id, align })
              }
              onDistribute={(axis) =>
                void dispatch({ type: 'DISTRIBUTE_NODES', node_ids: selectedIds, axis })
              }
              onMakeComponent={(node_id) => void dispatch({ type: 'CREATE_COMPONENT', node_id })}
              onOpenVariablesModal={() => setVariablesModalOpen(true)}
              onSaveAs={() => void handleSave(true)}
              onExportSvg={() => void bridge?.exportSvgDialog()}
              onExportNodeSvg={(nodeId, name) =>
                void bridge?.exportNodeSvgDialog?.(nodeId, name)
              }
              onExportPng={() => void handleExportPng()}
              onExportTokens={() => void bridge?.exportTokensDialog()}
              onPlayPrototype={() => setPlayingPrototype(true)}
              onPresentSlides={() => setPresentingSlides(true)}
              onInsertPresetFrame={(name, w, h) => {
                void dispatch({
                  type: 'CREATE_NODE',
                  parent_id: null,
                  node: {
                    id: `node_${Math.random().toString(36).slice(2, 12)}`,
                    name,
                    kind: 'FRAME',
                    parent_id: null,
                    children: [],
                    x: Math.round(viewport.x + 120),
                    y: Math.round(viewport.y + 80),
                    width: w,
                    height: h,
                    rotation_deg: 0,
                    flip_x: false,
                    flip_y: false,
                    aspect_ratio_locked: false,
                    visible: true,
                    locked: false,
                    opacity: 1,
                    blend_mode: 'NORMAL',
                    clip_content: true,
                    fills: [{ type: 'SOLID', color: { r: 0.161, g: 0.165, b: 0.208, a: 1 }, visible: true }],
                    strokes: [],
                    effects: [],
                    corner_radii: { top_left: 0, top_right: 0, bottom_right: 0, bottom_left: 0 },
                    constraints: { horizontal: 'MIN', vertical: 'MIN' },
                    auto_layout: {
                      mode: 'NONE',
                      padding_top: 16,
                      padding_right: 16,
                      padding_bottom: 16,
                      padding_left: 16,
                      item_spacing: 12,
                      counter_axis_spacing: 12,
                      primary_align: 'MIN',
                      counter_align: 'MIN',
                      primary_sizing: 'FIXED',
                      counter_sizing: 'FIXED',
                      wrap: false,
                      grid_columns: 2,
                    },
                    child_layout: { sizing_horizontal: 'FIXED', sizing_vertical: 'FIXED', positioning: 'AUTO' },
                    text: null,
                    text_style: null,
                    text_auto_resize: 'FIXED',
                    text_decoration: 'NONE',
                    image_scale_mode: 'FILL',
                    vector_network: null,
                    polygon_sides: 3,
                    star_inner_ratio: 0.45,
                    component_id: null,
                    variant_properties: {},
                    bound_variables: {},
                    applied_styles: {},
                    interactions: [],
                    dev: { ready_for_dev: false, notes: '', links: [] },
                  },
                });
                setTool('select');
              }}
            />
          </div>
        </>
      )}

      {contextMenu && (
        <ContextMenu
          menu={contextMenu}
          nodes={activePage.nodes}
          hasClipboard={hasClipboard}
          onClose={() => setContextMenu(null)}
          onCopy={() => void handleCopy()}
          onPaste={() => void handlePaste()}
          onDuplicate={() =>
            void dispatch({ type: 'DUPLICATE_NODES', node_ids: contextMenu.targetIds })
          }
          onDelete={() =>
            void dispatch({ type: 'DELETE_NODES', node_ids: contextMenu.targetIds }).then(() =>
              setSelectedIds([]),
            )
          }
          onGroup={() =>
            void dispatch({ type: 'GROUP_NODES', node_ids: contextMenu.targetIds, name: 'Group' })
          }
          onUngroup={(group_id) => void dispatch({ type: 'UNGROUP_NODE', group_id })}
          onAddAutoLayout={() =>
            void dispatch({ type: 'WRAP_IN_AUTO_LAYOUT', node_ids: contextMenu.targetIds })
          }
          onRename={(id) => {
            setUiMinimized(false);
            setNavTab('layers');
            setSidebarOpen(true);
            setRenamingNodeId(id);
          }}
          onToggleLock={(node_id, locked) =>
            void dispatch({ type: 'UPDATE_NODE', node_id, patch: { locked }, record_history: true })
          }
          onToggleVisible={(node_id, visible) =>
            void dispatch({ type: 'UPDATE_NODE', node_id, patch: { visible }, record_history: true })
          }
          onReorder={(node_id, direction) =>
            void dispatch({ type: 'REORDER_NODE', node_id, direction })
          }
          onCreateComponent={(node_id) => void dispatch({ type: 'CREATE_COMPONENT', node_id })}
        />
      )}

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

      {shortcutsOpen && <ShortcutsModal onClose={() => setShortcutsOpen(false)} />}

      {quickActionsOpen && (
        <QuickActionsModal actions={quickActions} onClose={() => setQuickActionsOpen(false)} />
      )}

      {variablesModalOpen && (
        <VariablesModal
          collections={state.document.collections}
          onDispatch={dispatch}
          onClose={() => setVariablesModalOpen(false)}
        />
      )}

      {fileBrowserTab && (
        <FileBrowserModal
          initialTab={fileBrowserTab}
          currentFilePath={state.filePath}
          documentName={state.document.name}
          versions={state.document.versions ?? []}
          recentFiles={recentFiles}
          onNewBlank={() =>
            void bridge?.newBlank('Untitled').then(async (s) => {
              setState(s);
              await syncAssets();
              setSelectedIds([]);
              setViewport({ x: -40, y: -40, zoom: 1 });
            })
          }
          onNewStarter={() =>
            void bridge?.newStarter().then(async (s) => {
              setState(s);
              await syncAssets();
              setSelectedIds([]);
              setViewport({ x: -24, y: -22, zoom: 0.62 });
            })
          }
          onOpenDialog={() =>
            void bridge?.openDialog().then(async (s) => {
              if (s) {
                setState(s);
                await syncAssets();
                setSelectedIds([]);
              }
            })
          }
          onOpenRecent={(filePath) =>
            void bridge?.openPath?.(filePath).then(async (s) => {
              if (s) {
                setState(s);
                await syncAssets();
                setSelectedIds([]);
              }
            })
          }
          onCreateSnapshot={(label) =>
            void dispatch({
              type: 'CREATE_VERSION_SNAPSHOT',
              label,
              created_at: new Date().toISOString(),
            })
          }
          onRestoreSnapshot={(version_id) =>
            void dispatch({ type: 'RESTORE_VERSION_SNAPSHOT', version_id })
          }
          onDeleteSnapshot={(version_id) =>
            void dispatch({ type: 'DELETE_VERSION_SNAPSHOT', version_id })
          }
          onClose={() => setFileBrowserTab(null)}
        />
      )}
    </div>
  );
};
