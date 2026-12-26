import React from 'react';
import {
  AssetEntry,
  BlendMode,
  InspectorTab,
  Page,
  RenderCommand,
  RenderScene,
  ResolvedPaint,
  SnapGuide,
  StudioNode,
  ToolKind,
  VectorNetwork,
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
  showRulers?: boolean;
  theme?: 'dark' | 'light';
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
  hitTestEx?: (
    wx: number,
    wy: number,
    deepSelect: boolean,
    scopeId: string | null,
  ) => Promise<string | null>;
  hitTestBox: (x: number, y: number, w: number, h: number) => Promise<string[]>;
  findDropContainer?: (
    wx: number,
    wy: number,
    excludeIds: string[],
  ) => Promise<string | null>;
  computeSnap: (
    nodeId: string,
    x: number,
    y: number,
  ) => Promise<{ dx: number; dy: number; guides: SnapGuide[] }>;
  renderScene: (x: number, y: number, w: number, h: number, zoom: number) => Promise<RenderScene>;
  canvasElementRef?: React.RefObject<HTMLCanvasElement | null>;
}

interface PenPoint {
  x: number;
  y: number;
  handleOut: [number, number];
  handleIn: [number, number];
}

interface WorldBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

type DragInteraction =
  | { kind: 'pan'; startClientX: number; startClientY: number; startVpX: number; startVpY: number }
  | { kind: 'marquee'; startWx: number; startWy: number; curWx: number; curWy: number }
  | {
      kind: 'move';
      primaryId: string;
      startWx: number;
      startWy: number;
      origPositions: Array<{
        id: string;
        x: number;
        y: number;
        parentId: string | null;
      }>;
      moved: boolean;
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
      rotationDeg: number;
      aspectRatioLocked: boolean;
      isScaleTool: boolean;
      origScaleAnchorX: number;
      origScaleAnchorY: number;
    }
  | {
      kind: 'resize_multi';
      handle: string;
      startWx: number;
      startWy: number;
      origBox: WorldBounds;
      items: Array<{ id: string; x: number; y: number; width: number; height: number }>;
    }
  | {
      kind: 'rotate';
      nodeId: string;
      centerX: number;
      centerY: number;
      startAngleDeg: number;
      origRotationDeg: number;
    }
  | {
      kind: 'create';
      tool: ToolKind;
      startWx: number;
      startWy: number;
      curWx: number;
      curWy: number;
      startSnapId: string | null;
    }
  | { kind: 'pencil'; points: Array<[number, number]> }
  | { kind: 'pen_drag'; index: number }
  | { kind: 'proto_noodle'; sourceId: string; curWx: number; curWy: number }
  | {
      kind: 'vector_vertex';
      nodeId: string;
      vertexIdx: number;
      nodeWorldX: number;
      nodeWorldY: number;
    }
  | {
      kind: 'vector_handle';
      nodeId: string;
      segIdx: number;
      which: 'start' | 'end';
      nodeWorldX: number;
      nodeWorldY: number;
    };

export const CanvasStage: React.FC<CanvasStageProps> = ({
  page,
  assets,
  revision,
  tool,
  inspectorTab,
  selectedIds,
  viewport,
  showRulers = false,
  theme = 'dark',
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
  hitTestEx,
  hitTestBox,
  findDropContainer,
  computeSnap,
  renderScene,
  canvasElementRef,
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const internalCanvasRef = React.useRef<HTMLCanvasElement>(null);
  const canvasRef = canvasElementRef ?? internalCanvasRef;
  const imageCacheRef = React.useRef<Map<string, HTMLImageElement>>(new Map());
  const rafRef = React.useRef<number | null>(null);
  const pendingMoveDispatchRef = React.useRef<(() => Promise<void>) | null>(null);

  const [size, setSize] = React.useState({ width: 900, height: 700 });
  const [scene, setScene] = React.useState<RenderScene | null>(null);
  const [guides, setGuides] = React.useState<SnapGuide[]>([]);
  const [cursorWorld, setCursorWorld] = React.useState({ x: 0, y: 0 });
  const [spacePressed, setSpacePressed] = React.useState(false);
  const [altPressed, setAltPressed] = React.useState(false);
  const [hoverMeasureId, setHoverMeasureId] = React.useState<string | null>(null);
  const [scopeId, setScopeId] = React.useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = React.useState<string | null>(null);
  const [cursorStyle, setCursorStyle] = React.useState<string>('default');

  const [penPoints, setPenPoints] = React.useState<PenPoint[]>([]);
  const [pencilPreview, setPencilPreview] = React.useState<Array<[number, number]>>([]);
  const [editingVectorId, setEditingVectorId] = React.useState<string | null>(null);
  const [editingTextId, setEditingTextId] = React.useState<string | null>(null);
  const [editingTextVal, setEditingTextVal] = React.useState('');
  const [commentDraft, setCommentDraft] = React.useState<{ wx: number; wy: number; text: string } | null>(null);
  const [protoWirePreview, setProtoWirePreview] = React.useState<{
    sx: number;
    sy: number;
    ex: number;
    ey: number;
    targetId: string | null;
  } | null>(null);
  const [rotateHud, setRotateHud] = React.useState<number | null>(null);
  const [imageTick, setImageTick] = React.useState(0);

  const dragRef = React.useRef<DragInteraction | null>(null);
  const [marqueeRect, setMarqueeRect] = React.useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [draftBox, setDraftBox] = React.useState<{ x: number; y: number; w: number; h: number } | null>(null);

  // Clear stale scope/vector editing when selection or page changes
  React.useEffect(() => {
    if (editingVectorId && !selectedIds.includes(editingVectorId)) {
      setEditingVectorId(null);
    }
  }, [selectedIds, editingVectorId]);

  React.useEffect(() => {
    setScopeId(null);
    setEditingVectorId(null);
    setEditingTextId(null);
    setPenPoints([]);
    setMarqueeRect(null);
    setDraftBox(null);
    dragRef.current = null;
  }, [page.id]);

  // Preload image assets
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

  // Resize observer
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

  // Keyboard modifiers & Pen/Vector shortcuts
  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') setSpacePressed(true);
      if (e.altKey) setAltPressed(true);

      if (e.key === 'Enter') {
        if (tool === 'pen' && penPoints.length >= 2) {
          void commitPenPath(false);
        } else if (selectedIds.length === 1) {
          const n = page.nodes[selectedIds[0]];
          if (n?.kind === 'VECTOR') {
            setEditingVectorId((cur) => (cur === n.id ? null : n.id));
          } else if (n && (n.kind === 'TEXT' || n.kind === 'STICKY_NOTE')) {
            setEditingTextId(n.id);
            setEditingTextVal(n.text || '');
          }
        }
      }
      if (e.key === 'Escape') {
        if (tool === 'pen' && penPoints.length > 0) {
          setPenPoints([]);
          return;
        }
        if (editingVectorId) {
          setEditingVectorId(null);
          return;
        }
        if (commentDraft) {
          setCommentDraft(null);
          return;
        }
        if (scopeId) {
          const curScope = page.nodes[scopeId];
          setScopeId(curScope?.parent_id ?? null);
          return;
        }
        onSelect([]);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
      if (!e.altKey) {
        setAltPressed(false);
        setHoverMeasureId(null);
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  });

  // Fetch Rust display list on revision or viewport change
  React.useEffect(() => {
    let active = true;
    void renderScene(viewport.x, viewport.y, size.width, size.height, viewport.zoom).then(
      (nextScene) => {
        if (active) {
          setScene(nextScene);
          onRenderStatsChange({
            drawn: nextScene.stats.drawn_nodes,
            total: nextScene.stats.total_nodes,
          });
        }
      },
    );
    return () => {
      active = false;
    };
  }, [revision, viewport.x, viewport.y, viewport.zoom, size.width, size.height, renderScene, onRenderStatsChange]);

  const scheduleDispatch = (fn: () => Promise<void>) => {
    pendingMoveDispatchRef.current = fn;
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const run = pendingMoveDispatchRef.current;
      pendingMoveDispatchRef.current = null;
      if (run) void run();
    });
  };

  const screenToWorld = (clientX: number, clientY: number): [number, number] => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return [0, 0];
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return [viewport.x + sx / viewport.zoom, viewport.y + sy / viewport.zoom];
  };

  const multiSelectionBounds = React.useMemo((): WorldBounds | null => {
    if (selectedIds.length <= 1) return null;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const id of selectedIds) {
      const n = page.nodes[id];
      if (!n) continue;
      const wx = getWorldX(page, n);
      const wy = getWorldY(page, n);
      minX = Math.min(minX, wx);
      minY = Math.min(minY, wy);
      maxX = Math.max(maxX, wx + n.width);
      maxY = Math.max(maxY, wy + n.height);
    }
    if (!Number.isFinite(minX)) return null;
    return { x: minX, y: minY, width: Math.max(1, maxX - minX), height: Math.max(1, maxY - minY) };
  }, [page, selectedIds]);

  // On-demand HiDPI Canvas 2D draw pass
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

    // Background: match Figma UI3 default canvas (#1E1E1E dark / #F5F5F5 light) unless user customized page bg
    let bgCss = scene.background_css || '#1E1E1E';
    const isDefaultDark =
      bgCss === 'rgb(23, 25, 35)' ||
      bgCss === '#171923' ||
      bgCss === 'rgb(30, 30, 30)' ||
      bgCss === '#1E1E1E' ||
      bgCss === '#1e1e1e';
    if (isDefaultDark) {
      bgCss = theme === 'light' ? '#F5F5F5' : '#1E1E1E';
    }
    ctx.fillStyle = bgCss;
    ctx.fillRect(0, 0, size.width, size.height);

    // Subtle pixel grid only at high zoom (>= 800%), matching Figma
    if (viewport.zoom >= 8) {
      const step = viewport.zoom;
      const offsetX = ((-viewport.x * viewport.zoom) % step + step) % step;
      const offsetY = ((-viewport.y * viewport.zoom) % step + step) % step;
      ctx.strokeStyle =
        theme === 'light' ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = offsetX; gx < size.width; gx += step) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, size.height);
      }
      for (let gy = offsetY; gy < size.height; gy += step) {
        ctx.moveTo(0, gy);
        ctx.lineTo(size.width, gy);
      }
      ctx.stroke();
    }

    // World transform
    ctx.save();
    ctx.scale(viewport.zoom, viewport.zoom);
    ctx.translate(-viewport.x, -viewport.y);

    for (const cmd of scene.commands) {
      drawCommand(ctx, cmd, imageCacheRef.current);
    }

    // Drop target highlight when dragging/creating inside a Frame/Section
    if (dropTargetId && page.nodes[dropTargetId]) {
      const target = page.nodes[dropTargetId];
      const tx = getWorldX(page, target);
      const ty = getWorldY(page, target);
      ctx.save();
      ctx.strokeStyle = '#0D99FF';
      ctx.lineWidth = 2 / viewport.zoom;
      ctx.setLineDash([5 / viewport.zoom, 3 / viewport.zoom]);
      ctx.strokeRect(tx, ty, target.width, target.height);
      ctx.restore();
    }

    // Prototype connection noodles in Prototype tab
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
            ctx.strokeStyle = '#0D99FF';
            ctx.lineWidth = 2 / viewport.zoom;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.bezierCurveTo((sx + ex) / 2, sy, (sx + ex) / 2, ey, ex, ey);
            ctx.stroke();
            drawArrowHead(ctx, (sx + ex) / 2, ey, ex, ey, 9 / viewport.zoom);
            ctx.fillStyle = '#0D99FF';
            ctx.beginPath();
            ctx.arc(sx, sy, 4.5 / viewport.zoom, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }
    }

    if (protoWirePreview) {
      ctx.save();
      ctx.strokeStyle = '#0D99FF';
      ctx.lineWidth = 2 / viewport.zoom;
      ctx.setLineDash([5 / viewport.zoom, 4 / viewport.zoom]);
      ctx.beginPath();
      ctx.moveTo(protoWirePreview.sx, protoWirePreview.sy);
      ctx.bezierCurveTo(
        (protoWirePreview.sx + protoWirePreview.ex) / 2,
        protoWirePreview.sy,
        (protoWirePreview.sx + protoWirePreview.ex) / 2,
        protoWirePreview.ey,
        protoWirePreview.ex,
        protoWirePreview.ey,
      );
      ctx.stroke();
      ctx.restore();
      if (protoWirePreview.targetId && page.nodes[protoWirePreview.targetId]) {
        const tn = page.nodes[protoWirePreview.targetId];
        ctx.save();
        ctx.strokeStyle = '#14AE5C';
        ctx.lineWidth = 2 / viewport.zoom;
        ctx.strokeRect(getWorldX(page, tn), getWorldY(page, tn), tn.width, tn.height);
        ctx.restore();
      }
    }

    // Comment pins
    for (let i = 0; i < (page.comments ?? []).length; i += 1) {
      const cmt = page.comments![i];
      ctx.save();
      const r = 12 / viewport.zoom;
      ctx.fillStyle = cmt.resolved ? '#555766' : '#0D99FF';
      ctx.strokeStyle = '#FFFFFF';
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

    // Individual selection outlines & Figma dimension pill
    for (const sid of selectedIds) {
      const node = page.nodes[sid];
      if (!node) continue;
      const wx = getWorldX(page, node);
      const wy = getWorldY(page, node);
      const isComp =
        node.kind === 'COMPONENT' || node.kind === 'COMPONENT_SET' || node.kind === 'INSTANCE';
      const color = isComp ? '#9747FF' : '#0D99FF';

      if (
        !node.parent_id &&
        (node.kind === 'FRAME' ||
          node.kind === 'SECTION' ||
          node.kind === 'COMPONENT' ||
          node.kind === 'COMPONENT_SET' ||
          node.kind === 'SLIDE')
      ) {
        ctx.save();
        ctx.fillStyle = color;
        ctx.font = `500 ${11 / viewport.zoom}px Inter, sans-serif`;
        ctx.fillText(node.name, wx, wy - 8 / viewport.zoom);
        ctx.restore();
      }

      ctx.save();
      ctx.translate(wx + node.width / 2, wy + node.height / 2);
      ctx.rotate((node.rotation_deg * Math.PI) / 180);
      ctx.translate(-node.width / 2, -node.height / 2);

      ctx.strokeStyle = color;
      ctx.lineWidth = (selectedIds.length === 1 ? 1.5 : 1) / viewport.zoom;
      ctx.strokeRect(0, 0, node.width, node.height);

      if (selectedIds.length === 1 && !node.locked && editingVectorId !== node.id) {
        drawSelectionHandles(ctx, 0, 0, node.width, node.height, viewport.zoom, color);
        drawDimensionPill(
          ctx,
          node.width / 2,
          node.height + 6 / viewport.zoom,
          `${Math.round(node.width)} × ${Math.round(node.height)}`,
          viewport.zoom,
          color,
        );
        // Prototype noodle drag port on right edge
        if (inspectorTab === 'prototype') {
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#0D99FF';
          ctx.lineWidth = 1.8 / viewport.zoom;
          ctx.beginPath();
          ctx.arc(node.width, node.height / 2, 5.5 / viewport.zoom, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Multi-selection combined bounding box & handles
    if (multiSelectionBounds) {
      ctx.save();
      ctx.strokeStyle = '#0D99FF';
      ctx.lineWidth = 1.5 / viewport.zoom;
      ctx.strokeRect(
        multiSelectionBounds.x,
        multiSelectionBounds.y,
        multiSelectionBounds.width,
        multiSelectionBounds.height,
      );
      drawSelectionHandles(
        ctx,
        multiSelectionBounds.x,
        multiSelectionBounds.y,
        multiSelectionBounds.width,
        multiSelectionBounds.height,
        viewport.zoom,
        '#0D99FF',
      );
      drawDimensionPill(
        ctx,
        multiSelectionBounds.x + multiSelectionBounds.width / 2,
        multiSelectionBounds.y + multiSelectionBounds.height + 6 / viewport.zoom,
        `${Math.round(multiSelectionBounds.width)} × ${Math.round(multiSelectionBounds.height)}`,
        viewport.zoom,
        '#0D99FF',
      );
      ctx.restore();
    }

    // Vector Edit Mode vertices & Bezier handles
    if (editingVectorId && page.nodes[editingVectorId]?.vector_network) {
      const vnNode = page.nodes[editingVectorId];
      const net = vnNode.vector_network!;
      const wx = getWorldX(page, vnNode);
      const wy = getWorldY(page, vnNode);
      ctx.save();
      ctx.translate(wx, wy);
      for (const seg of net.segments) {
        const v0 = net.vertices[seg.start];
        const v1 = net.vertices[seg.end];
        if (!v0 || !v1) continue;
        const hasStartHandle = seg.tangent_start[0] !== 0 || seg.tangent_start[1] !== 0;
        const hasEndHandle = seg.tangent_end[0] !== 0 || seg.tangent_end[1] !== 0;
        if (hasStartHandle) {
          const hx = v0.x + seg.tangent_start[0];
          const hy = v0.y + seg.tangent_start[1];
          ctx.strokeStyle = '#A69EFF';
          ctx.lineWidth = 1 / viewport.zoom;
          ctx.beginPath();
          ctx.moveTo(v0.x, v0.y);
          ctx.lineTo(hx, hy);
          ctx.stroke();
          ctx.fillStyle = '#A69EFF';
          ctx.beginPath();
          ctx.arc(hx, hy, 3.5 / viewport.zoom, 0, Math.PI * 2);
          ctx.fill();
        }
        if (hasEndHandle) {
          const hx = v1.x + seg.tangent_end[0];
          const hy = v1.y + seg.tangent_end[1];
          ctx.strokeStyle = '#A69EFF';
          ctx.lineWidth = 1 / viewport.zoom;
          ctx.beginPath();
          ctx.moveTo(v1.x, v1.y);
          ctx.lineTo(hx, hy);
          ctx.stroke();
          ctx.fillStyle = '#A69EFF';
          ctx.beginPath();
          ctx.arc(hx, hy, 3.5 / viewport.zoom, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (const v of net.vertices) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#7668F2';
        ctx.lineWidth = 1.6 / viewport.zoom;
        ctx.beginPath();
        ctx.arc(v.x, v.y, 4.5 / viewport.zoom, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Alt-key measurement distance guides
    if (altPressed && selectedIds.length === 1) {
      const sel = page.nodes[selectedIds[0]];
      const target =
        (hoverMeasureId && hoverMeasureId !== selectedIds[0] ? page.nodes[hoverMeasureId] : null) ??
        (sel?.parent_id ? page.nodes[sel.parent_id] : null);
      if (sel && target) {
        drawMeasurementGuides(ctx, page, sel, target, viewport.zoom);
      }
    }

    // Smart Snap guides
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

    // Pen tool live Bezier preview
    if (penPoints.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#0D99FF';
      ctx.lineWidth = 1.8 / viewport.zoom;
      ctx.beginPath();
      ctx.moveTo(penPoints[0].x, penPoints[0].y);
      for (let i = 1; i < penPoints.length; i += 1) {
        const prev = penPoints[i - 1];
        const cur = penPoints[i];
        ctx.bezierCurveTo(
          prev.x + prev.handleOut[0],
          prev.y + prev.handleOut[1],
          cur.x + cur.handleIn[0],
          cur.y + cur.handleIn[1],
          cur.x,
          cur.y,
        );
      }
      const last = penPoints[penPoints.length - 1];
      ctx.bezierCurveTo(
        last.x + last.handleOut[0],
        last.y + last.handleOut[1],
        cursorWorld.x,
        cursorWorld.y,
        cursorWorld.x,
        cursorWorld.y,
      );
      ctx.stroke();

      for (let i = 0; i < penPoints.length; i += 1) {
        const pt = penPoints[i];
        if (pt.handleOut[0] !== 0 || pt.handleOut[1] !== 0) {
          ctx.strokeStyle = '#0D99FF';
          ctx.lineWidth = 1 / viewport.zoom;
          ctx.beginPath();
          ctx.moveTo(pt.x + pt.handleIn[0], pt.y + pt.handleIn[1]);
          ctx.lineTo(pt.x + pt.handleOut[0], pt.y + pt.handleOut[1]);
          ctx.stroke();
        }
        ctx.fillStyle = i === 0 && penPoints.length >= 3 ? '#14AE5C' : '#FFFFFF';
        ctx.strokeStyle = '#0D99FF';
        ctx.lineWidth = 1.5 / viewport.zoom;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4 / viewport.zoom, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Pencil freehand preview
    if (pencilPreview.length >= 2) {
      ctx.save();
      ctx.strokeStyle = '#0D99FF';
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
      ctx.fillStyle = 'rgba(13, 153, 255, 0.14)';
      ctx.strokeStyle = '#0D99FF';
      ctx.lineWidth = 1 / viewport.zoom;
      ctx.fillRect(marqueeRect.x, marqueeRect.y, marqueeRect.w, marqueeRect.h);
      ctx.strokeRect(marqueeRect.x, marqueeRect.y, marqueeRect.w, marqueeRect.h);
      ctx.restore();
    }

    // Draft creation box
    if (draftBox) {
      ctx.save();
      ctx.fillStyle = 'rgba(13, 153, 255, 0.14)';
      ctx.strokeStyle = '#0D99FF';
      ctx.lineWidth = 1.2 / viewport.zoom;
      ctx.fillRect(draftBox.x, draftBox.y, draftBox.w, draftBox.h);
      ctx.strokeRect(draftBox.x, draftBox.y, draftBox.w, draftBox.h);
      drawDimensionPill(
        ctx,
        draftBox.x + draftBox.w / 2,
        draftBox.y + draftBox.h + 6 / viewport.zoom,
        `${Math.round(draftBox.w)} × ${Math.round(draftBox.h)}`,
        viewport.zoom,
        '#0D99FF',
      );
      ctx.restore();
    }

    ctx.restore();

    // Rulers overlay in screen coordinates
    if (showRulers) {
      drawRulers(ctx, size.width, size.height, viewport, theme, selectedIds, page);
    }

    ctx.restore();
  }, [
    scene,
    size,
    viewport,
    selectedIds,
    multiSelectionBounds,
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
    showRulers,
    theme,
    dropTargetId,
    protoWirePreview,
    editingVectorId,
    altPressed,
    hoverMeasureId,
  ]);

  const commitVectorPoints = async (
    points: PenPoint[],
    closed: boolean,
    label: string,
    parentId: string | null = null,
  ) => {
    if (points.length < 2) return;
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const maxX = Math.max(...xs);
    const maxY = Math.max(...ys);

    const vertices = points.map((p) => ({
      x: p.x - minX,
      y: p.y - minY,
      stroke_cap: 'ROUND' as const,
    }));
    const segments: VectorNetwork['segments'] = [];
    for (let i = 0; i < vertices.length - 1; i += 1) {
      segments.push({
        start: i,
        end: i + 1,
        tangent_start: points[i].handleOut,
        tangent_end: points[i + 1].handleIn,
      });
    }
    if (closed && vertices.length >= 3) {
      segments.push({
        start: vertices.length - 1,
        end: 0,
        tangent_start: points[points.length - 1].handleOut,
        tangent_end: points[0].handleIn,
      });
    }

    const regions =
      closed && vertices.length >= 3
        ? [{ loops: [vertices.map((_, i) => i)], winding_rule: 'NON_ZERO' as const }]
        : [];
    const parentNode = parentId ? page.nodes[parentId] : null;
    const localX = parentNode ? Math.round(minX - getWorldX(page, parentNode)) : Math.round(minX);
    const localY = parentNode ? Math.round(minY - getWorldY(page, parentNode)) : Math.round(minY);

    const node = makeDefaultNode(
      'VECTOR',
      label,
      localX,
      localY,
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
    await onDispatch({ type: 'CREATE_NODE', node, parent_id: parentId });
  };

  const commitPenPath = async (closed: boolean) => {
    const first = penPoints[0];
    const parentId =
      first && findDropContainer ? await findDropContainer(first.x, first.y, []) : null;
    await commitVectorPoints(penPoints, closed, 'Vector Path', parentId);
    setPenPoints([]);
    onToolComplete();
  };

  const detectBoxHandle = (
    wx: number,
    wy: number,
    box: WorldBounds,
    rotationDeg = 0,
  ): { resize: string | null; rotate: boolean } => {
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const rad = (-rotationDeg * Math.PI) / 180;
    const dx = wx - cx;
    const dy = wy - cy;
    const lx = dx * Math.cos(rad) - dy * Math.sin(rad) + box.width / 2;
    const ly = dx * Math.sin(rad) + dy * Math.cos(rad) + box.height / 2;

    const tol = 8 / viewport.zoom;
    const handles: Array<[string, number, number]> = [
      ['nw', 0, 0],
      ['n', box.width / 2, 0],
      ['ne', box.width, 0],
      ['e', box.width, box.height / 2],
      ['se', box.width, box.height],
      ['s', box.width / 2, box.height],
      ['sw', 0, box.height],
      ['w', 0, box.height / 2],
    ];
    for (const [name, hx, hy] of handles) {
      if (Math.abs(lx - hx) <= tol && Math.abs(ly - hy) <= tol) {
        return { resize: name, rotate: false };
      }
    }

    // Outer corner rotation zones (8px to 20px outside corners)
    const rotInner = 7 / viewport.zoom;
    const rotOuter = 20 / viewport.zoom;
    const corners: Array<[number, number]> = [
      [0, 0],
      [box.width, 0],
      [box.width, box.height],
      [0, box.height],
    ];
    for (const [kx, ky] of corners) {
      const dist = Math.hypot(lx - kx, ly - ky);
      const outside =
        lx < -2 / viewport.zoom ||
        lx > box.width + 2 / viewport.zoom ||
        ly < -2 / viewport.zoom ||
        ly > box.height + 2 / viewport.zoom;
      if (outside && dist >= rotInner && dist <= rotOuter) {
        return { resize: null, rotate: true };
      }
    }

    return { resize: null, rotate: false };
  };

  const resolveHit = async (wx: number, wy: number, deep: boolean): Promise<string | null> => {
    if (hitTestEx) return hitTestEx(wx, wy, deep, scopeId);
    return hitTest(wx, wy);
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
      setCursorStyle('grabbing');
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (tool === 'comment') {
      setCommentDraft({ wx, wy, text: '' });
      return;
    }

    if (tool === 'pen') {
      if (penPoints.length >= 3) {
        const first = penPoints[0];
        if (Math.hypot(wx - first.x, wy - first.y) < 10 / viewport.zoom) {
          await commitPenPath(true);
          return;
        }
      }
      const nextIdx = penPoints.length;
      setPenPoints((prev) => [
        ...prev,
        { x: wx, y: wy, handleOut: [0, 0], handleIn: [0, 0] },
      ]);
      dragRef.current = { kind: 'pen_drag', index: nextIdx };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (tool === 'pencil') {
      dragRef.current = { kind: 'pencil', points: [[wx, wy]] };
      setPencilPreview([[wx, wy]]);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (tool !== 'select' && tool !== 'scale') {
      const startSnapId = tool === 'connector' ? await resolveHit(wx, wy, false) : null;
      dragRef.current = {
        kind: 'create',
        tool,
        startWx: wx,
        startWy: wy,
        curWx: wx,
        curWy: wy,
        startSnapId,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    // Vector Edit Mode vertex / Bezier handle dragging
    if (editingVectorId && page.nodes[editingVectorId]?.vector_network) {
      const vnNode = page.nodes[editingVectorId];
      const net = vnNode.vector_network!;
      const nwx = getWorldX(page, vnNode);
      const nwy = getWorldY(page, vnNode);
      const tol = 8 / viewport.zoom;

      for (let sIdx = 0; sIdx < net.segments.length; sIdx += 1) {
        const seg = net.segments[sIdx];
        const v0 = net.vertices[seg.start];
        const v1 = net.vertices[seg.end];
        if (v0 && (seg.tangent_start[0] !== 0 || seg.tangent_start[1] !== 0)) {
          const hx = nwx + v0.x + seg.tangent_start[0];
          const hy = nwy + v0.y + seg.tangent_start[1];
          if (Math.hypot(wx - hx, wy - hy) <= tol) {
            await onCheckpoint();
            dragRef.current = {
              kind: 'vector_handle',
              nodeId: vnNode.id,
              segIdx: sIdx,
              which: 'start',
              nodeWorldX: nwx,
              nodeWorldY: nwy,
            };
            e.currentTarget.setPointerCapture(e.pointerId);
            return;
          }
        }
        if (v1 && (seg.tangent_end[0] !== 0 || seg.tangent_end[1] !== 0)) {
          const hx = nwx + v1.x + seg.tangent_end[0];
          const hy = nwy + v1.y + seg.tangent_end[1];
          if (Math.hypot(wx - hx, wy - hy) <= tol) {
            await onCheckpoint();
            dragRef.current = {
              kind: 'vector_handle',
              nodeId: vnNode.id,
              segIdx: sIdx,
              which: 'end',
              nodeWorldX: nwx,
              nodeWorldY: nwy,
            };
            e.currentTarget.setPointerCapture(e.pointerId);
            return;
          }
        }
      }

      for (let vIdx = 0; vIdx < net.vertices.length; vIdx += 1) {
        const v = net.vertices[vIdx];
        if (Math.hypot(wx - (nwx + v.x), wy - (nwy + v.y)) <= tol) {
          await onCheckpoint();
          dragRef.current = {
            kind: 'vector_vertex',
            nodeId: vnNode.id,
            vertexIdx: vIdx,
            nodeWorldX: nwx,
            nodeWorldY: nwy,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
          return;
        }
      }
    }

    // Prototype noodle drag port check
    if (inspectorTab === 'prototype' && selectedIds.length === 1) {
      const node = page.nodes[selectedIds[0]];
      if (node) {
        const portX = getWorldX(page, node) + node.width;
        const portY = getWorldY(page, node) + node.height / 2;
        if (Math.hypot(wx - portX, wy - portY) <= 10 / viewport.zoom) {
          dragRef.current = { kind: 'proto_noodle', sourceId: node.id, curWx: wx, curWy: wy };
          e.currentTarget.setPointerCapture(e.pointerId);
          return;
        }
      }
    }

    // Single selection resize / rotate handle check
    if (selectedIds.length === 1) {
      const node = page.nodes[selectedIds[0]];
      if (node && !node.locked) {
        const box: WorldBounds = {
          x: getWorldX(page, node),
          y: getWorldY(page, node),
          width: node.width,
          height: node.height,
        };
        const hit = detectBoxHandle(wx, wy, box, node.rotation_deg);
        if (hit.resize) {
          await onCheckpoint();
          const cx = box.x + box.width / 2;
          const cy = box.y + box.height / 2;
          dragRef.current = {
            kind: 'resize',
            nodeId: node.id,
            handle: hit.resize,
            startWx: wx,
            startWy: wy,
            origX: node.x,
            origY: node.y,
            origW: node.width,
            origH: node.height,
            rotationDeg: node.rotation_deg,
            aspectRatioLocked: Boolean(node.aspect_ratio_locked),
            isScaleTool: tool === 'scale',
            origScaleAnchorX: hit.resize.includes('w') ? box.x + box.width : box.x,
            origScaleAnchorY: hit.resize.includes('n') ? box.y + box.height : box.y,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
          return;
        }
        if (hit.rotate) {
          await onCheckpoint();
          const cx = box.x + box.width / 2;
          const cy = box.y + box.height / 2;
          dragRef.current = {
            kind: 'rotate',
            nodeId: node.id,
            centerX: cx,
            centerY: cy,
            startAngleDeg: (Math.atan2(wy - cy, wx - cx) * 180) / Math.PI,
            origRotationDeg: node.rotation_deg,
          };
          setRotateHud(Math.round(node.rotation_deg));
          e.currentTarget.setPointerCapture(e.pointerId);
          return;
        }
      }
    } else if (multiSelectionBounds) {
      const hit = detectBoxHandle(wx, wy, multiSelectionBounds, 0);
      if (hit.resize) {
        await onCheckpoint();
        dragRef.current = {
          kind: 'resize_multi',
          handle: hit.resize,
          startWx: wx,
          startWy: wy,
          origBox: multiSelectionBounds,
          items: selectedIds
            .map((id) => page.nodes[id])
            .filter((n): n is StudioNode => Boolean(n && !n.locked))
            .map((n) => ({ id: n.id, x: n.x, y: n.y, width: n.width, height: n.height })),
        };
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
    }

    const hitId = await resolveHit(wx, wy, e.ctrlKey || e.metaKey);
    if (hitId) {
      const node = page.nodes[hitId];
      let nextSelection: string[];
      if (e.shiftKey) {
        nextSelection = selectedIds.includes(hitId)
          ? selectedIds.filter((x) => x !== hitId)
          : [...selectedIds, hitId];
      } else if (selectedIds.includes(hitId)) {
        nextSelection = selectedIds;
      } else {
        nextSelection = [hitId];
      }
      onSelect(nextSelection);

      const movableIds = nextSelection.filter((id) => {
        const n = page.nodes[id];
        if (!n || n.locked) return false;
        let pid = n.parent_id;
        while (pid) {
          if (nextSelection.includes(pid)) return false;
          pid = page.nodes[pid]?.parent_id ?? null;
        }
        return true;
      });
      if (node && movableIds.length > 0) {
        await onCheckpoint();
        dragRef.current = {
          kind: 'move',
          primaryId: hitId,
          startWx: wx,
          startWy: wy,
          origPositions: movableIds.map((id) => ({
            id,
            x: page.nodes[id].x,
            y: page.nodes[id].y,
            parentId: page.nodes[id].parent_id,
          })),
          moved: false,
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
    if (!d) {
      // Update cursor affordance when hovering handles or alt-measuring
      if (altPressed && selectedIds.length === 1) {
        const hovered = await resolveHit(wx, wy, true);
        setHoverMeasureId(hovered);
      }
      if (selectedIds.length === 1 && (tool === 'select' || tool === 'scale')) {
        const node = page.nodes[selectedIds[0]];
        if (node && !node.locked) {
          const hit = detectBoxHandle(
            wx,
            wy,
            {
              x: getWorldX(page, node),
              y: getWorldY(page, node),
              width: node.width,
              height: node.height,
            },
            node.rotation_deg,
          );
          if (hit.resize) {
            const map: Record<string, string> = {
              nw: 'nwse-resize',
              se: 'nwse-resize',
              ne: 'nesw-resize',
              sw: 'nesw-resize',
              n: 'ns-resize',
              s: 'ns-resize',
              e: 'ew-resize',
              w: 'ew-resize',
            };
            setCursorStyle(map[hit.resize] || 'pointer');
            return;
          }
          if (hit.rotate) {
            setCursorStyle('crosshair');
            return;
          }
        }
      }
      setCursorStyle(spacePressed || tool === 'hand' ? 'grab' : tool === 'select' ? 'default' : 'crosshair');
      return;
    }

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
    } else if (d.kind === 'pen_drag') {
      setPenPoints((prev) =>
        prev.map((pt, idx) =>
          idx === d.index
            ? {
                ...pt,
                handleOut: [wx - pt.x, wy - pt.y],
                handleIn: [pt.x - wx, pt.y - wy],
              }
            : pt,
        ),
      );
    } else if (d.kind === 'pencil') {
      const last = d.points[d.points.length - 1];
      if (Math.hypot(wx - last[0], wy - last[1]) >= 2.5 / viewport.zoom) {
        d.points.push([wx, wy]);
        setPencilPreview([...d.points]);
      }
    } else if (d.kind === 'create') {
      d.curWx = wx;
      d.curWy = wy;
      let w = Math.abs(wx - d.startWx);
      let h = Math.abs(wy - d.startWy);
      if (e.shiftKey) {
        const m = Math.max(w, h);
        w = m;
        h = m;
      }
      setDraftBox({
        x: wx >= d.startWx ? d.startWx : d.startWx - w,
        y: wy >= d.startWy ? d.startWy : d.startWy - h,
        w,
        h,
      });
      if (findDropContainer) {
        const cont = await findDropContainer(d.startWx, d.startWy, []);
        setDropTargetId(cont);
      }
    } else if (d.kind === 'proto_noodle') {
      d.curWx = wx;
      d.curWy = wy;
      const source = page.nodes[d.sourceId];
      const sx = source ? getWorldX(page, source) + source.width : d.curWx;
      const sy = source ? getWorldY(page, source) + source.height / 2 : d.curWy;
      const hitTarget = await resolveHit(wx, wy, false);
      const validTarget =
        hitTarget &&
        hitTarget !== d.sourceId &&
        ['FRAME', 'COMPONENT', 'SLIDE'].includes(page.nodes[hitTarget]?.kind || '')
          ? hitTarget
          : null;
      setProtoWirePreview({ sx, sy, ex: wx, ey: wy, targetId: validTarget });
    } else if (d.kind === 'move') {
      d.moved = true;
      let dx = wx - d.startWx;
      let dy = wy - d.startWy;
      if (e.shiftKey) {
        if (Math.abs(dx) > Math.abs(dy)) dy = 0;
        else dx = 0;
      }
      const primaryOrig = d.origPositions.find((p) => p.id === d.primaryId) ?? d.origPositions[0];
      const snap = await computeSnap(primaryOrig.id, primaryOrig.x + dx, primaryOrig.y + dy);
      setGuides(snap.guides);
      const finalDx = Math.round((dx + snap.dx) * 10) / 10;
      const finalDy = Math.round((dy + snap.dy) * 10) / 10;

      if (findDropContainer && d.origPositions.length === 1) {
        const cont = await findDropContainer(
          wx,
          wy,
          d.origPositions.map((p) => p.id),
        );
        setDropTargetId(cont !== primaryOrig.parentId ? cont : null);
      }

      const updates = d.origPositions.map((p) => [
        p.id,
        { x: Math.round(p.x + finalDx), y: Math.round(p.y + finalDy) },
      ]);
      scheduleDispatch(() =>
        onDispatch({ type: 'BATCH_UPDATE_NODES', updates, record_history: false }),
      );
    } else if (d.kind === 'resize') {
      const rad = (-d.rotationDeg * Math.PI) / 180;
      const rdx = wx - d.startWx;
      const rdy = wy - d.startWy;
      const dx = rdx * Math.cos(rad) - rdy * Math.sin(rad);
      const dy = rdx * Math.sin(rad) + rdy * Math.cos(rad);

      if (d.isScaleTool) {
        const factor = Math.max(
          0.1,
          Math.min(10, (d.origW + (d.handle.includes('w') ? -dx : dx)) / d.origW),
        );
        const nw = Math.max(4, Math.round(d.origW * factor));
        const nh = Math.max(4, Math.round(d.origH * factor));
        scheduleDispatch(() =>
          onDispatch({
            type: 'UPDATE_NODE',
            node_id: d.nodeId,
            patch: { width: nw, height: nh },
            record_history: false,
          }),
        );
        return;
      }

      let nx = d.origX;
      let ny = d.origY;
      let nw = d.origW;
      let nh = d.origH;
      if (d.handle.includes('e')) nw = Math.max(4, d.origW + dx);
      if (d.handle.includes('s')) nh = Math.max(4, d.origH + dy);
      if (d.handle.includes('w')) {
        nw = Math.max(4, d.origW - dx);
        nx = d.origX + (d.origW - nw);
      }
      if (d.handle.includes('n')) {
        nh = Math.max(4, d.origH - dy);
        ny = d.origY + (d.origH - nh);
      }
      if ((e.shiftKey || d.aspectRatioLocked) && d.origH > 0) {
        const ratio = d.origW / d.origH;
        if (d.handle === 'n' || d.handle === 's') {
          nw = Math.max(4, nh * ratio);
        } else {
          nh = Math.max(4, nw / ratio);
        }
      }
      scheduleDispatch(() =>
        onDispatch({
          type: 'UPDATE_NODE',
          node_id: d.nodeId,
          patch: { x: Math.round(nx), y: Math.round(ny), width: Math.round(nw), height: Math.round(nh) },
          record_history: false,
        }),
      );
    } else if (d.kind === 'resize_multi') {
      const dx = wx - d.startWx;
      const dy = wy - d.startWy;
      let bx = d.origBox.x;
      let by = d.origBox.y;
      let bw = d.origBox.width;
      let bh = d.origBox.height;
      if (d.handle.includes('e')) bw = Math.max(8, d.origBox.width + dx);
      if (d.handle.includes('s')) bh = Math.max(8, d.origBox.height + dy);
      if (d.handle.includes('w')) {
        bw = Math.max(8, d.origBox.width - dx);
        bx = d.origBox.x + (d.origBox.width - bw);
      }
      if (d.handle.includes('n')) {
        bh = Math.max(8, d.origBox.height - dy);
        by = d.origBox.y + (d.origBox.height - bh);
      }
      const sx = bw / d.origBox.width;
      const sy = bh / d.origBox.height;
      const updates = d.items.map((item) => [
        item.id,
        {
          x: Math.round(bx + (item.x - d.origBox.x) * sx),
          y: Math.round(by + (item.y - d.origBox.y) * sy),
          width: Math.max(4, Math.round(item.width * sx)),
          height: Math.max(4, Math.round(item.height * sy)),
        },
      ]);
      scheduleDispatch(() =>
        onDispatch({ type: 'BATCH_UPDATE_NODES', updates, record_history: false }),
      );
    } else if (d.kind === 'rotate') {
      const curAngle = (Math.atan2(wy - d.centerY, wx - d.centerX) * 180) / Math.PI;
      let nextRot = d.origRotationDeg + (curAngle - d.startAngleDeg);
      if (e.shiftKey) nextRot = Math.round(nextRot / 15) * 15;
      nextRot = Math.round(((nextRot % 360) + 360) % 360);
      setRotateHud(nextRot);
      scheduleDispatch(() =>
        onDispatch({
          type: 'UPDATE_NODE',
          node_id: d.nodeId,
          patch: { rotation_deg: nextRot },
          record_history: false,
        }),
      );
    } else if (d.kind === 'vector_vertex') {
      const node = page.nodes[d.nodeId];
      if (!node?.vector_network) return;
      const net = {
        ...node.vector_network,
        vertices: node.vector_network.vertices.map((v, i) =>
          i === d.vertexIdx
            ? { ...v, x: Math.round(wx - d.nodeWorldX), y: Math.round(wy - d.nodeWorldY) }
            : v,
        ),
      };
      scheduleDispatch(() =>
        onDispatch({
          type: 'UPDATE_NODE',
          node_id: d.nodeId,
          patch: { vector_network: net },
          record_history: false,
        }),
      );
    } else if (d.kind === 'vector_handle') {
      const node = page.nodes[d.nodeId];
      if (!node?.vector_network) return;
      const seg = node.vector_network.segments[d.segIdx];
      const anchor = node.vector_network.vertices[d.which === 'start' ? seg.start : seg.end];
      if (!anchor) return;
      const tx = Math.round(wx - d.nodeWorldX - anchor.x);
      const ty = Math.round(wy - d.nodeWorldY - anchor.y);
      const net = {
        ...node.vector_network,
        segments: node.vector_network.segments.map((s, i) =>
          i === d.segIdx
            ? d.which === 'start'
              ? { ...s, tangent_start: [tx, ty] as [number, number] }
              : { ...s, tangent_end: [tx, ty] as [number, number] }
            : s,
        ),
      };
      scheduleDispatch(() =>
        onDispatch({
          type: 'UPDATE_NODE',
          node_id: d.nodeId,
          patch: { vector_network: net },
          record_history: false,
        }),
      );
    }
  };

  const handlePointerUp = async (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    setGuides([]);
    setMarqueeRect(null);
    setDraftBox(null);
    setPencilPreview([]);
    setRotateHud(null);
    const activeDropTarget = dropTargetId;
    setDropTargetId(null);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setCursorStyle(spacePressed || tool === 'hand' ? 'grab' : tool === 'select' ? 'default' : 'crosshair');

    if (!d) return;

    if (d.kind === 'move' && d.moved && findDropContainer && d.origPositions.length === 1) {
      const movedId = d.origPositions[0].id;
      const movedNode = page.nodes[movedId];
      if (movedNode && movedNode.kind !== 'SECTION' && movedNode.kind !== 'SLIDE') {
        const [wx, wy] = screenToWorld(e.clientX, e.clientY);
        const nextParent = await findDropContainer(wx, wy, [movedId]);
        if (nextParent !== movedNode.parent_id) {
          await onDispatch({
            type: 'REPARENT_KEEPING_WORLD',
            node_id: movedId,
            new_parent_id: nextParent,
            index: null,
          });
        }
      }
    } else if (d.kind === 'marquee') {
      const rx = Math.min(d.startWx, d.curWx);
      const ry = Math.min(d.startWy, d.curWy);
      const rw = Math.abs(d.curWx - d.startWx);
      const rh = Math.abs(d.curWy - d.startWy);
      if (rw > 4 || rh > 4) {
        const hits = await hitTestBox(rx, ry, rw, rh);
        onSelect(hits);
      }
    } else if (d.kind === 'pencil') {
      const simplified = simplifyPolyline(d.points, 2.5 / viewport.zoom);
      const first = simplified[0];
      const parentId =
        first && findDropContainer ? await findDropContainer(first[0], first[1], []) : null;
      await commitVectorPoints(
        simplified.map(([x, y]) => ({ x, y, handleOut: [0, 0], handleIn: [0, 0] })),
        false,
        'Freehand Stroke',
        parentId,
      );
      onToolComplete();
    } else if (d.kind === 'proto_noodle') {
      const wire = protoWirePreview;
      setProtoWirePreview(null);
      if (wire?.targetId) {
        const src = page.nodes[d.sourceId];
        if (src) {
          await onDispatch({
            type: 'UPDATE_NODE',
            node_id: src.id,
            patch: {
              interactions: [
                ...src.interactions,
                {
                  id: `int_${Date.now()}`,
                  trigger: 'ON_CLICK',
                  action: { type: 'NAVIGATE', target_frame_id: wire.targetId },
                  transition: 'SMART_ANIMATE',
                  duration_ms: 240,
                },
              ],
            },
            record_history: true,
          });
        }
      }
    } else if (d.kind === 'create') {
      const [wx, wy] = screenToWorld(e.clientX, e.clientY);
      const x = Math.min(d.startWx, d.curWx);
      const y = Math.min(d.startWy, d.curWy);
      let w = Math.abs(d.curWx - d.startWx);
      let h = Math.abs(d.curWy - d.startWy);
      if (e.shiftKey) {
        const m = Math.max(w, h);
        w = m;
        h = m;
      }

      const defaultW =
        d.tool === 'slide'
          ? 960
          : d.tool === 'section'
            ? 560
            : d.tool === 'sticky'
              ? 200
              : d.tool === 'frame'
                ? 390
                : d.tool === 'slice'
                  ? 240
                  : 160;
      const defaultH =
        d.tool === 'slide'
          ? 540
          : d.tool === 'section'
            ? 420
            : d.tool === 'sticky'
              ? 160
              : d.tool === 'frame'
                ? 320
                : d.tool === 'slice'
                  ? 180
                  : 100;
      const finalW = w < 8 ? defaultW : Math.round(w);
      const finalH = h < 8 ? defaultH : Math.round(h);

      const kindMap: Record<string, StudioNode['kind']> = {
        frame: 'FRAME',
        section: 'SECTION',
        slice: 'SLICE',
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
      const parentId =
        kind === 'SECTION' || kind === 'SLIDE' || kind === 'CONNECTOR'
          ? null
          : activeDropTarget ?? (findDropContainer ? await findDropContainer(x + 4, y + 4, []) : null);
      const parentNode = parentId ? page.nodes[parentId] : null;
      const localX = parentNode ? Math.round(x - getWorldX(page, parentNode)) : Math.round(x);
      const localY = parentNode ? Math.round(y - getWorldY(page, parentNode)) : Math.round(y);

      const node = makeDefaultNode(
        kind,
        `${kind.charAt(0)}${kind.slice(1).toLowerCase()}`,
        localX,
        localY,
        finalW,
        finalH,
      );
      if (kind === 'TEXT') {
        const parentFill = parentNode?.fills?.[0];
        const parentIsLight =
          parentFill?.type === 'SOLID' &&
          0.299 * parentFill.color.r + 0.587 * parentFill.color.g + 0.114 * parentFill.color.b > 0.55;
        if (parentIsLight || (!parentNode && theme === 'light')) {
          node.fills = [{ type: 'SOLID', color: { r: 0.118, g: 0.118, b: 0.118, a: 1 }, visible: true }];
        }
      }
      if (kind === 'CONNECTOR') {
        const endSnapId = await resolveHit(wx, wy, false);
        node.connector_start_id = d.startSnapId;
        node.connector_end_id = endSnapId && endSnapId !== d.startSnapId ? endSnapId : null;
      }
      await onDispatch({ type: 'CREATE_NODE', node, parent_id: parentId });
      if (kind === 'TEXT') {
        setEditingTextId(node.id);
        setEditingTextVal(node.text || '');
      }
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
    const hitId = await resolveHit(wx, wy, true);
    if (!hitId) {
      setScopeId(null);
      setEditingVectorId(null);
      return;
    }
    const node = page.nodes[hitId];
    if (!node) return;
    if (node.kind === 'TEXT' || node.kind === 'STICKY_NOTE') {
      setEditingTextId(node.id);
      setEditingTextVal(node.text || '');
    } else if (node.kind === 'VECTOR') {
      onSelect([node.id]);
      setEditingVectorId(node.id);
    } else if (node.kind === 'GROUP' || node.kind === 'INSTANCE') {
      setScopeId(node.id);
      const deepHit = await resolveHit(wx, wy, true);
      if (deepHit) onSelect([deepHit]);
    }
  };

  const handleContextMenu = async (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const [wx, wy] = screenToWorld(e.clientX, e.clientY);
    const hitId = await resolveHit(wx, wy, e.ctrlKey || e.metaKey);
    onContextMenuCanvas(e, hitId);
  };

  const editingNode = editingTextId ? page.nodes[editingTextId] : null;
  const isEmptyPage = Object.keys(page.nodes).length === 0;

  return (
    <div ref={containerRef} className="canvas-stage">
      <canvas
        ref={canvasRef}
        className="canvas-element"
        style={{ cursor: cursorStyle }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        onDoubleClick={handleDoubleClick}
        onContextMenu={handleContextMenu}
      />

      {isEmptyPage && tool === 'select' && (
        <div className="canvas-empty-hint">
          <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
            Clean Canvas — {page.name}
          </div>
          <div>
            Press <kbd>F</kbd> for Frame, <kbd>R</kbd> for Rectangle, <kbd>O</kbd> for Ellipse, <kbd>T</kbd> for Text, or <kbd>P</kbd> for Pen.
          </div>
        </div>
      )}

      {rotateHud !== null && (
        <div className="canvas-banner" style={{ top: 12 }}>
          <span className="statusbar-mono">Rotation: {rotateHud}° (Hold Shift for 15° snap)</span>
        </div>
      )}

      {editingVectorId && page.nodes[editingVectorId]?.vector_network && (
        <div className="canvas-banner">
          <span>Vector Edit Mode: Drag vertices or Bezier tangent handles.</span>
          <button
            type="button"
            className="icon-btn subtle"
            onClick={() => {
              const vnNode = page.nodes[editingVectorId];
              const net = vnNode?.vector_network;
              if (!net || net.vertices.length < 3) return;
              const isClosed = net.regions.length > 0;
              const nextSegs = [...net.segments];
              let nextRegions = net.regions;
              if (isClosed) {
                nextRegions = [];
              } else {
                const lastIdx = net.vertices.length - 1;
                if (!nextSegs.some((s) => (s.start === lastIdx && s.end === 0) || (s.start === 0 && s.end === lastIdx))) {
                  nextSegs.push({ start: lastIdx, end: 0, tangent_start: [0, 0], tangent_end: [0, 0] });
                }
                nextRegions = [{ loops: [net.vertices.map((_, i) => i)], winding_rule: 'NON_ZERO' }];
              }
              void onDispatch({
                type: 'UPDATE_NODE',
                node_id: editingVectorId,
                patch: { vector_network: { ...net, segments: nextSegs, regions: nextRegions } },
                record_history: true,
              });
            }}
          >
            {page.nodes[editingVectorId].vector_network!.regions.length > 0 ? 'Open Path' : 'Close Path'}
          </button>
          <button type="button" className="icon-btn primary" onClick={() => setEditingVectorId(null)}>
            Done
          </button>
        </div>
      )}

      {tool === 'pen' && (
        <div className="canvas-banner">
          <span>
            Pen Tool: Click for corner, click &amp; drag for Bezier curves ({penPoints.length} pts). Click start point or press Enter to finish.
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
            fontWeight: editingNode.text_style?.font_weight ?? 500,
            lineHeight: `${(editingNode.text_style?.line_height ?? 22) * viewport.zoom}px`,
            fontFamily: editingNode.text_style?.font_family ?? 'Inter, sans-serif',
            color:
              editingNode.fills[0]?.type === 'SOLID'
                ? `rgba(${Math.round(editingNode.fills[0].color.r * 255)}, ${Math.round(editingNode.fills[0].color.g * 255)}, ${Math.round(editingNode.fills[0].color.b * 255)}, ${editingNode.fills[0].color.a})`
                : 'var(--text-primary)',
          }}
          value={editingTextVal}
          onChange={(e) => setEditingTextVal(e.target.value)}
          onKeyDown={async (e) => {
            if (e.key === 'Escape') {
              setEditingTextId(null);
            } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              await onDispatch({
                type: 'UPDATE_NODE',
                node_id: editingNode.id,
                patch: { text: editingTextVal },
                record_history: true,
              });
              setEditingTextId(null);
            }
          }}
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
  const isSlice = kind === 'SLICE';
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
    flip_x: false,
    flip_y: false,
    aspect_ratio_locked: false,
    visible: true,
    locked: false,
    opacity: 1,
    blend_mode: 'NORMAL',
    clip_content: isFrame,
    fills: isLine || isSlice
      ? []
      : [
          {
            type: 'SOLID',
            color: isFrame
              ? { r: 1, g: 1, b: 1, a: 1 }
              : isSection
                ? { r: 0.22, g: 0.22, b: 0.22, a: 0.45 }
                : isSticky
                  ? { r: 0.96, g: 0.85, b: 0.48, a: 1 }
                  : isText
                    ? { r: 0.95, g: 0.95, b: 0.95, a: 1 }
                    : { r: 0.851, g: 0.851, b: 0.851, a: 1 },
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
        : isSlice
          ? [
              {
                paint: { type: 'SOLID', color: { r: 0.208, g: 0.722, b: 0.506, a: 1 }, visible: true },
                weight: 1.2,
                align: 'INSIDE',
                cap: 'BUTT',
                join: 'MITER',
                dash_pattern: [4, 4],
                visible: true,
              },
            ]
          : [],
    effects: [],
    corner_radii:
      isSticky || isSection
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
    text_auto_resize: 'FIXED',
    text_decoration: 'NONE',
    image_scale_mode: 'FILL',
    vector_network: null,
    polygon_sides: kind === 'STAR' ? 5 : 3,
    star_inner_ratio: 0.45,
    component_id: null,
    variant_properties: {},
    bound_variables: {},
    applied_styles: {},
    interactions: [],
    dev: { ready_for_dev: false, notes: '', links: [] },
  };
}

function drawDimensionPill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  label: string,
  zoom: number,
  color: string,
): void {
  ctx.save();
  ctx.font = `500 ${11 / zoom}px Inter, sans-serif`;
  const textW = ctx.measureText(label).width;
  const padX = 5 / zoom;
  const h = 16 / zoom;
  const w = textW + padX * 2;
  const r = 3 / zoom;
  const x = cx - w / 2;
  const y = topY;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, y + h / 2 + 0.3 / zoom);
  ctx.restore();
}

function drawSelectionHandles(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom: number,
  color: string,
): void {
  const hs = 7 / zoom;
  const pts: Array<[number, number]> = [
    [x, y],
    [x + w / 2, y],
    [x + w, y],
    [x + w, y + h / 2],
    [x + w, y + h],
    [x + w / 2, y + h],
    [x, y + h],
    [x, y + h / 2],
  ];
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2 / zoom;
  for (const [hx, hy] of pts) {
    ctx.fillRect(hx - hs / 2, hy - hs / 2, hs, hs);
    ctx.strokeRect(hx - hs / 2, hy - hs / 2, hs, hs);
  }
}

function drawMeasurementGuides(
  ctx: CanvasRenderingContext2D,
  page: Page,
  a: StudioNode,
  b: StudioNode,
  zoom: number,
): void {
  const ax = getWorldX(page, a);
  const ay = getWorldY(page, a);
  const bx = getWorldX(page, b);
  const by = getWorldY(page, b);

  ctx.save();
  ctx.strokeStyle = '#E36B72';
  ctx.fillStyle = '#E36B72';
  ctx.lineWidth = 1 / zoom;
  ctx.font = `600 ${10 / zoom}px "JetBrains Mono", monospace`;

  const drawBadge = (x1: number, y1: number, x2: number, y2: number, val: number) => {
    if (Math.abs(val) < 0.5) return;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const label = String(Math.round(Math.abs(val)));
    const padX = 4 / zoom;
    const bw = ctx.measureText(label).width + padX * 2;
    const bh = 14 / zoom;
    ctx.fillStyle = '#E36B72';
    ctx.fillRect(mx - bw / 2, my - bh / 2, bw, bh);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, mx, my);
  };

  if (b.id === a.parent_id) {
    drawBadge(bx, ay + a.height / 2, ax, ay + a.height / 2, a.x);
    drawBadge(ax + a.width, ay + a.height / 2, bx + b.width, ay + a.height / 2, b.width - (a.x + a.width));
    drawBadge(ax + a.width / 2, by, ax + a.width / 2, ay, a.y);
    drawBadge(ax + a.width / 2, ay + a.height, ax + a.width / 2, by + b.height, b.height - (a.y + a.height));
  } else {
    const midY = ay + a.height / 2;
    if (ax > bx + b.width) drawBadge(bx + b.width, midY, ax, midY, ax - (bx + b.width));
    else if (bx > ax + a.width) drawBadge(ax + a.width, midY, bx, midY, bx - (ax + a.width));

    const midX = ax + a.width / 2;
    if (ay > by + b.height) drawBadge(midX, by + b.height, midX, ay, ay - (by + b.height));
    else if (by > ay + a.height) drawBadge(midX, ay + a.height, midX, by, by - (ay + a.height));
  }
  ctx.restore();
}

function drawRulers(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  viewport: ViewportState,
  theme: 'dark' | 'light',
  selectedIds: string[],
  page: Page,
): void {
  const rulerSize = 20;
  ctx.save();
  ctx.fillStyle = theme === 'light' ? '#FFFFFF' : '#2C2C2C';
  ctx.fillRect(0, 0, width, rulerSize);
  ctx.fillRect(0, 0, rulerSize, height);

  ctx.strokeStyle = theme === 'light' ? '#E6E6E6' : '#3D3D3D';
  ctx.beginPath();
  ctx.moveTo(0, rulerSize);
  ctx.lineTo(width, rulerSize);
  ctx.moveTo(rulerSize, 0);
  ctx.lineTo(rulerSize, height);
  ctx.stroke();

  // Selection highlight band on rulers
  if (selectedIds.length > 0) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const id of selectedIds) {
      const n = page.nodes[id];
      if (!n) continue;
      const wx = getWorldX(page, n);
      const wy = getWorldY(page, n);
      minX = Math.min(minX, wx);
      minY = Math.min(minY, wy);
      maxX = Math.max(maxX, wx + n.width);
      maxY = Math.max(maxY, wy + n.height);
    }
    if (Number.isFinite(minX)) {
      ctx.fillStyle = 'rgba(13, 153, 255, 0.24)';
      const sx1 = (minX - viewport.x) * viewport.zoom;
      const sx2 = (maxX - viewport.x) * viewport.zoom;
      ctx.fillRect(Math.max(rulerSize, sx1), 0, Math.max(1, sx2 - Math.max(rulerSize, sx1)), rulerSize);
      const sy1 = (minY - viewport.y) * viewport.zoom;
      const sy2 = (maxY - viewport.y) * viewport.zoom;
      ctx.fillRect(0, Math.max(rulerSize, sy1), rulerSize, Math.max(1, sy2 - Math.max(rulerSize, sy1)));
    }
  }

  const targetStep = 80 / viewport.zoom;
  const pow = Math.pow(10, Math.floor(Math.log10(Math.max(1, targetStep))));
  const step = targetStep / pow > 5 ? 10 * pow : targetStep / pow > 2 ? 5 * pow : 2 * pow;

  ctx.fillStyle = theme === 'light' ? '#777A89' : '#9294A3';
  ctx.strokeStyle = theme === 'light' ? '#C7C9D5' : '#555766';
  ctx.font = '9px "JetBrains Mono", monospace';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  const startX = Math.floor(viewport.x / step) * step;
  const endX = viewport.x + width / viewport.zoom;
  for (let wx = startX; wx <= endX; wx += step) {
    const sx = (wx - viewport.x) * viewport.zoom;
    if (sx < rulerSize) continue;
    ctx.beginPath();
    ctx.moveTo(sx, rulerSize - 6);
    ctx.lineTo(sx, rulerSize);
    ctx.stroke();
    ctx.fillText(String(Math.round(wx)), sx + 3, 2);
  }

  const startY = Math.floor(viewport.y / step) * step;
  const endY = viewport.y + height / viewport.zoom;
  for (let wy = startY; wy <= endY; wy += step) {
    const sy = (wy - viewport.y) * viewport.zoom;
    if (sy < rulerSize) continue;
    ctx.beginPath();
    ctx.moveTo(rulerSize - 6, sy);
    ctx.lineTo(rulerSize, sy);
    ctx.stroke();
    ctx.save();
    ctx.translate(2, sy + 3);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(String(Math.round(wy)), -18, 0);
    ctx.restore();
  }

  ctx.fillStyle = theme === 'light' ? '#FFFFFF' : '#2C2C2C';
  ctx.fillRect(0, 0, rulerSize, rulerSize);
  ctx.restore();
}

function blendModeToCanvasOp(mode?: BlendMode): GlobalCompositeOperation {
  switch (mode) {
    case 'MULTIPLY':
      return 'multiply';
    case 'SCREEN':
      return 'screen';
    case 'OVERLAY':
      return 'overlay';
    case 'DARKEN':
      return 'darken';
    case 'LIGHTEN':
      return 'lighten';
    case 'COLOR_DODGE':
      return 'color-dodge';
    case 'COLOR_BURN':
      return 'color-burn';
    case 'HARD_LIGHT':
      return 'hard-light';
    case 'SOFT_LIGHT':
      return 'soft-light';
    case 'DIFFERENCE':
      return 'difference';
    case 'EXCLUSION':
      return 'exclusion';
    default:
      return 'source-over';
  }
}

export function drawCommand(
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
  ctx.globalCompositeOperation = blendModeToCanvasOp(cmd.blend_mode);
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
  if (cmd.flip_x || cmd.flip_y) {
    ctx.scale(cmd.flip_x ? -1 : 1, cmd.flip_y ? -1 : 1);
  }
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
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${ts.letter_spacing}px`;
    }
    ctx.textBaseline = 'top';
    drawWrappedText(
      ctx,
      cmd.text,
      0,
      0,
      cmd.text_auto_resize === 'AUTO_WIDTH' ? 100000 : cmd.width,
      ts.line_height,
      ts.text_align,
      cmd.text_decoration,
      ts.font_size,
    );
    ctx.restore();
    return;
  }

  if (cmd.geometry.shape === 'LINE') {
    const stroke = cmd.strokes[0];
    ctx.strokeStyle = stroke ? paintToCanvasStyle(ctx, stroke.paint, cmd.width, cmd.height) : '#C2C3CE';
    ctx.lineWidth = stroke?.weight ?? 2;
    ctx.lineCap = (stroke?.cap?.toLowerCase() as CanvasLineCap) || 'round';
    ctx.setLineDash(stroke?.dash_pattern ?? []);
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
      ctx.lineCap = (s.cap?.toLowerCase() as CanvasLineCap) || 'round';
      ctx.lineJoin = (s.join?.toLowerCase() as CanvasLineJoin) || 'round';
      ctx.setLineDash(s.dash_pattern);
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
        const mode = cmd.image_scale_mode || 'FILL';
        if (mode === 'TILE') {
          const pat = ctx.createPattern(img, 'repeat');
          if (pat) {
            ctx.fillStyle = pat;
            ctx.fillRect(0, 0, cmd.width, cmd.height);
          }
        } else if (mode === 'FIT') {
          const scale = Math.min(cmd.width / img.naturalWidth, cmd.height / img.naturalHeight);
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          ctx.drawImage(img, (cmd.width - dw) / 2, (cmd.height - dh) / 2, dw, dh);
        } else if (mode === 'FILL') {
          const scale = Math.max(cmd.width / img.naturalWidth, cmd.height / img.naturalHeight);
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          ctx.drawImage(img, (cmd.width - dw) / 2, (cmd.height - dh) / 2, dw, dh);
        } else {
          ctx.drawImage(img, 0, 0, cmd.width, cmd.height);
        }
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
    ctx.lineCap = (s.cap?.toLowerCase() as CanvasLineCap) || 'butt';
    ctx.lineJoin = (s.join?.toLowerCase() as CanvasLineJoin) || 'miter';
    ctx.setLineDash(s.dash_pattern);
    if (s.align === 'INSIDE') {
      ctx.save();
      ctx.clip();
      ctx.lineWidth = s.weight * 2;
      ctx.stroke();
      ctx.restore();
    } else if (s.align === 'OUTSIDE') {
      ctx.lineWidth = s.weight * 2;
      ctx.stroke();
    } else {
      ctx.lineWidth = s.weight;
      ctx.stroke();
    }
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
  decoration = 'NONE',
  fontSize = 16,
): void {
  const paragraphs = text.split('\n');
  let cursorY = y;
  for (const para of paragraphs) {
    const words = para.split(' ');
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        drawAlignedLine(ctx, line, x, cursorY, maxWidth, align, decoration, fontSize);
        line = word;
        cursorY += lineHeight;
      } else {
        line = test;
      }
    }
    drawAlignedLine(ctx, line, x, cursorY, maxWidth, align, decoration, fontSize);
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
  decoration = 'NONE',
  fontSize = 16,
): void {
  const w = ctx.measureText(line).width;
  let drawX = x;
  if (align === 'CENTER') {
    ctx.textAlign = 'center';
    drawX = x + maxWidth / 2;
    ctx.fillText(line, drawX, y);
    drawX -= w / 2;
  } else if (align === 'RIGHT') {
    ctx.textAlign = 'right';
    drawX = x + maxWidth;
    ctx.fillText(line, drawX, y);
    drawX -= w;
  } else {
    ctx.textAlign = 'left';
    ctx.fillText(line, x, y);
  }
  if (decoration === 'UNDERLINE' || decoration === 'STRIKETHROUGH') {
    const ly = decoration === 'UNDERLINE' ? y + fontSize * 1.05 : y + fontSize * 0.55;
    ctx.strokeStyle = ctx.fillStyle as string;
    ctx.lineWidth = Math.max(1, fontSize * 0.07);
    ctx.beginPath();
    ctx.moveTo(drawX, ly);
    ctx.lineTo(drawX + w, ly);
    ctx.stroke();
  }
}

function simplifyPolyline(pts: Array<[number, number]>, eps: number): Array<[number, number]> {
  if (pts.length <= 2) return pts;
  let maxDist = 0;
  let idx = 0;
  const first = pts[0];
  const last = pts[pts.length - 1];
  const dx = last[0] - first[0];
  const dy = last[1] - first[1];
  const lenSq = dx * dx + dy * dy;

  for (let i = 1; i < pts.length - 1; i += 1) {
    const p = pts[i];
    const dist =
      lenSq < 1e-6
        ? Math.hypot(p[0] - first[0], p[1] - first[1])
        : Math.abs(dy * p[0] - dx * p[1] + last[0] * first[1] - last[1] * first[0]) /
          Math.sqrt(lenSq);
    if (dist > maxDist) {
      maxDist = dist;
      idx = i;
    }
  }
  if (maxDist > eps) {
    const left = simplifyPolyline(pts.slice(0, idx + 1), eps);
    const right = simplifyPolyline(pts.slice(idx), eps);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}
