import React from 'react';
import {
  AssetEntry,
  InspectorTab,
  Page,
  RenderCommand,
  RenderScene,
  ResolvedPaint,
  SnapGuide,
  StudioNode,
  ToolKind,
} from '../types/studio';

export interface ViewportState {
  x: number;
  y: number;
  zoom: number;
}

interface CanvasStageProps {
  page: Page;
  assets: Record<string, AssetEntry>;
  revision: number;
  tool: ToolKind;
  inspectorTab: InspectorTab;
  selectedIds: string[];
  viewport: ViewportState;
  onViewportChange: (vp: ViewportState) => void;
  onCursorWorldChange: (pt: { x: number; y: number }) => void;
  onRenderStatsChange: (stats: { drawn: number; total: number }) => void;
  onSelect: (ids: string[]) => void;
  onToolComplete: () => void;
  onContextMenuCanvas: (e: React.MouseEvent, hitId: string | null) => void;
  onAddComment: (wx: number, wy: number, text: string) => void;
  onDispatch: (cmd: unknown) => Promise<void>;
  onCheckpoint: () => Promise<void>;
  hitTest: (wx: number, wy: number) => Promise<string | null>;
  hitTestBox: (x: number, y: number, w: number, h: number) => Promise<string[]>;
  computeSnap: (nodeId: string, x: number, y: number) => Promise<{ dx: number; dy: number; guides: SnapGuide[] }>;
  renderScene: (x: number, y: number, w: number, h: number, zoom: number) => Promise<RenderScene>;
  canvasElementRef?: React.RefObject<HTMLCanvasElement | null>;
}

type DragInteraction =
  | { kind: 'pan'; startClientX: number; startClientY: number; startVpX: number; startVpY: number }
  | { kind: 'marquee'; startWx: number; startWy: number; curWx: number; curWy: number }
  | {
      kind: 'move';
      nodeId: string;
      startWx: number;
      startWy: number;
      origX: number;
      origY: number;
      lastX: number;
      lastY: number;
    }
  | {
      kind: 'resize';
      nodeId: string;
      handle: string;
      startWx: number;
      startWy: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
    }
  | { kind: 'create'; tool: ToolKind; startWx: number; startWy: number; curWx: number; curWy: number }
  | { kind: 'pencil'; points: Array<[number, number]> };

export const CanvasStage: React.FC<CanvasStageProps> = ({
  page,
  assets,
  revision,
  tool,
  inspectorTab,
  selectedIds,
  viewport,
  onViewportChange,
  onCursorWorldChange,
  onRenderStatsChange,
  onSelect,
  onToolComplete,
  onContextMenuCanvas,
  onAddComment,
  onDispatch,
  onCheckpoint,
  hitTest,
  hitTestBox,
  computeSnap,
  renderScene,
  canvasElementRef,
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const internalCanvasRef = React.useRef<HTMLCanvasElement>(null);
  const canvasRef = canvasElementRef ?? internalCanvasRef;
  const imageCacheRef = React.useRef<Map<string, HTMLImageElement>>(new Map());

  const [size, setSize] = React.useState({ width: 900, height: 700 });
  const [scene, setScene] = React.useState<RenderScene | null>(null);
  const [guides, setGuides] = React.useState<SnapGuide[]>([]);
  const [cursorWorld, setCursorWorld] = React.useState({ x: 0, y: 0 });
  const [spacePressed, setSpacePressed] = React.useState(false);
  const [penPoints, setPenPoints] = React.useState<Array<[number, number]>>([]);
  const [pencilPreview, setPencilPreview] = React.useState<Array<[number, number]>>([]);
  const [editingTextId, setEditingTextId] = React.useState<string | null>(null);
  const [editingTextVal, setEditingTextVal] = React.useState('');
  const [commentDraft, setCommentDraft] = React.useState<{ wx: number; wy: number; text: string } | null>(null);
  const [imageTick, setImageTick] = React.useState(0);

  const dragRef = React.useRef<DragInteraction | null>(null);
  const [marqueeRect, setMarqueeRect] = React.useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [draftBox, setDraftBox] = React.useState<{ x: number; y: number; w: number; h: number } | null>(null);

  // Preload image assets into HTMLImageElement cache
  React.useEffect(() => {
    for (const [id, entry] of Object.entries(assets)) {
      if (!imageCacheRef.current.has(id)) {
        const img = new Image();
        img.onload = () => setImageTick((t) => t + 1);
        img.src = `data:${entry.mime_type};base64,${entry.data_base64}`;
        imageCacheRef.current.set(id, img);
      }
    }
  }, [assets]);

  // Resize observer for HiDPI canvas
  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0].contentRect;
      setSize({
        width: Math.max(100, Math.floor(rect.width)),
        height: Math.max(100, Math.floor(rect.height)),
      });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Space key pan + Pen Enter/Escape
  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (e.code === 'Space' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        setSpacePressed(true);
      }
      if (e.key === 'Enter' && tool === 'pen' && penPoints.length >= 2) {
        void commitPenPath(false);
      }
      if (e.key === 'Escape') {
        if (tool === 'pen') setPenPoints([]);
        if (commentDraft) setCommentDraft(null);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  });

  // Fetch Rust-compiled culled display list ONLY when revision or viewport changes (0% idle CPU)
  React.useEffect(() => {
    let active = true;
    void renderScene(viewport.x, viewport.y, size.width, size.height, viewport.zoom).then((nextScene) => {
      if (active) {
        setScene(nextScene);
        onRenderStatsChange({
          drawn: nextScene.stats.drawn_nodes,
          total: nextScene.stats.total_nodes,
        });
      }
    });
    return () => {
      active = false;
    };
  }, [revision, viewport.x, viewport.y, viewport.zoom, size.width, size.height, renderScene, onRenderStatsChange]);

  const screenToWorld = (clientX: number, clientY: number): [number, number] => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return [0, 0];
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return [viewport.x + sx / viewport.zoom, viewport.y + sy / viewport.zoom];
  };

  // On-demand Canvas 2D draw pass
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !scene) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size.width * dpr;
    canvas.height = size.height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = scene.background_css || '#171923';
    ctx.fillRect(0, 0, size.width, size.height);

    // Subtle canvas dot grid
    if (viewport.zoom >= 0.45) {
      const step = 32 * viewport.zoom;
      const offsetX = ((-viewport.x * viewport.zoom) % step + step) % step;
      const offsetY = ((-viewport.y * viewport.zoom) % step + step) % step;
      ctx.fillStyle = 'rgba(194, 195, 206, 0.08)';
      for (let gx = offsetX; gx < size.width; gx += step) {
        for (let gy = offsetY; gy < size.height; gy += step) {
          ctx.fillRect(gx, gy, 1.2, 1.2);
        }
      }
    }

    // World transform
    ctx.save();
    ctx.scale(viewport.zoom, viewport.zoom);
    ctx.translate(-viewport.x, -viewport.y);

    for (const cmd of scene.commands) {
      drawCommand(ctx, cmd, imageCacheRef.current);
    }

    // Prototype connection noodles in Prototype inspector tab
    if (inspectorTab === 'prototype') {
      for (const node of Object.values(page.nodes)) {
        if (!node.visible || node.interactions.length === 0) continue;
        const sx = getWorldX(page, node) + node.width;
        const sy = getWorldY(page, node) + node.height / 2;
        for (const inter of node.interactions) {
          if (inter.action.type === 'NAVIGATE' || inter.action.type === 'OPEN_OVERLAY') {
            const target = page.nodes[inter.action.target_frame_id];
            if (!target) continue;
            const ex = getWorldX(page, target);
            const ey = getWorldY(page, target) + Math.min(80, target.height / 2);
            ctx.save();
            ctx.strokeStyle = '#8B80FF';
            ctx.lineWidth = 2 / viewport.zoom;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.bezierCurveTo((sx + ex) / 2, sy, (sx + ex) / 2, ey, ex, ey);
            ctx.stroke();
            drawArrowHead(ctx, (sx + ex) / 2, ey, ex, ey, 9 / viewport.zoom);
            ctx.fillStyle = '#7668F2';
            ctx.beginPath();
            ctx.arc(sx, sy, 4.5 / viewport.zoom, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }
    }

    // Comment pins on canvas
    for (let i = 0; i < (page.comments ?? []).length; i += 1) {
      const cmt = page.comments![i];
      ctx.save();
      const r = 12 / viewport.zoom;
      ctx.fillStyle = cmt.resolved ? '#555766' : '#7668F2';
      ctx.strokeStyle = '#F4F4F7';
      ctx.lineWidth = 1.5 / viewport.zoom;
      ctx.beginPath();
      ctx.arc(cmt.x, cmt.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 ${10 / viewport.zoom}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), cmt.x, cmt.y);
      ctx.restore();
    }

    // Selection boxes & resize handles
    for (const sid of selectedIds) {
      const node = page.nodes[sid];
      if (!node) continue;
      const wx = getWorldX(page, node);
      const wy = getWorldY(page, node);
      const color =
        node.kind === 'COMPONENT' || node.kind === 'INSTANCE' ? '#A69EFF' : '#8B80FF';

      ctx.save();
      ctx.translate(wx + node.width / 2, wy + node.height / 2);
      ctx.rotate((node.rotation_deg * Math.PI) / 180);
      ctx.translate(-node.width / 2, -node.height / 2);

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5 / viewport.zoom;
      ctx.strokeRect(0, 0, node.width, node.height);

      if (selectedIds.length === 1 && !node.locked) {
        const hs = 7 / viewport.zoom;
        const pts: Array<[number, number]> = [
          [0, 0],
          [node.width / 2, 0],
          [node.width, 0],
          [node.width, node.height / 2],
          [node.width, node.height],
          [node.width / 2, node.height],
          [0, node.height],
          [0, node.height / 2],
        ];
        ctx.fillStyle = '#FFFFFF';
        for (const [hx, hy] of pts) {
          ctx.fillRect(hx - hs / 2, hy - hs / 2, hs, hs);
          ctx.strokeRect(hx - hs / 2, hy - hs / 2, hs, hs);
        }
      }
      ctx.restore();
    }

    // Snap guides
    for (const g of guides) {
      ctx.save();
      ctx.strokeStyle = '#E36B72';
      ctx.lineWidth = 1 / viewport.zoom;
      ctx.setLineDash([4 / viewport.zoom, 3 / viewport.zoom]);
      ctx.beginPath();
      if (g.vertical) {
        ctx.moveTo(g.position, g.start - 16);
        ctx.lineTo(g.position, g.end + 16);
      } else {
        ctx.moveTo(g.start - 16, g.position);
        ctx.lineTo(g.end + 16, g.position);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Pen tool preview
    if (penPoints.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#8B80FF';
      ctx.lineWidth = 1.8 / viewport.zoom;
      ctx.beginPath();
      ctx.moveTo(penPoints[0][0], penPoints[0][1]);
      for (let i = 1; i < penPoints.length; i += 1) {
        ctx.lineTo(penPoints[i][0], penPoints[i][1]);
      }
      ctx.lineTo(cursorWorld.x, cursorWorld.y);
      ctx.stroke();
      for (const [px, py] of penPoints) {
        ctx.fillStyle = '#F4F4F7';
        ctx.beginPath();
        ctx.arc(px, py, 4 / viewport.zoom, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Pencil freehand preview
    if (pencilPreview.length >= 2) {
      ctx.save();
      ctx.strokeStyle = '#8B80FF';
      ctx.lineWidth = 2.2 / viewport.zoom;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pencilPreview[0][0], pencilPreview[0][1]);
      for (let i = 1; i < pencilPreview.length; i += 1) {
        ctx.lineTo(pencilPreview[i][0], pencilPreview[i][1]);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Marquee selection box
    if (marqueeRect) {
      ctx.save();
      ctx.fillStyle = 'rgba(139, 128, 255, 0.14)';
      ctx.strokeStyle = '#8B80FF';
      ctx.lineWidth = 1 / viewport.zoom;
      ctx.fillRect(marqueeRect.x, marqueeRect.y, marqueeRect.w, marqueeRect.h);
      ctx.strokeRect(marqueeRect.x, marqueeRect.y, marqueeRect.w, marqueeRect.h);
      ctx.restore();
    }

    // Draft creation box
    if (draftBox) {
      ctx.save();
      ctx.fillStyle = 'rgba(118, 104, 242, 0.16)';
      ctx.strokeStyle = '#7668F2';
      ctx.lineWidth = 1.2 / viewport.zoom;
      ctx.fillRect(draftBox.x, draftBox.y, draftBox.w, draftBox.h);
      ctx.strokeRect(draftBox.x, draftBox.y, draftBox.w, draftBox.h);
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }, [
    scene,
    size,
    viewport,
    selectedIds,
    page,
    inspectorTab,
    guides,
    marqueeRect,
    draftBox,
    penPoints,
    pencilPreview,
    cursorWorld,
    imageTick,
    canvasRef,
  ]);

  const commitVectorPoints = async (points: Array<[number, number]>, closed: boolean, label: string) => {
    if (points.length < 2) return;
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const maxX = Math.max(...xs);
    const maxY = Math.max(...ys);

    const vertices = points.map(([x, y]) => ({
      x: x - minX,
      y: y - minY,
      stroke_cap: 'ROUND' as const,
    }));
    const segments: Array<{
      start: number;
      end: number;
      tangent_start: [number, number];
      tangent_end: [number, number];
    }> = [];
    for (let i = 0; i < vertices.length - 1; i += 1) {
      segments.push({ start: i, end: i + 1, tangent_start: [0, 0], tangent_end: [0, 0] });
    }
    if (closed && vertices.length >= 3) {
      segments.push({ start: vertices.length - 1, end: 0, tangent_start: [0, 0], tangent_end: [0, 0] });
    }

    const regions =
      closed && vertices.length >= 3
        ? [{ loops: [vertices.map((_, i) => i)], winding_rule: 'NON_ZERO' as const }]
        : [];
    const node = makeDefaultNode(
      'VECTOR',
      label,
      Math.round(minX),
      Math.round(minY),
      Math.max(10, Math.round(maxX - minX)),
      Math.max(10, Math.round(maxY - minY)),
    );
    node.vector_network = { vertices, segments, regions };
    if (!closed) node.fills = [];
    node.strokes = [
      {
        paint: { type: 'SOLID', color: { r: 0.957, g: 0.957, b: 0.969, a: 1 }, visible: true },
        weight: 2.5,
        align: 'CENTER',
        cap: 'ROUND',
        join: 'ROUND',
        dash_pattern: [],
        visible: true,
      },
    ];
    await onDispatch({ type: 'CREATE_NODE', node, parent_id: null });
  };

  const commitPenPath = async (closed: boolean) => {
    await commitVectorPoints(penPoints, closed, 'Vector Path');
    setPenPoints([]);
    onToolComplete();
  };

  const detectResizeHandle = (wx: number, wy: number): string | null => {
    if (selectedIds.length !== 1) return null;
    const node = page.nodes[selectedIds[0]];
    if (!node || node.locked) return null;
    const nx = getWorldX(page, node);
    const ny = getWorldY(page, node);
    const tol = 8 / viewport.zoom;
    const handles: Array<[string, number, number]> = [
      ['nw', nx, ny],
      ['n', nx + node.width / 2, ny],
      ['ne', nx + node.width, ny],
      ['e', nx + node.width, ny + node.height / 2],
      ['se', nx + node.width, ny + node.height],
      ['s', nx + node.width / 2, ny + node.height],
      ['sw', nx, ny + node.height],
      ['w', nx, ny + node.height / 2],
    ];
    for (const [name, hx, hy] of handles) {
      if (Math.abs(wx - hx) <= tol && Math.abs(wy - hy) <= tol) return name;
    }
    return null;
  };

  const handlePointerDown = async (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 2) return;
    const [wx, wy] = screenToWorld(e.clientX, e.clientY);

    if (e.button === 1 || spacePressed || tool === 'hand') {
      dragRef.current = {
        kind: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startVpX: viewport.x,
        startVpY: viewport.y,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (tool === 'comment') {
      setCommentDraft({ wx, wy, text: '' });
      return;
    }

    if (tool === 'pen') {
      if (penPoints.length >= 3) {
        const [fx, fy] = penPoints[0];
        if (Math.hypot(wx - fx, wy - fy) < 10 / viewport.zoom) {
          await commitPenPath(true);
          return;
        }
      }
      setPenPoints((prev) => [...prev, [wx, wy]]);
      return;
    }

    if (tool === 'pencil') {
      dragRef.current = { kind: 'pencil', points: [[wx, wy]] };
      setPencilPreview([[wx, wy]]);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (tool !== 'select') {
      dragRef.current = { kind: 'create', tool, startWx: wx, startWy: wy, curWx: wx, curWy: wy };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    const handle = detectResizeHandle(wx, wy);
    if (handle && selectedIds.length === 1) {
      const node = page.nodes[selectedIds[0]];
      await onCheckpoint();
      dragRef.current = {
        kind: 'resize',
        nodeId: node.id,
        handle,
        startWx: wx,
        startWy: wy,
        origX: node.x,
        origY: node.y,
        origW: node.width,
        origH: node.height,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    const hitId = await hitTest(wx, wy);
    if (hitId) {
      const node = page.nodes[hitId];
      const nextSelection = e.shiftKey
        ? selectedIds.includes(hitId)
          ? selectedIds
          : [...selectedIds, hitId]
        : [hitId];
      onSelect(nextSelection);
      if (node && !node.locked) {
        await onCheckpoint();
        dragRef.current = {
          kind: 'move',
          nodeId: hitId,
          startWx: wx,
          startWy: wy,
          origX: node.x,
          origY: node.y,
          lastX: node.x,
          lastY: node.y,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    } else {
      onSelect([]);
      dragRef.current = { kind: 'marquee', startWx: wx, startWy: wy, curWx: wx, curWy: wy };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = async (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [wx, wy] = screenToWorld(e.clientX, e.clientY);
    const rounded = { x: Math.round(wx), y: Math.round(wy) };
    setCursorWorld(rounded);
    onCursorWorldChange(rounded);

    const d = dragRef.current;
    if (!d) return;

    if (d.kind === 'pan') {
      const dx = (e.clientX - d.startClientX) / viewport.zoom;
      const dy = (e.clientY - d.startClientY) / viewport.zoom;
      onViewportChange({ ...viewport, x: d.startVpX - dx, y: d.startVpY - dy });
    } else if (d.kind === 'marquee') {
      d.curWx = wx;
      d.curWy = wy;
      setMarqueeRect({
        x: Math.min(d.startWx, wx),
        y: Math.min(d.startWy, wy),
        w: Math.abs(wx - d.startWx),
        h: Math.abs(wy - d.startWy),
      });
    } else if (d.kind === 'pencil') {
      const last = d.points[d.points.length - 1];
      if (Math.hypot(wx - last[0], wy - last[1]) >= 3 / viewport.zoom) {
        d.points.push([wx, wy]);
        setPencilPreview([...d.points]);
      }
    } else if (d.kind === 'create') {
      d.curWx = wx;
      d.curWy = wy;
      setDraftBox({
        x: Math.min(d.startWx, wx),
        y: Math.min(d.startWy, wy),
        w: Math.abs(wx - d.startWx),
        h: Math.abs(wy - d.startWy),
      });
    } else if (d.kind === 'move') {
      const rawX = d.origX + (wx - d.startWx);
      const rawY = d.origY + (wy - d.startWy);
      const snap = await computeSnap(d.nodeId, rawX, rawY);
      const nx = Math.round((rawX + snap.dx) * 10) / 10;
      const ny = Math.round((rawY + snap.dy) * 10) / 10;
      setGuides(snap.guides);
      if (Math.abs(nx - d.lastX) > 0.05 || Math.abs(ny - d.lastY) > 0.05) {
        d.lastX = nx;
        d.lastY = ny;
        await onDispatch({
          type: 'UPDATE_NODE',
          node_id: d.nodeId,
          patch: { x: nx, y: ny },
          record_history: false,
        });
      }
    } else if (d.kind === 'resize') {
      const dx = wx - d.startWx;
      const dy = wy - d.startWy;
      let nx = d.origX;
      let ny = d.origY;
      let nw = d.origW;
      let nh = d.origH;
      if (d.handle.includes('e')) nw = Math.max(8, d.origW + dx);
      if (d.handle.includes('s')) nh = Math.max(8, d.origH + dy);
      if (d.handle.includes('w')) {
        nw = Math.max(8, d.origW - dx);
        nx = d.origX + (d.origW - nw);
      }
      if (d.handle.includes('n')) {
        nh = Math.max(8, d.origH - dy);
        ny = d.origY + (d.origH - nh);
      }
      await onDispatch({
        type: 'UPDATE_NODE',
        node_id: d.nodeId,
        patch: { x: Math.round(nx), y: Math.round(ny), width: Math.round(nw), height: Math.round(nh) },
        record_history: false,
      });
    }
  };

  const handlePointerUp = async (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    setGuides([]);
    setMarqueeRect(null);
    setDraftBox(null);
    setPencilPreview([]);
    if (!d) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (d.kind === 'marquee') {
      const rx = Math.min(d.startWx, d.curWx);
      const ry = Math.min(d.startWy, d.curWy);
      const rw = Math.abs(d.curWx - d.startWx);
      const rh = Math.abs(d.curWy - d.startWy);
      if (rw > 4 || rh > 4) {
        const hits = await hitTestBox(rx, ry, rw, rh);
        onSelect(hits);
      }
    } else if (d.kind === 'pencil') {
      await commitVectorPoints(d.points, false, 'Freehand Stroke');
      onToolComplete();
    } else if (d.kind === 'create') {
      const x = Math.min(d.startWx, d.curWx);
      const y = Math.min(d.startWy, d.curWy);
      const w = Math.abs(d.curWx - d.startWx);
      const h = Math.abs(d.curWy - d.startWy);
      const defaultW =
        d.tool === 'slide'
          ? 960
          : d.tool === 'section'
            ? 560
            : d.tool === 'sticky'
              ? 200
              : d.tool === 'frame'
                ? 360
                : 160;
      const defaultH =
        d.tool === 'slide'
          ? 540
          : d.tool === 'section'
            ? 420
            : d.tool === 'sticky'
              ? 160
              : d.tool === 'frame'
                ? 280
                : 100;
      const finalW = w < 10 ? defaultW : Math.round(w);
      const finalH = h < 10 ? defaultH : Math.round(h);
      const kindMap: Record<string, StudioNode['kind']> = {
        frame: 'FRAME',
        section: 'SECTION',
        rectangle: 'RECTANGLE',
        ellipse: 'ELLIPSE',
        line: 'LINE',
        arrow: 'ARROW',
        polygon: 'POLYGON',
        star: 'STAR',
        text: 'TEXT',
        sticky: 'STICKY_NOTE',
        connector: 'CONNECTOR',
        slide: 'SLIDE',
      };
      const kind = kindMap[d.tool] || 'RECTANGLE';
      const node = makeDefaultNode(
        kind,
        `${kind.charAt(0)}${kind.slice(1).toLowerCase()}`,
        Math.round(x),
        Math.round(y),
        finalW,
        finalH,
      );
      await onDispatch({ type: 'CREATE_NODE', node, parent_id: null });
      onToolComplete();
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const wx = viewport.x + sx / viewport.zoom;
      const wy = viewport.y + sy / viewport.zoom;
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      const nextZoom = Math.min(8, Math.max(0.1, viewport.zoom * factor));
      onViewportChange({
        zoom: nextZoom,
        x: wx - sx / nextZoom,
        y: wy - sy / nextZoom,
      });
    } else {
      onViewportChange({
        ...viewport,
        x: viewport.x + e.deltaX / viewport.zoom,
        y: viewport.y + e.deltaY / viewport.zoom,
      });
    }
  };

  const handleDoubleClick = async (e: React.MouseEvent<HTMLCanvasElement>) => {
    const [wx, wy] = screenToWorld(e.clientX, e.clientY);
    const hitId = await hitTest(wx, wy);
    if (!hitId) return;
    const node = page.nodes[hitId];
    if (node && (node.kind === 'TEXT' || node.kind === 'STICKY_NOTE')) {
      setEditingTextId(node.id);
      setEditingTextVal(node.text || '');
    }
  };

  const handleContextMenu = async (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const [wx, wy] = screenToWorld(e.clientX, e.clientY);
    const hitId = await hitTest(wx, wy);
    onContextMenuCanvas(e, hitId);
  };

  const editingNode = editingTextId ? page.nodes[editingTextId] : null;

  return (
    <div ref={containerRef} className="canvas-stage">
      <canvas
        ref={canvasRef}
        className="canvas-element"
        style={{
          cursor: spacePressed || tool === 'hand' ? 'grab' : tool === 'select' ? 'default' : 'crosshair',
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        onDoubleClick={handleDoubleClick}
        onContextMenu={handleContextMenu}
      />

      {tool === 'pen' && (
        <div className="canvas-banner">
          <span>
            Pen Tool: Click canvas to place vertices ({penPoints.length} pts). Click start point or press Enter to finish.
          </span>
          {penPoints.length >= 2 && (
            <button type="button" className="icon-btn primary" onClick={() => void commitPenPath(false)}>
              Finish Path
            </button>
          )}
        </div>
      )}

      {commentDraft && (
        <div
          className="popover-menu"
          style={{
            position: 'absolute',
            left: Math.max(12, Math.min(size.width - 250, (commentDraft.wx - viewport.x) * viewport.zoom)),
            top: Math.max(12, Math.min(size.height - 140, (commentDraft.wy - viewport.y) * viewport.zoom)),
            width: 240,
            padding: 10,
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 6 }}>New Comment</div>
          <textarea
            autoFocus
            rows={3}
            className="field-textarea"
            placeholder="Write feedback..."
            value={commentDraft.text}
            onChange={(e) => setCommentDraft({ ...commentDraft, text: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && commentDraft.text.trim()) {
                e.preventDefault();
                onAddComment(commentDraft.wx, commentDraft.wy, commentDraft.text.trim());
                setCommentDraft(null);
                onToolComplete();
              }
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 6 }}>
            <button type="button" className="icon-btn" onClick={() => setCommentDraft(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="icon-btn primary"
              onClick={() => {
                if (commentDraft.text.trim()) {
                  onAddComment(commentDraft.wx, commentDraft.wy, commentDraft.text.trim());
                  setCommentDraft(null);
                  onToolComplete();
                }
              }}
            >
              Post
            </button>
          </div>
        </div>
      )}

      {editingNode && (
        <textarea
          autoFocus
          className="inline-text-editor"
          style={{
            left: (getWorldX(page, editingNode) - viewport.x) * viewport.zoom,
            top: (getWorldY(page, editingNode) - viewport.y) * viewport.zoom,
            width: Math.max(140, editingNode.width * viewport.zoom),
            height: Math.max(48, editingNode.height * viewport.zoom),
            fontSize: (editingNode.text_style?.font_size ?? 16) * viewport.zoom,
          }}
          value={editingTextVal}
          onChange={(e) => setEditingTextVal(e.target.value)}
          onBlur={async () => {
            await onDispatch({
              type: 'UPDATE_NODE',
              node_id: editingNode.id,
              patch: { text: editingTextVal },
              record_history: true,
            });
            setEditingTextId(null);
          }}
        />
      )}
    </div>
  );
};

function getWorldX(page: Page, node: StudioNode): number {
  let x = node.x;
  let pid = node.parent_id;
  while (pid && page.nodes[pid]) {
    x += page.nodes[pid].x;
    pid = page.nodes[pid].parent_id;
  }
  return x;
}

function getWorldY(page: Page, node: StudioNode): number {
  let y = node.y;
  let pid = node.parent_id;
  while (pid && page.nodes[pid]) {
    y += page.nodes[pid].y;
    pid = page.nodes[pid].parent_id;
  }
  return y;
}

function makeDefaultNode(
  kind: StudioNode['kind'],
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
): StudioNode {
  const isFrame = kind === 'FRAME' || kind === 'SLIDE';
  const isSection = kind === 'SECTION';
  const isSticky = kind === 'STICKY_NOTE';
  const isText = kind === 'TEXT';
  const isLine = kind === 'LINE' || kind === 'ARROW' || kind === 'CONNECTOR';

  return {
    id: `node_${Math.random().toString(36).slice(2, 12)}`,
    name,
    kind,
    parent_id: null,
    children: [],
    x,
    y,
    width: w,
    height: h,
    rotation_deg: 0,
    visible: true,
    locked: false,
    opacity: 1,
    clip_content: isFrame,
    fills: isLine
      ? []
      : [
          {
            type: 'SOLID',
            color: isFrame
              ? { r: 0.161, g: 0.165, b: 0.208, a: 1 }
              : isSection
                ? { r: 0.161, g: 0.165, b: 0.208, a: 0.45 }
                : isSticky
                  ? { r: 0.96, g: 0.85, b: 0.48, a: 1 }
                  : isText
                    ? { r: 0.957, g: 0.957, b: 0.969, a: 1 }
                    : { r: 0.463, g: 0.408, b: 0.949, a: 1 },
            visible: true,
          },
        ],
    strokes: isLine
      ? [
          {
            paint: { type: 'SOLID', color: { r: 0.761, g: 0.765, b: 0.808, a: 1 }, visible: true },
            weight: 2,
            align: 'CENTER',
            cap: 'ROUND',
            join: 'ROUND',
            dash_pattern: [],
            visible: true,
          },
        ]
      : isSection
        ? [
            {
              paint: { type: 'SOLID', color: { r: 0.333, g: 0.341, b: 0.4, a: 1 }, visible: true },
              weight: 1.2,
              align: 'INSIDE',
              cap: 'BUTT',
              join: 'MITER',
              dash_pattern: [6, 4],
              visible: true,
            },
          ]
        : [],
    effects: [],
    corner_radii: isSticky || isSection
      ? { top_left: 12, top_right: 12, bottom_right: 12, bottom_left: 12 }
      : { top_left: 0, top_right: 0, bottom_right: 0, bottom_left: 0 },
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
    text: isText ? 'Design Text' : isSticky ? 'Note' : null,
    text_style:
      isText || isSticky
        ? {
            font_family: 'Inter',
            font_size: isSticky ? 14 : 18,
            font_weight: 500,
            line_height: isSticky ? 20 : 24,
            letter_spacing: 0,
            text_align: 'LEFT',
          }
        : null,
    vector_network: null,
    polygon_sides: kind === 'STAR' ? 5 : 3,
    star_inner_ratio: 0.45,
    component_id: null,
    interactions: [],
    dev: { ready_for_dev: false, notes: '', links: [] },
  };
}

function drawCommand(
  ctx: CanvasRenderingContext2D,
  cmd: RenderCommand,
  imageCache: Map<string, HTMLImageElement>,
): void {
  if (cmd.op === 'PUSH_CLIP') {
    const savedTransform = ctx.getTransform();
    ctx.save();
    ctx.translate(cmd.x + cmd.width / 2, cmd.y + cmd.height / 2);
    ctx.rotate((cmd.rotation_deg * Math.PI) / 180);
    ctx.translate(-cmd.width / 2, -cmd.height / 2);
    traceRoundedRect(ctx, 0, 0, cmd.width, cmd.height, cmd.radii);
    ctx.clip();
    ctx.setTransform(savedTransform);
    return;
  }
  if (cmd.op === 'POP_CLIP') {
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.globalAlpha = cmd.opacity;
  if (cmd.blur_px > 0) ctx.filter = `blur(${cmd.blur_px}px)`;

  if (cmd.geometry.shape === 'CONNECTOR') {
    const [sx, sy] = cmd.geometry.start;
    const [ex, ey] = cmd.geometry.end;
    const stroke = cmd.strokes[0];
    ctx.strokeStyle = stroke ? paintToCanvasStyle(ctx, stroke.paint, cmd.width, cmd.height) : '#8B80FF';
    ctx.lineWidth = stroke?.weight ?? 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo((sx + ex) / 2, sy, (sx + ex) / 2, ey, ex, ey);
    ctx.stroke();
    drawArrowHead(ctx, (sx + ex) / 2, ey, ex, ey, 9);
    ctx.restore();
    return;
  }

  if (cmd.is_frame_label) {
    ctx.fillStyle = cmd.frame_label_color;
    ctx.font = '600 11px Inter, sans-serif';
    ctx.fillText(cmd.name, cmd.x, cmd.y - 8);
  }

  ctx.translate(cmd.x + cmd.width / 2, cmd.y + cmd.height / 2);
  ctx.rotate((cmd.rotation_deg * Math.PI) / 180);
  ctx.translate(-cmd.width / 2, -cmd.height / 2);

  for (const sh of cmd.shadows) {
    if (!sh.inner) {
      ctx.shadowColor = sh.css;
      ctx.shadowOffsetX = sh.offset_x;
      ctx.shadowOffsetY = sh.offset_y;
      ctx.shadowBlur = sh.blur;
    }
  }

  if (cmd.node_kind === 'TEXT' && cmd.text !== null) {
    const ts = cmd.text_style ?? {
      font_family: 'Inter',
      font_size: 16,
      font_weight: 500,
      line_height: 22,
      letter_spacing: 0,
      text_align: 'LEFT',
    };
    const fill = cmd.fills[0];
    ctx.fillStyle = fill ? paintToCanvasStyle(ctx, fill, cmd.width, cmd.height) : '#F4F4F7';
    ctx.font = `${ts.font_weight} ${ts.font_size}px "${ts.font_family}", sans-serif`;
    ctx.textBaseline = 'top';
    drawWrappedText(ctx, cmd.text, 0, 0, cmd.width, ts.line_height, ts.text_align);
    ctx.restore();
    return;
  }

  if (cmd.geometry.shape === 'LINE') {
    const stroke = cmd.strokes[0];
    ctx.strokeStyle = stroke ? paintToCanvasStyle(ctx, stroke.paint, cmd.width, cmd.height) : '#C2C3CE';
    ctx.lineWidth = stroke?.weight ?? 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cmd.width, cmd.height);
    ctx.stroke();
    if (cmd.geometry.arrow_end) drawArrowHead(ctx, 0, 0, cmd.width, cmd.height, 10);
    ctx.restore();
    return;
  }

  if (cmd.geometry.shape === 'POLYLINE_SET') {
    if (cmd.geometry.closed_loops.length > 0 && cmd.fills.length > 0) {
      ctx.beginPath();
      for (const lp of cmd.geometry.closed_loops) {
        if (lp.length < 3) continue;
        ctx.moveTo(lp[0][0], lp[0][1]);
        for (let i = 1; i < lp.length; i += 1) ctx.lineTo(lp[i][0], lp[i][1]);
        ctx.closePath();
      }
      for (const f of cmd.fills) {
        ctx.fillStyle = paintToCanvasStyle(ctx, f, cmd.width, cmd.height);
        ctx.fill('evenodd');
      }
    }
    for (const s of cmd.strokes) {
      ctx.strokeStyle = paintToCanvasStyle(ctx, s.paint, cmd.width, cmd.height);
      ctx.lineWidth = s.weight;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (const pl of cmd.geometry.polylines) {
        if (pl.length < 2) continue;
        ctx.moveTo(pl[0][0], pl[0][1]);
        for (let i = 1; i < pl.length; i += 1) ctx.lineTo(pl[i][0], pl[i][1]);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  ctx.beginPath();
  if (cmd.geometry.shape === 'ELLIPSE') {
    ctx.ellipse(cmd.width / 2, cmd.height / 2, cmd.width / 2, cmd.height / 2, 0, 0, Math.PI * 2);
  } else if (cmd.geometry.shape === 'POLYGON') {
    const pts = cmd.geometry.points;
    if (pts.length > 0) {
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
    }
  } else if (cmd.geometry.shape === 'RECT') {
    traceRoundedRect(ctx, 0, 0, cmd.width, cmd.height, cmd.geometry.radii);
  }

  for (const f of cmd.fills) {
    if (f.kind === 'IMAGE') {
      const img = imageCache.get(f.asset_id);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.save();
        ctx.clip();
        ctx.drawImage(img, 0, 0, cmd.width, cmd.height);
        ctx.restore();
      } else {
        ctx.fillStyle = '#30313C';
        ctx.fill();
      }
    } else {
      ctx.fillStyle = paintToCanvasStyle(ctx, f, cmd.width, cmd.height);
      ctx.fill();
    }
  }

  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  for (const s of cmd.strokes) {
    ctx.strokeStyle = paintToCanvasStyle(ctx, s.paint, cmd.width, cmd.height);
    ctx.lineWidth = s.weight;
    ctx.setLineDash(s.dash_pattern);
    ctx.stroke();
  }

  if (cmd.node_kind === 'STICKY_NOTE' && cmd.text) {
    ctx.fillStyle = '#20212B';
    ctx.font = '500 13px Inter, sans-serif';
    ctx.textBaseline = 'top';
    drawWrappedText(ctx, cmd.text, 14, 14, Math.max(40, cmd.width - 28), 19, 'LEFT');
  }

  ctx.restore();
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: { top_left: number; top_right: number; bottom_right: number; bottom_left: number },
): void {
  const tl = Math.min(r.top_left, w / 2, h / 2);
  const tr = Math.min(r.top_right, w / 2, h / 2);
  const br = Math.min(r.bottom_right, w / 2, h / 2);
  const bl = Math.min(r.bottom_left, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

function paintToCanvasStyle(
  ctx: CanvasRenderingContext2D,
  paint: ResolvedPaint,
  w: number,
  h: number,
): string | CanvasGradient {
  if (paint.kind === 'SOLID') return paint.css;
  if (paint.kind === 'LINEAR_GRADIENT') {
    const grad = ctx.createLinearGradient(
      paint.start[0] * w,
      paint.start[1] * h,
      paint.end[0] * w,
      paint.end[1] * h,
    );
    for (const [off, col] of paint.stops) grad.addColorStop(off, col);
    return grad;
  }
  if (paint.kind === 'RADIAL_GRADIENT') {
    const grad = ctx.createRadialGradient(
      paint.center[0] * w,
      paint.center[1] * h,
      0,
      paint.center[0] * w,
      paint.center[1] * h,
      paint.radius * Math.max(w, h),
    );
    for (const [off, col] of paint.stops) grad.addColorStop(off, col);
    return grad;
  }
  return '#30313C';
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  size: number,
): void {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(angle - Math.PI / 6), y2 - size * Math.sin(angle - Math.PI / 6));
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(angle + Math.PI / 6), y2 - size * Math.sin(angle + Math.PI / 6));
  ctx.stroke();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  align: string,
): void {
  const paragraphs = text.split('\n');
  let cursorY = y;
  for (const para of paragraphs) {
    const words = para.split(' ');
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        drawAlignedLine(ctx, line, x, cursorY, maxWidth, align);
        line = word;
        cursorY += lineHeight;
      } else {
        line = test;
      }
    }
    drawAlignedLine(ctx, line, x, cursorY, maxWidth, align);
    cursorY += lineHeight;
  }
}

function drawAlignedLine(
  ctx: CanvasRenderingContext2D,
  line: string,
  x: number,
  y: number,
  maxWidth: number,
  align: string,
): void {
  if (align === 'CENTER') {
    ctx.textAlign = 'center';
    ctx.fillText(line, x + maxWidth / 2, y);
  } else if (align === 'RIGHT') {
    ctx.textAlign = 'right';
    ctx.fillText(line, x + maxWidth, y);
  } else {
    ctx.textAlign = 'left';
    ctx.fillText(line, x, y);
  }
}
