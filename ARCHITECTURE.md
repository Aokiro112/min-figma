# MIN-FIGMA Architecture

MIN-FIGMA separates creative computation from desktop UI chrome using strict crate and process boundaries.

## Subsystem Boundaries

```text
+-------------------------------------------------------------------+
| Electron Desktop Shell (apps/desktop/electron)                    |
|  - Window management, native menus, OS file dialogs, IPC          |
|  - Loads native Rust engine in-process via N-API (minfigma.node)  |
+---------------------------------+---------------------------------+
                                  | Typed JSON / Binary IPC
                                  v
+-------------------------------------------------------------------+
| React + TypeScript Studio UI (apps/desktop/src)                   |
|  - Design tokens & dark/light themes                              |
|  - Virtualized Layers tree, Properties & Dev Mode Inspector       |
|  - On-demand Canvas 2D renderer (dirty-flag, HiDPI, 0% idle CPU)  |
|  - Prototype Player overlay & Whiteboarding / Slides modes        |
+---------------------------------+---------------------------------+
                                  | N-API (crates/minfigma-napi)
                                  v
+-------------------------------------------------------------------+
| Rust Core Workspace (crates/)                                     |
|  1. minfigma-model   : Versioned .minfigma schema, nodes,         |
|                        VectorNetworks, AutoLayout, Variables,     |
|                        Components, Prototypes, Undo/Redo patches  |
|  2. minfigma-geom    : Affine2D, AABB, hit-testing, snap guides,  |
|                        Kurbo Bezier math, i_overlay booleans      |
|  3. minfigma-layout  : Taffy-backed Flexbox/Auto Layout +         |
|                        responsive constraints solver              |
|  4. minfigma-render  : Viewport culling, variable resolution,     |
|                        flattened display-list compiler            |
|  5. minfigma-core    : Engine state, atomic file save/recovery,   |
|                        CSS/Tokens inspector, SVG exporter,        |
|                        Plugin manifest validator, MCP stdio host  |
|  6. minfigma-cli     : `min-figma` native launcher & headless CLI |
+-------------------------------------------------------------------+
```

## Rendering Backend Evaluation

| Backend | Evaluation | Decision |
|---|---|---|
| **Canvas 2D (Active)** | Native HiDPI text metrics, crisp Bezier strokes/dashes, gradients, shadows, clip paths, universal GPU/software compatibility across Linux/Wayland/X11/macOS/Windows, zero shader compilation stall. | **Selected primary backend** driven by Rust-compiled viewport-culled display lists (`minfigma-render`) on an on-demand dirty-flag loop. |
| **WebGL2** | Excellent for 10,000+ instanced primitives and tile caching, but text rendering requires MSDF glyph atlases and custom shader pipelines. | Planned Phase 2+ acceleration backend behind `CanvasBackend` interface. |
| **WebGPU** | High-throughput compute/render, but inconsistent driver support on older student laptops and Linux Wayland setups. | Optional future backend with automatic fallback to Canvas 2D. |

## Native Document Format (`.minfigma`)

- Canonical JSON UTF-8 format with explicit `schema_version` (currently `1`).
- Deterministic ordering and forward-compatible `#[serde(default)]` fields.
- Explicit migration pipeline (`migrate_document`) from older versions on open.
- Atomic persistence (`write temp -> fsync -> rename`) plus `.minfigma.recovery` crash-recovery snapshots.

## Extension & AI Isolation

- **Plugins**: Declared via manifest (`id`, `name`, `version`, `permissions`, `entry`). Future runtime executes inside an isolated Worker/sandboxed iframe with capability-checked host API calls—never unrestricted host filesystem or shell access.
- **AI**: Strictly optional (`MIN_FIGMA_AI_PROVIDER=none` by default). External or self-hosted endpoints are user-configured; core design workflows operate 100% offline.
- **MCP Server**: Exposes structured read/write document tools over stdio JSON-RPC (`min-figma mcp <file>`), enforcing schema validation before mutating any node.
