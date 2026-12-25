# MIN-FIGMA Feature Matrix & Roadmap

Status legend:
- `Implemented` — Built, integrated, and covered by automated tests.
- `In Progress` — Active current milestone.
- `Planned` — Scheduled in an upcoming phase.

## Complete Product Feature Matrix

| Feature Name | Figma Equivalent | Intended MIN-FIGMA Implementation | Dependencies | Complexity | Status |
|---|---|---|---|---|---|
| **Design Tokens & Theme** | Figma UI3 Dark/Light | Warm Obsidian & Coffee design tokens (`tokens.css`), dark default + light mode | CSS variables | Low | Implemented |
| **Native `.minfigma` Format** | `.fig` document | Versioned JSON schema v1, atomic save, migrations, crash recovery | `serde`, `serde_json` | Medium | Implemented |
| **Infinite Canvas & Viewport** | Design Canvas | Pan, cursor-centered zoom, grid/rulers, HiDPI on-demand Canvas 2D | `minfigma-render` | Medium | Implemented |
| **Core Shapes & Frames** | Frame, Rect, Ellipse, Line, Arrow, Polygon, Star | Vector primitives, corner radius, fills, gradients, strokes, shadows, blur | `minfigma-model`, `kurbo` | Medium | Implemented |
| **Text Layers** | Text Tool | Font family, size, weight, line-height, alignment, color, live canvas editing | `minfigma-model`, Canvas 2D | Medium | Implemented |
| **Vector Networks & Pen Tool** | Vector Networks / Pen | Graph-based vertices, cubic Bezier segments, regions, interactive Pen tool | `minfigma-geom`, `kurbo` | High | Implemented |
| **Boolean Operations** | Union / Subtract / Intersect / Exclude | Polygon & path boolean solver returning editable vector paths | `i_overlay` | High | Implemented |
| **Selection, Transform & Snapping** | Multi-select, Handles, Smart Guides | AABB + rotated hit-testing, resize handles, alignment & distribution, snap guides | `minfigma-geom` | Medium | Implemented |
| **Constraints & Auto Layout** | Constraints & Auto Layout | Taffy Flexbox/Grid solver (Horizontal/Vertical/Grid, Hug/Fill/Fixed, gap, padding, min/max) | `taffy`, `minfigma-layout` | High | Implemented |
| **Undo / Redo Engine** | History Stack | Reversible command history with snapshot rollback in Rust | `minfigma-core` | Medium | Implemented |
| **Components & Instances** | Components & Instances | Master component definitions, instance instantiation, assets drawer | `minfigma-model`, `minfigma-core` | High | Implemented (Variants Planned) |
| **Styles & Variables (Modes)** | Styles & Variables | Color/Number/String/Boolean variables with Dark/Light mode switching & bindings | `minfigma-model`, `minfigma-render` | High | Implemented |
| **Interactive Prototyping** | Connections, Overlays, Smart Animate | Interaction graph, triggers, transitions, modal overlays, interactive Prototype Player | `minfigma-model`, Desktop UI | High | Implemented |
| **Developer Mode & Inspector** | Dev Mode | Live CSS property output, spacing/typography/color inspection, SVG & JSON token export, Ready-for-Dev flag | `minfigma-core` | Medium | Implemented |
| **Whiteboarding (FigJam-style)** | FigJam | Sticky notes, connectors, flowchart shapes, freehand strokes, timer & voting widgets | `minfigma-model`, Canvas 2D | Medium | Implemented (Sticky Notes & Connectors; Timers/Voting Planned) |
| **Presentation Mode (Slides)** | Figma Slides | Slide frames, deck navigator, presenter notes, fullscreen presentation mode | `minfigma-model`, Desktop UI | Medium | Implemented |
| **Vector Illustration (Draw)** | Figma Draw | Freehand Pencil/Brush smoothing, stroke width profiles, shape builder | `minfigma-geom`, Canvas 2D | High | Planned |
| **Timeline Animation (Motion)** | Figma Motion | Keyframe timeline per layer, easing curves, CSS/SVG/video export | `minfigma-model` | Very High | Planned |
| **Embedded Specs** | Figma Specs | Markdown spec blocks attached to frames/components with Dev Mode sync | `minfigma-model` | Medium | Planned |
| **Campaign Templates (Buzz)** | Figma Buzz | Locked template slots + CSV/JSON batch asset generation | `minfigma-core` | Medium | Planned |
| **Plugin & Widget Sandbox** | Plugin / Widget API | Manifest permissions, isolated worker/iframe host bridge, read/mutate API | Electron Sandbox | High | In Progress (Manifest Validator Implemented) |
| **MCP Server & Local API** | Figma MCP / REST API | Stdio JSON-RPC MCP server (`min-figma mcp`) for reading & safe mutations | `minfigma-core` | Medium | Implemented (MCP Stdio; REST API Planned) |
| **Optional AI Assistant** | Figma Make / AI | Provider-configurable (OpenAI/Anthropic/Ollama/off by default) layout & copy helper | HTTP client (optional) | Medium | Planned |
| **CLI Launcher (`min-figma`)** | Desktop Launcher | Native Rust CLI binary (`min-figma`, `--open`, `validate`, `export`, `mcp`) | `clap`, `minfigma-cli` | Low | Implemented |
| **Public Landing Page & Installer** | Product Website | Editorial landing page + verified `install.sh` (SHA-256 checksum-checked) | Vite + React | Low | Implemented |

---

## Development Phases

- **Phase 0**: Research, repository audit, design system, architecture, roadmap & security setup.
- **Phase 1–3**: Rust workspace (`model`, `geom`, `layout`, `render`, `core`, `napi`, `cli`), `.minfigma` format, undo/redo, N-API bridge, Electron shell, React studio, on-demand Canvas 2D engine.
- **Phase 4–6**: Full vector/shape/text editor, Auto Layout (`taffy`), Components & Variables/Modes, Interactive Prototyping & Player.
- **Phase 7–8**: Whiteboarding (sticky notes/connectors), Presentation Slides mode, Dev Mode CSS/Tokens inspector, SVG export, Plugin manifest host & `min-figma mcp` server.
- **Phase 9–11**: Optional AI provider hooks, CLI installer & distribution packaging, Public Landing Page, comprehensive testing & GitHub releases.
