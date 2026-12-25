# MIN-FIGMA

An independent, clean-room, open-source desktop design, prototyping, and developer-handoff platform built with **Rust** and **Electron**.

> **Clean-Room Notice:** MIN-FIGMA is an independent implementation inspired by publicly documented product workflows in modern interface design tools. It contains zero proprietary code, assets, or private protocols.

---

## Core Architecture

- **Rust Core (`crates/`)**: Document model (`.minfigma`), 2D vector geometry & boolean ops, Flexbox/Auto Layout solver (`taffy`), spatial culling & render display-list compiler, undo/redo command engine, crash recovery, Dev Mode CSS/token inspector, SVG export, and an MCP server.
- **Native N-API Bridge (`crates/minfigma-napi`)**: In-process ABI-stable bridge (`napi-rs`) connecting Electron directly to Rust without background microservices.
- **Electron Shell (`apps/desktop/electron`)**: Resource-conscious window lifecycle, native menus, file dialogs, OS integration, and keyboard shortcuts.
- **React + TypeScript Studio (`apps/desktop/src`)**: High-density creative workspace with a warm obsidian/coffee design system, virtualized layers tree, interactive Canvas 2D renderer (dirty-flag on-demand rendering for ~0% idle CPU), inspector, Auto Layout controls, variables/modes, and prototype player.
- **CLI Launcher (`crates/minfigma-cli`)**: Launch directly from any terminal with `min-figma`.
- **Public Website (`apps/landing`)**: Independent product landing page and documentation entry point.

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

# Run desktop tests
npm test

# Launch desktop app in dev/local mode
npm run start
```

---

## Documentation

- [Architecture](ARCHITECTURE.md)
- [Feature Matrix & Roadmap](ROADMAP.md)
- [Contributing Guide](CONTRIBUTING.md)
- [Security & Privacy Policy](SECURITY.md)
- [Changelog](CHANGELOG.md)

## License

Licensed under the [Apache License 2.0](LICENSE).
