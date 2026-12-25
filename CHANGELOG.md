# Changelog

All notable changes to MIN-FIGMA are documented in this file.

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
