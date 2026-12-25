# Changelog

All notable changes to MIN-FIGMA are documented in this file.

## [0.3.0] - 2026-12-26

### Changed & Added
- **Clean Blank Workspace & File Browser**: Replaced the hardcoded startup demo with a genuine blank `.minfigma` document (`Untitled`, 0 objects, empty variable collections/styles). Moved the Starter Showcase to an optional template inside the new `FileBrowserModal` alongside Recent Local Files and embedded Version History checkpoints.
- **High-Frequency N-API IPC Optimization**: Added `get_light_state_json`, `get_assets_json`, `hit_test_ex`, `find_drop_container`, `serialize_nodes_bundle`, `paste_nodes_bundle`, and `export_node_svg` in `minfigma-napi` + rAF drag coalescing in `CanvasStage` to keep canvas interaction responsive without re-serializing image blobs on every frame.
- **Infinite Canvas & Vector Upgrades**: Added multi-object move & proportional bounding-box resize, rotated handle math, corner rotation zones with 15° `Shift` snap, Scale (`K`) tool, Slice (`SLICE`) tool, Group/Instance scope drilling + `Ctrl/Cmd` deep selection, automatic canvas Frame containment & drag reparenting, Bezier handle dragging in Pen (`P`), on-canvas Vector Node Edit mode, Ramer-Douglas-Peucker Pencil smoothing, Connector node-port snapping, Prototype canvas noodle drag-to-connect, toggleable Rulers (`Shift+R`), and `Alt`-key distance measurement guides.
- **Full Contextual UI3 Right Inspector & Modals**: Added 6-button alignment bar (`ALIGN_TO_PARENT` & `ALIGN_NODES`), independent 4-corner radii, blend modes, multi-layer fills (solid + linear/radial gradients), multi-layer strokes & effects, individual Auto Layout padding + wrap + grid columns + absolute child positioning, Component Sets (Variants) + Reset/Detach Instance, bulk multi-selection edits, Variables Manager table (`Color`, `Number`, `String`, `Boolean` across collections & modes), Shared Styles, Dev resource links + per-layer SVG export, and capability-checked Plugin Runner.

## [0.2.0] - 2026-12-25

### Changed
- Rebuilt desktop application around the official 5-region UI3 studio layout (`NavRail`, dynamic `LeftSidebar` with editable file header/pages/layers, full-height `CanvasStage`, contextual `RightInspector`, and floating `BottomToolbar` pill with grouped tool popouts and inline mode switcher).
- Replaced prototype tokens with the Graphite + Violet Dark/Light design token system (`Inter` + `JetBrains Mono`, `#20212B` / `#292A35` / `#7668F2` dark, `#F4F5F8` / `#FFFFFF` / `#6658E8` light).
- Expanded Rust engine (`minfigma-model`, `minfigma-render`, `minfigma-core`) with `Section` containers, canvas `CommentThread` commands, `ReorderNode`/`SwapInstance`/`DeletePage`/`AddAsset` commands, curved `closed_loops` Bezier rendering, and enhanced Dev Mode CSS output (`letter-spacing`, `text-align`, `overflow: hidden`, `box-shadow`, `filter: blur`).
- Upgraded Electron shell with `window-state.json` persistence, recovery check/restore/discard IPC, image file dialog, and PNG export dialog.
- Rebuilt public landing page (`apps/landing`) with Graphite + Violet tokens, interactive gallery displaying real Electron captures, honest roadmap status badges, contributor docs, and GitHub issue/PR templates.
- Removed obsolete full-width top/status bar chrome (`TopBar.tsx`, `StatusBar.tsx`).

## [0.1.0] - 2026-12-25

### Added
- Initial Rust workspace (`minfigma-model`, `minfigma-geom`, `minfigma-layout`, `minfigma-render`, `minfigma-core`, `minfigma-napi`, `minfigma-cli`), Electron desktop shell, landing page scaffold, and Linux checksum-verified installer script.
