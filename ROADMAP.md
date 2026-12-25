# MIN-FIGMA Feature Matrix & Roadmap

Status legend:
- `Implemented` — Built, integrated, and covered by automated tests or runnable app builds.
- `In Progress` — Active milestone with partial implementation.
- `Planned` — Scheduled in an upcoming phase.

## Complete Product Feature Matrix

| Feature Name | Workflow Category | Intended MIN-FIGMA Implementation | Dependencies | Status |
|---|---|---|---|---|
| **Graphite + Violet Design Tokens** | UI3 Dark / Light Chrome | CSS tokens (`tokens.css`) matching UI3 panel hierarchy, dark graphite default + light studio theme | `Inter`, `JetBrains Mono`, CSS variables | Implemented |
| **5-Region UI3 Editor Shell** | Studio Interface | Navigation Rail, Pages & Layers Sidebar, 100% Canvas, Contextual Inspector (`Design`/`Prototype`/`Dev`), Floating Bottom Toolbar | Electron, React 19, TypeScript | Implemented |
| **Native `.minfigma` Format** | Document Engine | Versioned JSON schema `v1`, migrations, atomic save, `.minfigma.recovery` crash recovery | `serde`, `serde_json` | Implemented |
| **Infinite Canvas & Viewport** | Design Canvas | Pan, cursor-centered zoom, dot grid, HiDPI on-demand Canvas 2D with Rust viewport culling | `minfigma-render` | Implemented |
| **Core Shapes, Sections & Images** | Drawing Primitives | Frame, Section, Rect, Ellipse, Line, Arrow, Polygon, Star, Image asset import (`base64`), fills, strokes, shadows, blur | `minfigma-model`, `kurbo` | Implemented |
| **Text Layers** | Typography | Font family, size, weight, line-height, letter-spacing, alignment, variable fills, inline canvas editing | `minfigma-model`, Canvas 2D | Implemented |
| **Vector Networks, Pen & Pencil** | Vector Editing | Vertices, curved cubic Bezier segments, closed loops, interactive Pen & smoothed Pencil tools | `minfigma-geom`, `kurbo` | Implemented |
| **Boolean Operations** | Path Booleans | Union, Subtract, Intersect, and Exclude returning editable vector geometry | `i_overlay` | Implemented |
| **Selection, Transform & Snapping** | Canvas Interaction | AABB + rotated hit-testing, resize/rotation handles, alignment/distribution, smart snap guides | `minfigma-geom` | Implemented |
| **Constraints & Auto Layout** | Responsive Layout | Taffy Flexbox/Grid solver (Horizontal/Vertical/Grid, Hug/Fill/Fixed, gap, padding, clip content) | `taffy`, `minfigma-layout` | Implemented |
| **Undo / Redo Engine** | History Stack | Reversible command history with snapshot rollback in Rust | `minfigma-core` | Implemented |
| **Components & Instances** | Design Systems | Master component creation (`CreateComponent`), instance spawning (`InstantiateComponent`), instance swapping (`SwapInstance`) | `minfigma-model`, `minfigma-core` | Implemented (Variants Planned) |
| **Variables & Theme Modes** | Design Tokens | Color/Number/String/Boolean variables with `Dark Graphite` / `Light Studio` mode switching & fill bindings | `minfigma-model`, `minfigma-render` | Implemented |
| **Interactive Prototyping** | Flows & Transitions | Bezier prototype connections, Navigate / Back / Overlay actions, Slide/Dissolve transitions, interactive Player modal | `minfigma-model`, Desktop UI | Implemented |
| **Developer Mode & Inspector** | Dev Handoff | Live Rust CSS inspection, bound token names, SVG & PNG export, W3C JSON token export, Ready-for-Dev flag & notes | `minfigma-core` | Implemented |
| **Whiteboarding & Comments** | Collaboration Prep | Sticky notes, edge-anchored connectors, canvas comments (`Add`/`Reply`/`Resolve`/`Delete`), thread drawer | `minfigma-model`, `minfigma-render` | Implemented (Multiplayer CRDT Planned) |
| **Presentation Mode (Slides)** | Slide Decks | Dedicated `Slide` nodes, deck navigation bar, Slide Presenter modal | `minfigma-model`, Desktop UI | Implemented |
| **Plugin & Widget Sandbox** | Extensions | Manifest validation (`id`, `name`, `permissions`, safe paths) implemented; sandboxed Worker execution bridge next | Electron Sandbox | In Progress |
| **MCP Server & CLI (`min-figma`)** | CLI & AI Tooling | Native Rust launcher (`--open`, `validate`, `export`, `mcp` stdio JSON-RPC); REST API planned | `clap`, `minfigma-core` | Implemented |
| **Vector Brushes, Motion & Optional AI** | Future Expansion | Variable-width strokes, keyframe animation timelines, CRDT real-time sync, opt-in AI providers (`none` by default) | Optional modules | Planned |
| **Landing Page & Installer Script** | Public Distribution | UI3-aligned React landing showcase with real screenshots + local SHA-256 `scripts/install.sh` (hosted release CDN TBD) | Vite + React, `sha256sum` | Implemented |
