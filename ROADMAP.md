# MIN-FIGMA Feature Matrix & Roadmap

Status legend:
- `Implemented` — Built, integrated, and covered by automated tests or runnable app builds.
- `In Progress` — Active milestone with partial implementation.
- `Planned` — Scheduled in an upcoming phase.

## Complete Product Feature Matrix

| Feature Name | Workflow Category | Intended MIN-FIGMA Implementation | Dependencies | Status |
|---|---|---|---|---|
| **Graphite + Violet Design Tokens** | UI3 Dark / Light Chrome | CSS tokens (`tokens.css`) matching UI3 panel hierarchy, dark graphite default + light studio theme | `Inter`, `JetBrains Mono`, CSS variables | Implemented |
| **5-Region UI3 Editor Shell** | Studio Interface | Navigation Rail, Pages & Layers Sidebar (with drag-and-drop reparenting), 100% Canvas, Contextual Inspector (`Design`/`Prototype`/`Dev`), Floating Bottom Toolbar | Electron, React 19, TypeScript | Implemented |
| **Blank-First Document Engine & File Browser** | File Workflows | Starts with clean blank `.minfigma` workspace; optional Starter Showcase template; Recent Files browser & embedded Version History snapshots | `minfigma-core`, Electron IPC | Implemented |
| **Native `.minfigma` Format** | Document Engine | Versioned JSON schema `v1`, migrations, atomic save, `.minfigma.recovery` crash recovery, live byte/object stats | `serde`, `serde_json` | Implemented |
| **Infinite Canvas, Rulers & Viewport** | Design Canvas | Pan, cursor-centered zoom, adaptive dot grid, toggleable rulers (`Shift+R`), Alt distance measurements, HiDPI Canvas 2D with Rust culling | `minfigma-render` | Implemented |
| **Core Shapes, Sections, Slices & Images** | Drawing Primitives | Frame, Section, Slice, Rect, Ellipse, Line, Arrow, Polygon, Star, Image asset import (`base64` + Fill/Fit/Crop/Tile), multi-fills/gradients/strokes/shadows/blur, blend modes | `minfigma-model`, `kurbo` | Implemented |
| **Text Layers** | Typography | Font family, size, weight, line-height, letter-spacing, alignment, decoration, auto-resize modes, variable bindings, inline canvas editing | `minfigma-model`, Canvas 2D | Implemented |
| **Vector Networks, Pen, Pencil & Node Edit** | Vector Editing | Vertices, curved cubic Bezier segments, closed loops, interactive Bezier Pen, smoothed Pencil, on-canvas Vector Node Edit mode | `minfigma-geom`, `kurbo` | Implemented |
| **Boolean Operations** | Path Booleans | Union, Subtract, Intersect, and Exclude returning editable vector geometry | `i_overlay` | Implemented |
| **Selection, Multi-Transform & Parenting** | Canvas Interaction | Group/Instance scope hit-testing, multi-object move/resize/bulk-edit, canvas rotation handle, Scale (`K`) tool, auto Frame containment & drag reparenting, smart snap guides | `minfigma-geom` | Implemented |
| **Constraints & Auto Layout** | Responsive Layout | Taffy Flexbox/Grid solver (Horizontal/Vertical/Grid, Hug/Fill/Fixed, wrap, individual padding, absolute child positioning, constraints) | `taffy`, `minfigma-layout` | Implemented |
| **Undo / Redo Engine** | History Stack | Reversible command history with snapshot rollback in Rust (`Ctrl+Z` / `Ctrl+Shift+Z`) | `minfigma-core` | Implemented |
| **Components, Instances & Variants** | Design Systems | Master component creation, Component Set variants, instance spawning, swapping, override reset, and detach instance | `minfigma-model`, `minfigma-core` | Implemented |
| **Variables Table, Styles & Modes** | Design Tokens | Full Variables Manager table (`Color`, `Number`, `String`, `Boolean`), custom collections & modes, shared styles, live canvas variable bindings | `minfigma-model`, `minfigma-render` | Implemented |
| **Interactive Prototyping** | Flows & Transitions | Drag-to-connect canvas noodle wires, device frames, Navigate / Back / Overlay actions, Slide/Dissolve/Smart Animate transitions, interactive Player | `minfigma-model`, Desktop UI | Implemented |
| **Developer Mode & Inspector** | Dev Handoff | Live Rust CSS inspection, bound token names, page & per-layer SVG/PNG export, W3C JSON token export, Ready-for-Dev flag, notes & resource links | `minfigma-core` | Implemented |
| **Whiteboarding & Comments** | Collaboration Prep | Sticky notes, node-snapped connectors, canvas comments (`Add`/`Reply`/`Resolve`/`Delete`), thread drawer | `minfigma-model`, `minfigma-render` | Implemented (Multiplayer CRDT Planned) |
| **Presentation Mode (Slides)** | Slide Decks | Dedicated `Slide` nodes, deck navigation bar, Slide Presenter modal | `minfigma-model`, Desktop UI | Implemented |
| **Plugin & Widget Sandbox** | Extensions | Rust manifest validation (`id`, `name`, `permissions`, safe paths) + capability-checked sandboxed script runner (`read_document`, `write_document`) | `minfigma-core`, Desktop UI | Implemented (Iframe UI Plugins Planned) |
| **MCP Server & CLI (`min-figma`)** | CLI & AI Tooling | Native Rust launcher (`--open`, `validate`, `export`, `mcp` stdio JSON-RPC); REST API planned | `clap`, `minfigma-core` | Implemented |
| **Vector Brushes, Motion & Optional AI** | Future Expansion | Variable-width strokes, keyframe animation timelines, CRDT real-time sync, opt-in AI providers (`none` by default) | Optional modules | Planned |
| **Landing Page & Installer Script** | Public Distribution | UI3-aligned React landing showcase with real screenshots + local SHA-256 `scripts/install.sh` (hosted release CDN TBD) | Vite + React, `sha256sum` | Implemented |
