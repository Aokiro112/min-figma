export type NodeKind =
  | 'FRAME'
  | 'SECTION'
  | 'GROUP'
  | 'SLICE'
  | 'RECTANGLE'
  | 'ELLIPSE'
  | 'LINE'
  | 'ARROW'
  | 'POLYGON'
  | 'STAR'
  | 'VECTOR'
  | 'TEXT'
  | 'IMAGE'
  | 'STICKY_NOTE'
  | 'CONNECTOR'
  | 'SLIDE'
  | 'COMPONENT'
  | 'COMPONENT_SET'
  | 'INSTANCE';

export type StudioMode = 'design' | 'draw' | 'whiteboard' | 'slides' | 'dev';

export type NavRailTab = 'files' | 'layers' | 'assets' | 'variables' | 'plugins' | 'search' | 'comments';

export type InspectorTab = 'design' | 'prototype' | 'dev';

export type ToolKind =
  | 'select'
  | 'hand'
  | 'scale'
  | 'frame'
  | 'section'
  | 'slice'
  | 'rectangle'
  | 'ellipse'
  | 'line'
  | 'arrow'
  | 'polygon'
  | 'star'
  | 'pen'
  | 'pencil'
  | 'text'
  | 'sticky'
  | 'connector'
  | 'slide'
  | 'comment';

export type BlendMode =
  | 'NORMAL'
  | 'MULTIPLY'
  | 'SCREEN'
  | 'OVERLAY'
  | 'DARKEN'
  | 'LIGHTEN'
  | 'COLOR_DODGE'
  | 'COLOR_BURN'
  | 'HARD_LIGHT'
  | 'SOFT_LIGHT'
  | 'DIFFERENCE'
  | 'EXCLUSION';

export type TextAutoResize = 'FIXED' | 'AUTO_WIDTH' | 'AUTO_HEIGHT';
export type TextDecoration = 'NONE' | 'UNDERLINE' | 'STRIKETHROUGH';
export type ImageScaleMode = 'FILL' | 'FIT' | 'CROP' | 'TILE';

export interface AppliedStyles {
  fill_style_id?: string | null;
  text_style_id?: string | null;
  effect_style_id?: string | null;
}

export interface PrototypeSettings {
  device: string;
  orientation: string;
  background: Color;
  starting_frame_id?: string | null;
}

export interface DocumentVersion {
  id: string;
  label: string;
  created_at: string;
  snapshot_json: string;
}

export interface DocumentStats {
  total_nodes: number;
  active_page_nodes: number;
  page_count: number;
  estimated_bytes: number;
}

export interface RecentFileEntry {
  path: string;
  name: string;
  updatedAt: string;
  byteSize: number;
  nodeCount: number;
  pageCount: number;
}

export interface Color {
  r: number;
  g: number;
  b: number;
  a: number;
}

export type Paint =
  | { type: 'SOLID'; color: Color; variable_id?: string | null; visible?: boolean }
  | { type: 'LINEAR_GRADIENT'; stops: Array<{ offset: number; color: Color }>; start: [number, number]; end: [number, number]; visible?: boolean }
  | { type: 'RADIAL_GRADIENT'; stops: Array<{ offset: number; color: Color }>; center: [number, number]; radius: number; visible?: boolean }
  | { type: 'IMAGE'; asset_id: string; visible?: boolean };

export interface Stroke {
  paint: Paint;
  weight: number;
  align: 'CENTER' | 'INSIDE' | 'OUTSIDE';
  cap: 'BUTT' | 'ROUND' | 'SQUARE';
  join: 'MITER' | 'ROUND' | 'BEVEL';
  dash_pattern: number[];
  visible: boolean;
}

export type Effect =
  | { type: 'DROP_SHADOW'; color: Color; offset_x: number; offset_y: number; blur: number; spread: number; visible: boolean }
  | { type: 'INNER_SHADOW'; color: Color; offset_x: number; offset_y: number; blur: number; spread: number; visible: boolean }
  | { type: 'LAYER_BLUR'; radius: number; visible: boolean };

export interface CornerRadii {
  top_left: number;
  top_right: number;
  bottom_right: number;
  bottom_left: number;
}

export type ConstraintAxis = 'MIN' | 'CENTER' | 'MAX' | 'STRETCH' | 'SCALE';

export interface Constraints {
  horizontal: ConstraintAxis;
  vertical: ConstraintAxis;
}

export type AutoLayoutMode = 'NONE' | 'HORIZONTAL' | 'VERTICAL' | 'GRID';
export type LayoutAlign = 'MIN' | 'CENTER' | 'MAX' | 'SPACE_BETWEEN' | 'STRETCH';
export type AxisSizing = 'FIXED' | 'HUG' | 'FILL';

export interface AutoLayout {
  mode: AutoLayoutMode;
  padding_top: number;
  padding_right: number;
  padding_bottom: number;
  padding_left: number;
  item_spacing: number;
  counter_axis_spacing: number;
  primary_align: LayoutAlign;
  counter_align: LayoutAlign;
  primary_sizing: AxisSizing;
  counter_sizing: AxisSizing;
  wrap: boolean;
  grid_columns: number;
}

export interface ChildLayoutProps {
  sizing_horizontal: AxisSizing;
  sizing_vertical: AxisSizing;
  positioning: 'AUTO' | 'ABSOLUTE';
  min_width?: number | null;
  max_width?: number | null;
  min_height?: number | null;
  max_height?: number | null;
}

export interface TextStyle {
  font_family: string;
  font_size: number;
  font_weight: number;
  line_height: number;
  letter_spacing: number;
  text_align: 'LEFT' | 'CENTER' | 'RIGHT' | 'JUSTIFY';
}

export interface VectorNetwork {
  vertices: Array<{ x: number; y: number; stroke_cap?: 'BUTT' | 'ROUND' | 'SQUARE' }>;
  segments: Array<{ start: number; end: number; tangent_start: [number, number]; tangent_end: [number, number] }>;
  regions: Array<{ loops: number[][]; winding_rule: 'NON_ZERO' | 'EVEN_ODD' }>;
}

export interface Interaction {
  id: string;
  trigger: 'ON_CLICK' | 'ON_HOVER' | 'ON_DRAG';
  action:
    | { type: 'NAVIGATE'; target_frame_id: string }
    | { type: 'OPEN_OVERLAY'; target_frame_id: string; backdrop_opacity: number }
    | { type: 'CLOSE_OVERLAY' }
    | { type: 'BACK' };
  transition: 'INSTANT' | 'DISSOLVE' | 'SLIDE_LEFT' | 'SLIDE_RIGHT' | 'SMART_ANIMATE';
  duration_ms: number;
}

export interface DevAnnotation {
  ready_for_dev: boolean;
  notes: string;
  links: Array<{ label: string; url: string }>;
}

export interface StudioNode {
  id: string;
  name: string;
  kind: NodeKind;
  parent_id: string | null;
  children: string[];
  x: number;
  y: number;
  width: number;
  height: number;
  rotation_deg: number;
  flip_x?: boolean;
  flip_y?: boolean;
  aspect_ratio_locked?: boolean;
  visible: boolean;
  locked: boolean;
  opacity: number;
  blend_mode?: BlendMode;
  clip_content: boolean;
  fills: Paint[];
  strokes: Stroke[];
  effects: Effect[];
  corner_radii: CornerRadii;
  constraints: Constraints;
  auto_layout: AutoLayout;
  child_layout: ChildLayoutProps;
  text: string | null;
  text_style: TextStyle | null;
  text_auto_resize?: TextAutoResize;
  text_decoration?: TextDecoration;
  image_scale_mode?: ImageScaleMode;
  vector_network: VectorNetwork | null;
  polygon_sides: number;
  star_inner_ratio: number;
  component_id: string | null;
  variant_properties?: Record<string, string>;
  bound_variables?: Record<string, string>;
  applied_styles?: AppliedStyles;
  interactions: Interaction[];
  dev: DevAnnotation;
  connector_start_id?: string | null;
  connector_end_id?: string | null;
  presenter_notes?: string | null;
}

export interface CommentMessage {
  id: string;
  author: string;
  text: string;
  created_at: string;
}

export interface CommentThread {
  id: string;
  x: number;
  y: number;
  node_id: string | null;
  resolved: boolean;
  messages: CommentMessage[];
}

export interface Page {
  id: string;
  name: string;
  background: Color;
  nodes: Record<string, StudioNode>;
  root_ids: string[];
  comments?: CommentThread[];
  prototype_settings?: PrototypeSettings;
}

export type VariableValue =
  | { type: 'COLOR'; value: Color }
  | { type: 'NUMBER'; value: number }
  | { type: 'STRING'; value: string }
  | { type: 'BOOLEAN'; value: boolean };

export interface VariableCollection {
  id: string;
  name: string;
  modes: Array<{ id: string; name: string }>;
  active_mode_id: string;
  variables: Array<{
    id: string;
    name: string;
    values_by_mode: Record<string, VariableValue>;
  }>;
}

export interface AssetEntry {
  id: string;
  mime_type: string;
  data_base64: string;
  width: number;
  height: number;
}

export interface SharedStyle {
  id: string;
  name: string;
  kind:
    | { type: 'COLOR'; paint: Paint }
    | { type: 'TEXT'; style: TextStyle }
    | { type: 'EFFECT'; effects: Effect[] };
}

export interface StudioDocument {
  schema_version: number;
  id: string;
  name: string;
  active_page_id: string;
  pages: Page[];
  collections: VariableCollection[];
  styles?: SharedStyle[];
  assets?: Record<string, AssetEntry>;
  versions?: DocumentVersion[];
}

export interface StudioState {
  document: StudioDocument;
  filePath: string | null;
  dirty: boolean;
  revision: number;
  stats?: DocumentStats;
}

export interface CommandOutcome {
  revision: number;
  created_ids: string[];
  can_undo: boolean;
  can_redo: boolean;
}

export type ResolvedPaint =
  | { kind: 'SOLID'; css: string }
  | { kind: 'LINEAR_GRADIENT'; start: [number, number]; end: [number, number]; stops: Array<[number, string]> }
  | { kind: 'RADIAL_GRADIENT'; center: [number, number]; radius: number; stops: Array<[number, string]> }
  | { kind: 'IMAGE'; asset_id: string };

export type RenderGeometry =
  | { shape: 'RECT'; radii: CornerRadii }
  | { shape: 'ELLIPSE' }
  | { shape: 'LINE'; arrow_end: boolean }
  | { shape: 'POLYGON'; points: Array<[number, number]> }
  | { shape: 'POLYLINE_SET'; polylines: Array<Array<[number, number]>>; closed_loops: Array<Array<[number, number]>> }
  | { shape: 'CONNECTOR'; start: [number, number]; end: [number, number] };

export type RenderCommand =
  | {
      op: 'PUSH_CLIP';
      node_id: string;
      x: number;
      y: number;
      width: number;
      height: number;
      rotation_deg: number;
      radii: CornerRadii;
    }
  | { op: 'POP_CLIP' }
  | {
      op: 'DRAW_NODE';
      node_id: string;
      name: string;
      node_kind: NodeKind;
      x: number;
      y: number;
      width: number;
      height: number;
      rotation_deg: number;
      opacity: number;
      blur_px: number;
      fills: ResolvedPaint[];
      strokes: Array<{
        paint: ResolvedPaint;
        weight: number;
        align: 'CENTER' | 'INSIDE' | 'OUTSIDE';
        cap: 'BUTT' | 'ROUND' | 'SQUARE';
        join: 'MITER' | 'ROUND' | 'BEVEL';
        dash_pattern: number[];
      }>;
      shadows: Array<{ css: string; offset_x: number; offset_y: number; blur: number; spread?: number; inner: boolean }>;
      geometry: RenderGeometry;
      text: string | null;
      text_style: TextStyle | null;
      flip_x?: boolean;
      flip_y?: boolean;
      blend_mode?: BlendMode;
      text_auto_resize?: TextAutoResize;
      text_decoration?: TextDecoration;
      image_scale_mode?: ImageScaleMode;
      is_frame_label: boolean;
      frame_label_color: string;
    };

export interface RenderScene {
  page_id: string;
  background_css: string;
  commands: RenderCommand[];
  stats: {
    total_nodes: number;
    drawn_nodes: number;
    culled_nodes: number;
  };
}

export interface SnapGuide {
  vertical: boolean;
  position: number;
  start: number;
  end: number;
}

export interface DevInspection {
  node_id: string;
  name: string;
  kind: NodeKind;
  width: number;
  height: number;
  x: number;
  y: number;
  css: string;
  tokens: string[];
  ready_for_dev: boolean;
}

export interface MinFigmaBridge {
  getState: () => Promise<StudioState>;
  getLightState?: () => Promise<StudioState>;
  getAssets?: () => Promise<Record<string, AssetEntry>>;
  getRecentFiles?: () => Promise<RecentFileEntry[]>;
  openPath?: (filePath: string) => Promise<StudioState>;
  newBlank: (name: string) => Promise<StudioState>;
  newStarter: () => Promise<StudioState>;
  hasRecovery: () => Promise<boolean>;
  restoreRecovery: () => Promise<StudioState | null>;
  discardRecovery: () => Promise<boolean>;
  dispatch: (command: unknown) => Promise<CommandOutcome>;
  pushCheckpoint: () => Promise<boolean>;
  undo: () => Promise<CommandOutcome | null>;
  redo: () => Promise<CommandOutcome | null>;
  renderScene: (x: number, y: number, width: number, height: number, zoom: number) => Promise<RenderScene>;
  hitTest: (wx: number, wy: number) => Promise<string | null>;
  hitTestEx?: (wx: number, wy: number, deepSelect: boolean, scopeId: string | null) => Promise<string | null>;
  hitTestBox: (x: number, y: number, w: number, h: number) => Promise<string[]>;
  findDropContainer?: (wx: number, wy: number, excludeIds: string[]) => Promise<string | null>;
  serializeNodesBundle?: (nodeIds: string[]) => Promise<string>;
  pasteNodesBundle?: (bundleJson: string, offsetX: number, offsetY: number) => Promise<CommandOutcome>;
  computeSnap: (nodeId: string, x: number, y: number) => Promise<{ dx: number; dy: number; guides: SnapGuide[] }>;
  inspectNode: (nodeId: string) => Promise<DevInspection | null>;
  exportSvg: (pageId: string | null) => Promise<string>;
  renderNodeScene?: (nodeId: string) => Promise<RenderScene | null>;
  exportTokens: () => Promise<string>;
  openDialog: () => Promise<StudioState | null>;
  openImageDialog: () => Promise<{ name: string; mimeType: string; dataBase64: string } | null>;
  save: (forceSaveAs?: boolean) => Promise<{ savedPath: string; dirty: boolean } | null>;
  exportSvgDialog: () => Promise<string | null>;
  exportNodeSvgDialog?: (nodeId: string, defaultName: string) => Promise<string | null>;
  exportPngDialog: (dataUrl: string) => Promise<string | null>;
  exportTokensDialog: () => Promise<string | null>;
  validatePluginManifest: (raw: string) => Promise<unknown>;
  getMetrics: () => Promise<{ rssMb: number; heapUsedMb: number }>;
  onMenuAction: (cb: (action: string) => void) => () => void;
}

declare global {
  interface Window {
    minFigma?: MinFigmaBridge;
  }
}

export function colorToHex(c: Color): string {
  const toHex = (n: number) => Math.round(Math.max(0, Math.min(1, n)) * 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(c.r)}${toHex(c.g)}${toHex(c.b)}`;
}

export function hexToColor(hex: string, alpha = 1): Color {
  const clean = hex.trim().replace('#', '');
  if (clean.length !== 6) return { r: 0.463, g: 0.408, b: 0.949, a: alpha };
  return {
    r: parseInt(clean.slice(0, 2), 16) / 255,
    g: parseInt(clean.slice(2, 4), 16) / 255,
    b: parseInt(clean.slice(4, 6), 16) / 255,
    a: alpha,
  };
}
