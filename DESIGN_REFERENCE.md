# MIN-FIGMA UI3 Anatomy & Reverse-Engineering Reference

This document records the structured UI anatomy and interaction specification derived from clean-room **REA (`rea@6.9.0`)** inspection of official public Figma UI3 interface documentation, paired with MIN-FIGMA's Graphite + Violet design token system.

> **Clean-Room Boundary:** All code, components, icons (Lucide), and visual identity (`BrandMark`) in MIN-FIGMA are independently implemented under Apache-2.0. No proprietary source code, private APIs, or protected Figma branding assets are copied.

---

## 1. REA Evidence Sources

Captured via `rea capture-browser-scenario` (Chromium 160.0.8195.19):

- **Explore Design Files (5-region overview):** `https://help.figma.com/hc/en-us/articles/15297425105303-Explore-design-files`
  - Observed regions: `(A) Navigation bar`, `(B) Left sidebar`, `(C) Canvas`, `(D) Right sidebar`, `(E) Toolbar`.
- **Toolbar & Grouped Tool Menus:** `https://help.figma.com/hc/en-us/articles/360041064174-Access-design-tools-from-the-toolbar`
  - Observed groups: Move tools (`Move`, `Hand`), Region tools (`Frame`, `Section`), Shape tools (`Rectangle`, `Line`, `Arrow`, `Ellipse`, `Polygon`, `Star`, `Place Image`), Creation tools (`Pen`, `Pencil`), `Text`, Comment tools (`Comment`, `Sticky note`), `Actions`, plus inline mode switcher (`Draw`, `Design`, `Whiteboard/Slides`, `Dev Mode`).
- **Navigation Bar & Left Sidebar:** `https://help.figma.com/hc/en-us/articles/360039831974-Explore-the-navigation-bar-and-left-sidebar`
  - Observed structure: Leftmost vertical Navigation Bar (`App Menu`, `File`, `Assets`, `Tools/Plugins`, `Variables`, `Search`, `Comments`, bottom `Notifications/Status`) paired with dynamic Left Sidebar (`File Header + Minimize UI`, `Pages` with `+`, `Layers` with `Collapse all` & nested tree).
- **Right Sidebar (Properties Panel):** `https://help.figma.com/hc/en-us/articles/360039832014-Design-prototype-and-explore-layer-properties-in-the-right-sidebar`
  - Observed structure: Top collaboration/share/present/zoom row, `Design` / `Prototype` tabs (plus `Dev Mode` inspection when `</>` toggle is active), Object header with `Create Component` & `Dev` quick toggle, `Position` (alignment bar + X/Y + rotation + flip), `Layout` (Auto Layout mode + W/H + Clip content), `Appearance` (Opacity + Corner radius), `Typography`, `Fill`, `Stroke`, `Effects`, `Export`.
- **Variables View (`left-nav-variables.png`)**: Full spreadsheet table modal (`Collections` sidebar, `Name`, mode columns, `+` mode/variable actions, search bar) for `Color`, `Number`, `String`, and `Boolean` tokens.
- **Right Sidebar (`properties-panel`)**: Object header (`Frame ⌄`, `</>`, `❖`), `Position` (two 3-button alignment strips: Left/CenterH/Right and Top/CenterV/Bottom, `X`, `Y`, `∠`, Rotate/Flip H/V, Constraints toggle), `Layout` (Freeform/Vertical/Horizontal/Grid, `W`, `H`, Aspect Lock, `Clip content`), `Appearance` (Opacity, Corner Radius + Independent corners, Blend Mode), `Typography`, multi-layer `Fill`/`Stroke`/`Effects`, `Export`, plus `Prototype settings` & `Flows` on the Prototype tab.

## 3. Feature Parity Checklist (Clean-Room Implementation Status)

- [x] Blank-first document workflow + Recent Files browser + Version History snapshots
- [x] 5-region UI3 shell (NavRail, dynamic LeftSidebar, 100% CanvasStage, RightInspector, Floating BottomToolbar)
- [x] Pages CRUD + Drag-and-drop nested Layers tree + Inline rename + Lock/Hide
- [x] Multi-object select, move, resize, rotate, scale (`K`), smart snap guides, rulers (`Shift+R`), `Alt` measurement guides
- [x] Automatic Frame containment & drag reparenting + Group/Instance scope drilling
- [x] Bezier Pen (`P`), Vector Node Edit mode, smoothed Pencil (`Shift+P`), Boolean ops (`i_overlay`)
- [x] Taffy Flexbox/Grid Auto Layout (individual padding, wrap, absolute child, Hug/Fill/Fixed, Constraints)
- [x] Variables Manager table + Modes + Shared Styles + Component Sets (Variants) + Detach/Reset/Swap
- [x] Prototype canvas noodle wiring, Device frames, Transitions/Smart Animate, Interactive Player
- [x] Dev Mode CSS, bound tokens, implementation notes, resource links, SVG/PNG/Tokens export, Sandboxed Plugin Runner, MCP stdio server

## 4. Actual Figma vs MIN-FIGMA Comparison Matrix

| Area | Actual Figma (Observed via Browser & Help Docs) | Current MIN-FIGMA Implementation | Remaining Gaps |
|---|---|---|---|
| **Navigation** | Leftmost vertical rail with App Menu, `File` (`Alt+1`), `Find`, `Assets` (`Alt+2`), `Tools` (`Alt+3`), `Variables`, `Notifications`; `Minimize UI` (`Ctrl+\`). | Leftmost `56px` `NavRail` with BrandMark menu, `File`, `Find`, `Assets`, `Tools`, `Vars`, `Notes`, status dot, theme toggle, shortcuts, and `Ctrl+\` minimize. | Cloud notifications / multiplayer presence (local-only by design). |
| **Layers** | Pages list (`+`, rename, switch) + nested hierarchical Layers tree with drag reorder/reparent, inline rename, lock/hide, collapse all, type icons. | Real Rust-backed `Pages` CRUD + drag-and-drop `Layers` tree reparenting/reordering, double-click/`Ctrl+R` rename, lock/hide, filter, collapse all. | Multi-row shift-range selection inside layer tree. |
| **Canvas** | Infinite pan/zoom, frame presets, auto-parenting into frames, group/instance scope drilling, rotated handles, smart guides, `Alt` spacing measurements, rulers (`Shift+R`). | HiDPI Canvas 2D driven by Rust display list (`minfigma-render`), `hit_test_ex` scope drilling, auto-containment, multi-resize, corner rotation, rulers, `Alt` guides, `Shift+A` wrap. | WebGL/WebGPU acceleration for 10k+ layer stress tests; live text caret cursor inside canvas (uses textarea overlay). |
| **Toolbar** | Floating bottom pill with Move (`V`/`H`/`K`), Region (`F`/`Shift+S`/Slice), Shape (`R`/`L`/`Shift+L`/`O`/Polygon/Star/Image), Pen/Pencil, Text (`T`), Comment/Sticky, Actions (`Ctrl+K`), Mode switcher. | Floating bottom pill with all grouped popouts (`Move/Hand/Scale`, `Frame/Section/Slice`, `Rect/Line/Arrow/Ellipse/Polygon/Star/Image`, `Pen/Pencil`, `Text`, `Comment/Sticky/Connector/Slide`), `Ctrl+K`, and mode switcher. | Vector Brush / Figma Motion timeline / AI agent integrations (explicitly marked planned). |
| **Inspector** | Contextual right sidebar (`Design` / `Prototype` / `Dev`), 6-button alignment, X/Y/Rot/Flip, Constraints, Auto Layout (`Shift+A`, Hug/Fill/Fixed/Wrap/Grid), Appearance, Typography, Multi-Fills/Strokes/Effects, Export, Frame Presets. | Contextual `RightInspector` with Frame Presets (`tool === 'frame'`), 6-button alignment, Constraints, Taffy Auto Layout, independent corners/padding, blend modes, multi-layer fills/gradients/strokes/effects, shared styles, Dev Mode & isolated PNG/SVG export. | Live gradient handle dragging on canvas; per-character rich text spans. |
| **Document system** | Versioned live documents, clean blank new file, file browser/recent files, version history snapshots, variables table, component variants. | Clean blank startup (`Untitled`, `0 obj`, `Draft (unsaved)`), atomic `.minfigma` save + `.minfigma.recovery`, Recent Files (`recent-files.json`), embedded Version History, Variables Manager table, Component Sets & instance propagation. | Real-time multiplayer CRDT & cloud team libraries. |
| **Prototyping** | Canvas connection noodles, On Click/Hover/Drag, Navigate/Overlay/Back, Smart Animate, Device frames, interactive Player. | Canvas noodle drag-to-connect, Navigate/Open Overlay/Close Overlay/Back, Dissolve/Slide/Smart Animate, Device frames, interactive Player supporting fills, gradients, images, strokes, shadows. | Stateful prototype expressions & conditionals / embedded video playback. |

---

## 2. Five-Region Editor Composition (UI3 Fidelity)

```text
┌────────┬──────────────────┬────────────────────────────────────────┬──────────────────────┐
│  NAV   │  LEFT SIDEBAR    │                                        │  RIGHT SIDEBAR       │
│  RAIL  │                  │          INFINITE CANVAS               │                      │
│  56px  │  244px (resize)  │          (100% viewport height)        │  276px (resize)      │
│        │                  │                                        │                      │
│ [Logo] │ File Title ⌄ [◫] │   Frames, Sections, Vector Networks,   │ [Local][▶][Share]    │
│ ────── │ Saved · Undo/Redo│   Sticky Notes, Comment Pins,          │ [Design|Proto] [74%⌄]│
│  File  │ ──────────────── │   Prototype Connection Noodles         │ ──────────────────── │
│ Search │ Pages          + │                                        │ Frame ⌄   [❖] [</>]  │
│ Assets │ ──────────────── │                                        │ Position (Align/XY)  │
│ Tools  │ Layers       [⊟] │                                        │ Layout (Auto/WH/Clip)│
│  Vars  │  Filter layers…  │                                        │ Appearance (Op/Rad)  │
│ Cmts   │  ▾ # Frame 1     │   ┌────────────────────────────────┐   │ Typography / Fill    │
│        │    ❖ Primary CTA │   │ [V⌄][#⌄][□⌄][✒⌄][T][💬⌄][⌘K]│</>│   │ Stroke / Effects     │
│ [Warn] │                  │   └────────────────────────────────┘   │ Export               │
└────────┴──────────────────┴────────────────────────────────────────┴──────────────────────┘
```

### Region A — Left Navigation Bar (`56px` wide, full height)
- **App Menu Button** (top): Original MIN-FIGMA BrandMark with dropdown menu (`New Blank`, `New Starter`, `Open...`, `Save`, `Save As...`, `Quick Actions (Ctrl+K)`, `File / Edit / View`, `Toggle Theme`, `Keyboard Shortcuts`).
- **Primary Rail Destinations** (icon + compact 10px label underneath, toggleable):
  - `File` (`Alt+1`) — Pages & Layers hierarchy
  - `Find` (`Ctrl+F`) — Search & jump across layers/text
  - `Assets` (`Alt+2`) — Local Components & Image Assets
  - `Tools` (`Alt+3`) — Plugins Manifest Validator & MCP Server
  - `Vars` — Variables & Theme Modes
  - `Notes` — Comment Threads
- **Bottom Rail Utilities**:
  - Recovery / Save status indicator badge
  - Theme toggle (Dark / Light)
  - Shortcuts reference (`?`)

### Region B — Dynamic Left Sidebar (`244px` default, resizable `196–380px`, collapsible)
- **File Header** (when `File` tab active):
  - Editable Document Name + File Actions Chevron (`⌄`) + **Minimize UI** button (`Ctrl+\`)
  - Compact status subtitle (`Saved` / `Unsaved`) + inline Undo / Redo icon buttons
- **Pages Section**: Collapsible header + `+` Add Page button + page rows with node count and double-click rename
- **Layers Section**: Collapsible header + `Collapse All` button + Filter input + hierarchical layer tree (`Section`, `Frame`, `Component`, `Instance`, `Group`, `Text`, `Vector`, `Image`, `StickyNote`, `Slide`) with expand/collapse chevrons, inline double-click/`Ctrl+R` rename, Lock/Unlock, Show/Hide, and right-click context menu.

### Region C — Central Infinite Canvas
- Occupies 100% of the remaining window height and width (no top chrome bar stealing vertical space).
- Supports smooth pan (`Space+Drag`, `Hand`, wheel), cursor-centered zoom (`Ctrl+Wheel`), marquee selection, 8-point resize handles, smart alignment snap guides, nested `clip_content` clipping stack, inline text editing, interactive Pen/Pencil paths, comment pins, and Prototype noodle wires.

### Region D — Right Properties Sidebar (`276px` default, resizable `220–400px`, collapsible)
- **Header Bar**:
  - Row 1: Local offline indicator + **Present (`▶`)** button + **Share / Export** dropdown button
  - Row 2: **Design** | **Prototype** segmented tabs on left + **Zoom menu (`74% ⌄`)** on right (Zoom In, Zoom Out, Zoom 100%, Fit Canvas, Toggle Property Labels, Toggle Theme)
- **Contextual Selection Header**: Node Kind label + `Create Component (❖)` + `Dev Mode (</>)` quick toggle.
- **Design Tab**:
  - `Position`: 6 alignment buttons (`Left`, `Center H`, `Right`, `Top`, `Center V`, `Bottom`) + `X`, `Y`, `Rotation` + Flip H/V
  - `Layout`: Auto Layout direction (`None`, `Vertical`, `Horizontal`, `Grid`), `W`, `H`, `Gap`, `Padding`, `Alignment`, `Sizing`, `Clip content`, and `Constraints`
  - `Appearance`: `Opacity %` + `Corner radius`
  - `Typography` (Text / Sticky Note): Font family, Weight, Size, Line Height, Letter Spacing, Text Align
  - `Fill`, `Stroke`, `Effects` (Drop Shadow, Layer Blur), `Export` (SVG, PNG, JSON)
- **Prototype Tab**: Triggers (`On Click`, `On Hover`, `On Drag`), Actions (`Navigate`, `Open Overlay`, `Close Overlay`, `Back`), Transitions (`Instant`, `Dissolve`, `Slide Left`, `Slide Right`, `Smart Animate`), Duration (`ms`), and Flow Preview launch.
- **Dev Mode (`</>` toggle)**: Switches inspector to computed CSS, bound variables/tokens, Ready-for-Dev status, implementation notes, and W3C Tokens JSON export.

### Region E — Floating Bottom Toolbar
- Centered pill docked `14px` above the bottom edge of the canvas:
  - **Tool Group Cluster** (with popout chevrons `⌄` for grouped tools):
    - `Move (V)` ⌄ (`Select V`, `Hand H`)
    - `Region (F)` ⌄ (`Frame F`, `Section Shift+S`)
    - `Shape (R)` ⌄ (`Rectangle R`, `Ellipse O`, `Line L`, `Arrow Shift+L`, `Polygon`, `Star`, `Place Image`)
    - `Pen (P)` ⌄ (`Pen P`, `Pencil Shift+P`)
    - `Text (T)`
    - `Comment (C)` ⌄ (`Comment C`, `Sticky Note`, `Connector`, `Slide`)
    - `Actions (Ctrl+K)` — Quick Command / Component & Plugin launcher
  - **Mode Switcher Segment** (right side of pill):
    - `Design` | `Draw` | `Whiteboard` | `Slides` | `Dev Mode (</>)`
- Plus a compact bottom-left/bottom-right floating HUD pill only when needed (selection count / `Collapse/Restore UI` when minimized with `Ctrl+\`).
