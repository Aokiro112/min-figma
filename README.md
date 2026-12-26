# MIN-FIGMA

An independent, clean-room, open-source desktop design, prototyping, and developer-handoff studio built with **Rust**, **Electron**, and **React**.

> **Clean-Room Notice:** MIN-FIGMA is an independent implementation modeled after publicly documented interface design workflows. It contains zero proprietary code, private APIs, or trademarked assets.

![MIN-FIGMA Desktop Studio — Dark Design Mode](apps/landing/public/screenshots/ui3_dark_design.png)

---

## Interface Showcase

| Light Theme | Prototype Mode | Dev Mode & Box Model |
| :---: | :---: | :---: |
| ![MIN-FIGMA Light Theme](apps/landing/public/screenshots/ui3_light_design.png) | ![MIN-FIGMA Prototype Wiring](apps/landing/public/screenshots/ui3_dark_prototype.png) | ![MIN-FIGMA Dev Mode](apps/landing/public/screenshots/ui3_dark_dev.png) |

---

## Core Architecture

- **Rust Core (`crates/`)**: Versioned `.minfigma` document model, 2D vector geometry & boolean ops (`kurbo` + `i_overlay`), Flexbox/Grid Auto Layout solver (`taffy`), viewport-culled display-list compiler (`minfigma-render`), undo/redo command engine, crash recovery, Dev Mode CSS & W3C token inspector, SVG export, and an MCP stdio server.
- **Native N-API Bridge (`crates/minfigma-napi`)**: In-process ABI-stable bridge (`napi-rs`) connecting Electron directly to Rust without background microservices.
- **Electron Shell (`apps/desktop/electron`)**: Window state persistence, native menus, file/image/export dialogs, crash recovery IPC, and keyboard shortcuts.
- **React + TypeScript Studio (`apps/desktop/src`)**: 5-region UI3-aligned workspace (Navigation Rail, Pages & Layers Sidebar, HiDPI Canvas 2D renderer, Contextual Right Inspector with Design/Prototype/Dev modes + Color Picker & Constraints widgets, and Floating Bottom Toolbar Pill) styled with Dark & Light UI tokens (`tokens.css`).
- **CLI Launcher (`crates/minfigma-cli`)**: Launch from any terminal with `min-figma`.
- **Public Website (`apps/landing`)**: Product showcase featuring real desktop screenshots, honest implementation matrix, source installation guide, and contributor docs.

---

## One-Command Install (Linux x86_64)

```bash
curl -fsSL https://min-figma.mayanktharwani9.workers.dev/install.sh | bash
min-figma
```

This downloads the SHA-256 verified release archive into `~/.local/share/min-figma` and links `min-figma` to `~/.local/bin/min-figma` without `sudo`.

---

## Command-Line Usage

```bash
min-figma                          # Launch desktop application
min-figma --open ./app.minfigma    # Open a native project file
min-figma validate ./app.minfigma  # Validate document schema & integrity
min-figma export ./app.minfigma --format svg --out ./export.svg
min-figma mcp ./app.minfigma       # Start local stdio MCP server for AI coding agents
min-figma --version
min-figma --help
```

---

## Development Setup

### Prerequisites
- Rust toolchain (`rustc` / `cargo`)
- Node.js `>= 20` and `npm`

### Build & Run

```bash
# Build Rust workspace & run Rust test suite
cargo test --workspace

# Build native N-API addon + desktop frontend + Electron main
npm install
npm run build:native
npm run build:desktop

# Run typechecks and automated tests
npm run typecheck
npm test

# Launch desktop app in local mode
npm start
```

---

## Documentation

- [Architecture](ARCHITECTURE.md)
- [Design Reference & REA Audit](DESIGN_REFERENCE.md)
- [Feature Matrix & Roadmap](ROADMAP.md)
- [Contributing Guide](CONTRIBUTING.md)
- [Security & Privacy Policy](SECURITY.md)
- [Changelog](CHANGELOG.md)

## License

Licensed under the [Apache License 2.0](LICENSE).
