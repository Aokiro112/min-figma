# MIN-FIGMA Architecture

MIN-FIGMA separates creative computation from desktop UI chrome using strict crate and process boundaries.

## Subsystem Boundaries

```text
+-------------------------------------------------------------------+
| Electron Desktop Shell (apps/desktop/electron)                    |
|  - Window state persistence, native menus, OS dialogs, IPC        |
|  - Loads native Rust engine in-process via N-API (minfigma.node)  |
+---------------------------------+---------------------------------+
                                  | Typed JSON / N-API Calls
                                  v
+-------------------------------------------------------------------+
| React + TypeScript UI3 Studio (apps/desktop/src)                  |
|  - 5-region UI3 shell (NavRail, LeftSidebar, Canvas,              |
|    RightInspector, Floating BottomToolbar) + Dark/Light tokens    |
|  - On-demand HiDPI Canvas 2D renderer (dirty-flag, 0% idle CPU)   |
|  - Prototype Player, Presentation Slides Player & Dev Inspector   |
+---------------------------------+---------------------------------+
                                  | N-API (crates/minfigma-napi)
                                  v
+-------------------------------------------------------------------+
| Rust Core Workspace (crates/)                                     |
|  1. minfigma-model   : Versioned .minfigma v1 schema, Pages,      |
|                        Nodes, Sections, Comments, VectorNetworks, |
|                        AutoLayout, Variables/Modes, Components    |
|  2. minfigma-geom    : Affine2D, AABB, hit-testing, snap guides,  |
|                        Kurbo Bezier math, i_overlay booleans      |
|  3. minfigma-layout  : Taffy-backed Flexbox/Grid Auto Layout +    |
|                        responsive constraints solver              |
|  4. minfigma-render  : Viewport culling, variable resolution,     |
|                        curved vector loops & display-list compiler|
|  5. minfigma-core    : Engine state, atomic file save/recovery,   |
|                        CSS & W3C tokens inspector, SVG exporter,  |
|                        Plugin manifest validator, MCP stdio host  |
|  6. minfigma-cli     : `min-figma` native launcher & headless CLI |
+-------------------------------------------------------------------+
```

## Rendering Backend Evaluation

| Backend | Evaluation | Decision |
|---|---|---|
| **Canvas 2D (Active)** | Native HiDPI text metrics, crisp Bezier strokes/dashes, gradients, shadows, clip paths (`ctx.getTransform`/`setTransform`), universal GPU/software compatibility across Linux/Wayland/X11/macOS/Windows, zero shader compilation stall. | **Selected primary backend** driven by Rust-compiled viewport-culled display lists (`minfigma-render`) on an on-demand dirty-flag loop. |
| **WebGL2** | High throughput for thousands of instanced primitives and tile caches, but requires MSDF glyph atlases and custom shader pipelines for crisp typography. | Planned future acceleration backend behind a stable render scene interface. |
| **WebGPU** | Compute/render capability, but driver/compositor variance on Linux desktops and laptops makes universal fallback essential. | Optional future backend with automatic fallback to Canvas 2D. |

## Native Document Format (`.minfigma`)

- Canonical JSON UTF-8 format with explicit `schema_version` (`1`).
- Deterministic ordering and forward-compatible `#[serde(default)]` fields.
- Explicit migration pipeline (`migrate_document`) from `v0` on open, rejecting unsupported future schema versions.
- Atomic persistence (`write temp -> fsync -> rename`) plus `.minfigma.recovery` crash-recovery snapshots.

## Extension & AI Isolation

- **Plugins**: Declared via manifest (`id`, `name`, `version`, `permissions`, `entry`), rejecting path traversal (`..`). Planned runtime executes inside an isolated Worker/sandboxed iframe with capability-checked host API calls—never unrestricted host filesystem or shell access.
- **AI**: Strictly optional (`MIN_FIGMA_AI_PROVIDER=none` by default). External or self-hosted endpoints are explicitly user-configured; core design workflows operate 100% offline.
- **MCP Server**: Exposes structured document inspection and safe mutation tools over stdio JSON-RPC (`min-figma mcp <file>`).
