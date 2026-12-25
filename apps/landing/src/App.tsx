import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Code2,
  Component as ComponentIcon,
  Copy,
  Cpu,
  ExternalLink,
  FileCode2,
  GitFork,
  Layers,
  LayoutGrid,
  Play,
  Presentation,
  ShieldCheck,
  Terminal,
  Wrench,
} from 'lucide-react';
import { BrandMark } from './components/BrandMark';

const REPO_URL = 'https://github.com/Aokiro112/min-figma';

interface ScreenshotItem {
  id: string;
  label: string;
  title: string;
  src: string;
  alt: string;
  caption: string;
  tag: string;
}

const SCREENSHOTS: ScreenshotItem[] = [
  {
    id: 'dark-design',
    label: 'Design Editor (Dark)',
    title: 'UI3-Aligned 5-Region Desktop Studio',
    src: './screenshots/ui3_dark_design.png',
    alt: 'MIN-FIGMA dark graphite editor showing left navigation rail, pages and layers sidebar, infinite canvas with Auto Layout mobile frames and sticky note, floating bottom toolbar pill, and right inspector',
    caption:
      'Dark Graphite studio workspace with full-height navigation rail, collapsible pages & layers tree, floating bottom tool pill, and contextual inspector.',
    tag: 'Canvas 2D + Taffy Auto Layout',
  },
  {
    id: 'light-design',
    label: 'Light Studio Theme',
    title: 'Synchronized Variable Mode & Surface Theme',
    src: './screenshots/ui3_light_design.png',
    alt: 'MIN-FIGMA light theme editor inspecting a Primary CTA master component with Position, Layout, Appearance, Fill variable binding, Effects, and Export controls',
    caption:
      'Light Studio UI chrome synchronized with W3C color tokens while editing components, layout constraints, fills, and exports.',
    tag: 'Dark / Light Theme Tokens',
  },
  {
    id: 'prototype-wire',
    label: 'Prototype Wiring',
    title: 'Interactive Transition & Connector Graph',
    src: './screenshots/ui3_dark_prototype.png',
    alt: 'MIN-FIGMA prototype wiring mode showing Bezier navigation spline from Primary CTA to Specs Screen with On Click Slide Left transition controls',
    caption:
      'Visual Bezier flow connectors directly on the canvas with per-trigger Navigate, Back, Overlay, and transition duration controls.',
    tag: 'Interactive Flows',
  },
  {
    id: 'dev-mode',
    label: 'Dev Mode & Tokens',
    title: 'Offline CSS & W3C Design Token Inspector',
    src: './screenshots/ui3_dark_dev.png',
    alt: 'MIN-FIGMA Dev Mode inspector generating CSS rules, bound variable names, SVG/PNG export actions, Ready-for-Dev status toggle, and W3C JSON design tokens',
    caption:
      'Rust-generated CSS inspection, bound token names, handoff notes, Ready-for-Dev flag, and W3C Design Token JSON export without cloud lock-in.',
    tag: 'Developer Handoff',
  },
  {
    id: 'prototype-player',
    label: 'Prototype Player',
    title: 'Live In-App Prototype Preview Overlay',
    src: './screenshots/ui3_prototype_player.png',
    alt: 'MIN-FIGMA prototype player modal presenting an interactive mobile onboarding frame with Back, Restart, and Close controls',
    caption:
      'Interactive prototype runtime supporting frame navigation history, restart controls, clickable hotspots, and slide transitions.',
    tag: 'Local Runtime',
  },
];

const FEATURES = [
  {
    icon: LayoutGrid,
    title: 'Infinite Canvas & Smart Guides',
    desc: 'Rust-compiled viewport display lists drive an on-demand HiDPI Canvas 2D surface with cursor-centered zoom, marquee selection, rotation handles, and snap alignment guides.',
  },
  {
    icon: Layers,
    title: 'Taffy Auto Layout & Constraints',
    desc: 'Horizontal, vertical, and grid flex layout powered by Rust taffy, with Fixed, Hug Contents, and Fill Container sizing, gap, padding, and responsive edge pins.',
  },
  {
    icon: ComponentIcon,
    title: 'Components & Variable Modes',
    desc: 'Create reusable master components, instantiate linked copies across frames, bind fills to named tokens, and switch variable modes (e.g. Dark Graphite / Light Studio).',
  },
  {
    icon: Play,
    title: 'Interactive Prototyping & Slides',
    desc: 'Connect buttons and frames with On Click navigation, Back history, overlays, and transitions, plus dedicated Slide frames and a clean deck presenter.',
  },
  {
    icon: Code2,
    title: 'Dev Mode & Native CLI / MCP',
    desc: 'Inspect live Rust-generated CSS, copy W3C JSON tokens, export SVGs or PNGs, validate files headless, or expose documents to local AI tools via min-figma mcp.',
  },
  {
    icon: Presentation,
    title: 'Clean-Room Local Ownership',
    desc: 'Native versioned .minfigma UTF-8 JSON documents with atomic writes and crash recovery. Zero mandatory cloud accounts, subscriptions, or telemetry.',
  },
];

const ARCHITECTURE_STACK = [
  {
    crate: 'minfigma-model',
    role: 'Versioned .minfigma v1 schema, Pages, Nodes, VectorNetworks, Variables/Modes, Components, Comments, Prototypes, and JSON-patch Undo/Redo diffs.',
  },
  {
    crate: 'minfigma-geom',
    role: 'Affine 2D transforms, AABB spatial bounds, rotated hit-testing, snap guide computation, kurbo Bezier flattening, and i_overlay boolean ops.',
  },
  {
    crate: 'minfigma-layout',
    role: 'taffy Flexbox & Grid Auto Layout engine paired with parent-resize pin/stretch constraint calculations.',
  },
  {
    crate: 'minfigma-render',
    role: 'Viewport spatial culling, variable mode resolution, curved Bezier path triangulation, and flat display-list emission.',
  },
  {
    crate: 'minfigma-core & napi',
    role: 'Command dispatcher, atomic persistence + recovery snapshots, Dev CSS & W3C token export, SVG export, and zero-microservice N-API bridge into Electron.',
  },
  {
    crate: 'minfigma-cli & Desktop',
    role: 'clap terminal launcher (`min-figma`), stdio JSON-RPC MCP server, Electron desktop shell, and React 19 + TypeScript UI3 workspace.',
  },
];

const ROADMAP_ITEMS = [
  {
    name: 'UI3 5-Region Studio Shell (Dark & Light Graphite)',
    detail: 'Navigation rail, dynamic pages/layers sidebar, infinite canvas, contextual inspector, floating pill toolbar.',
    status: 'IMPLEMENTED' as const,
  },
  {
    name: 'Rust Document Engine & Atomic Persistence',
    detail: 'Schema v1 .minfigma files, migrations, undo/redo history, crash recovery snapshots, CLI validator.',
    status: 'IMPLEMENTED' as const,
  },
  {
    name: 'Shapes, Vector Networks, Pen Tool & Boolean Ops',
    detail: 'Frames, Sections, Rects, Ellipses, Lines, Arrows, Polygons, Stars, Images, Bezier paths via kurbo & i_overlay.',
    status: 'IMPLEMENTED' as const,
  },
  {
    name: 'Auto Layout (Taffy), Components & Variables',
    detail: 'Flex/Grid containers, sizing modes, master/instance creation, color variables and mode switching.',
    status: 'IMPLEMENTED' as const,
  },
  {
    name: 'Prototyping, Whiteboard Notes, Slides & Dev Mode',
    detail: 'Prototype flow wires & player, sticky notes, connectors, comments, slide deck mode, CSS/W3C token inspection, MCP server.',
    status: 'IMPLEMENTED' as const,
  },
  {
    name: 'Sandboxed Plugin Runtime Execution',
    detail: 'Manifest validation and permission checks exist; isolated Worker/iframe runtime bridge is in progress.',
    status: 'IN PROGRESS' as const,
  },
  {
    name: 'Component Variants & Multi-Property Sets',
    detail: 'Component sets exist in schema; full variant matrix property switching UI is scheduled next.',
    status: 'PLANNED' as const,
  },
  {
    name: 'Vector Draw Brush Engine, Timeline Motion & Optional AI',
    detail: 'Variable-width vector brushes, keyframe timelines, CRDT real-time sync, and opt-in AI providers.',
    status: 'PLANNED' as const,
  },
];

const FAQS = [
  {
    q: 'Does MIN-FIGMA require a cloud account or internet connection?',
    a: 'No. Core editing, Auto Layout computation, prototyping playback, Dev Mode CSS/token inspection, and .minfigma saving run 100% locally on your machine with zero telemetry.',
  },
  {
    q: 'Is MIN-FIGMA affiliated with Figma or built from proprietary code?',
    a: 'No. MIN-FIGMA is an independent, clean-room, Apache-2.0 open-source desktop application modeled around publicly documented UI design workflows. It uses original Rust crates, SVG icons from Lucide, SIL OFL fonts (Inter & JetBrains Mono), and original branding.',
  },
  {
    q: 'Why combine Rust with Electron and Canvas 2D?',
    a: 'Rust handles geometry, hit-testing, boolean operations, Taffy Flexbox/Grid layout, and viewport culling in native memory via N-API, while Electron + React provides predictable desktop packaging and accessible UI chrome driving an on-demand Canvas 2D loop.',
  },
  {
    q: 'Is an unverified remote curl installer active right now?',
    a: 'Not yet. While scripts/install.sh defines the checksum-verified user-local Linux installer (`~/.local/bin/min-figma`), no public release mirror domain is published yet. Clone the repository and build from source cleanly using the commands below.',
  },
  {
    q: 'How are optional AI integrations handled?',
    a: 'AI helpers are disabled by default (`MIN_FIGMA_AI_PROVIDER=none`) and will never send local design files externally unless explicitly configured by the user.',
  },
];

export const App: React.FC = () => {
  const [activeShotId, setActiveShotId] = React.useState<string>(SCREENSHOTS[0].id);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [installTab, setInstallTab] = React.useState<'source' | 'cli' | 'installer'>('source');

  const activeShot = SCREENSHOTS.find((s) => s.id === activeShotId) ?? SCREENSHOTS[0];

  const copyCommand = async (id: string, text: string) => {
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard API unavailable in headless test environments
    }
  };

  const sourceBuildSnippet = `git clone ${REPO_URL}.git
cd min-figma
cargo test --workspace
npm install
npm run build:native
npm run build:desktop
npm start`;

  const cliUsageSnippet = `min-figma                          # Launch desktop studio
min-figma --open ./app.minfigma    # Open a native project
min-figma validate ./app.minfigma  # Verify schema & integrity
min-figma export ./app.minfigma --format svg --out ./export.svg
min-figma mcp ./app.minfigma       # Start local stdio MCP server`;

  const installerScriptSnippet = `# Planned release-channel UX once signed GitHub Releases are published:
# curl -fsSL https://<verified-release-host>/install.sh | bash
#
# Local verified Linux installer included in repository (no sudo required):
bash ./scripts/install.sh --from-local ./dist-release/min-figma-linux-x64.tar.gz
min-figma --version`;

  const currentInstallText =
    installTab === 'source'
      ? sourceBuildSnippet
      : installTab === 'cli'
        ? cliUsageSnippet
        : installerScriptSnippet;

  return (
    <div className="site-shell">
      <header className="top-nav">
        <div className="container top-nav-inner">
          <a href="#hero" className="brand-link">
            <BrandMark size={22} />
            <span>MIN-FIGMA</span>
          </a>

          <nav className="nav-links" aria-label="Primary Navigation">
            <a href="#features">Features</a>
            <a href="#screenshots">Screenshots</a>
            <a href="#install">Install</a>
            <a href="#architecture">Architecture</a>
            <a href="#roadmap">Roadmap</a>
            <a href="#contribute">Contribute</a>
          </nav>

          <div className="nav-actions">
            <a href={REPO_URL} className="btn" target="_blank" rel="noreferrer">
              <GitFork size={14} />
              <span>GitHub</span>
            </a>
            <a href="#install" className="btn btn-primary">
              <span>Build &amp; Run</span>
              <ArrowRight size={14} />
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* 1. Hero Section */}
        <section id="hero" className="hero">
          <div className="container">
            <div className="hero-header">
              <span className="eyebrow">Open-Source Clean-Room Design Studio · Rust + Electron</span>
              <h1 className="hero-title">Design interfaces locally, without lock-in.</h1>
              <p className="hero-subtitle">
                MIN-FIGMA combines a native Rust geometry, Taffy Auto Layout, and vector display-list
                engine with a familiar Electron desktop studio, portable <code>.minfigma</code> files,
                interactive prototyping, and offline Dev Mode handoff.
              </p>
              <div className="hero-ctas">
                <a href="#install" className="btn btn-primary btn-lg">
                  <Terminal size={16} />
                  <span>Build from Source</span>
                </a>
                <a href="#screenshots" className="btn btn-lg">
                  <span>Inspect Real Screenshots</span>
                </a>
                <a href={REPO_URL} className="btn btn-lg" target="_blank" rel="noreferrer">
                  <ExternalLink size={15} />
                  <span>GitHub Repository</span>
                </a>
              </div>
            </div>

            <div className="stage-card" aria-label="Live Application Preview">
              <div className="stage-chrome">
                <div className="stage-title-left">
                  <span className="window-dots" aria-hidden="true">
                    <span className="window-dot" />
                    <span className="window-dot" />
                    <span className="window-dot" />
                  </span>
                  <span>{activeShot.title}</span>
                </div>
                <div className="shot-tabs" role="tablist" aria-label="Hero Screenshot Switcher">
                  {SCREENSHOTS.map((shot) => (
                    <button
                      key={shot.id}
                      type="button"
                      role="tab"
                      aria-selected={shot.id === activeShot.id}
                      className={`shot-tab ${shot.id === activeShot.id ? 'active' : ''}`}
                      onClick={() => setActiveShotId(shot.id)}
                    >
                      {shot.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="stage-image-wrap">
                <img src={activeShot.src} alt={activeShot.alt} className="stage-image" />
              </div>
              <div className="stage-caption">
                <span>{activeShot.caption}</span>
                <code>{activeShot.tag}</code>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Product Introduction */}
        <section id="intro" className="section">
          <div className="container">
            <div className="section-header">
              <div className="section-kicker">01 · Product Vision</div>
              <h2 className="section-title">
                Built like a desktop engineering tool, not a cloud SaaS wrapper.
              </h2>
              <p className="section-desc">
                Modern UI design spans layout systems, reusable components, design tokens, prototype
                flows, whiteboards, presentation decks, and developer inspection. MIN-FIGMA brings those
                workflows together inside a local-first workspace you own outright.
              </p>
            </div>
            <div className="grid-3">
              <article className="card">
                <div className="card-icon">
                  <ShieldCheck size={17} />
                </div>
                <h3>100% Local-First Ownership</h3>
                <p>
                  Projects save atomically to open JSON <code>.minfigma</code> files with crash
                  recovery. Work completely offline with zero account walls or background tracking.
                </p>
              </article>
              <article className="card">
                <div className="card-icon">
                  <Cpu size={17} />
                </div>
                <h3>Native Rust Engine Inside</h3>
                <p>
                  Document mutations, Bezier geometry, boolean ops, Flexbox/Grid layout, and viewport
                  culling run in compiled Rust over N-API instead of heavy background microservices.
                </p>
              </article>
              <article className="card">
                <div className="card-icon">
                  <Wrench size={17} />
                </div>
                <h3>Clean-Room &amp; Extensible</h3>
                <p>
                  Independent Apache-2.0 codebase with schema migrations, validated plugin manifests,
                  W3C token JSON exports, SVG/PNG rendering, and a local <code>min-figma mcp</code>{' '}
                  bridge.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* 3. Major Features */}
        <section id="features" className="section">
          <div className="container">
            <div className="section-header">
              <div className="section-kicker">02 · Capabilities</div>
              <h2 className="section-title">Complete core design, prototype, and handoff stack.</h2>
              <p className="section-desc">
                Every control in the desktop editor connects directly to real Rust document commands and
                synchronized canvas state.
              </p>
            </div>
            <div className="grid-3">
              {FEATURES.map((f) => {
                const Icon = f.icon;
                return (
                  <article key={f.title} className="card">
                    <div className="card-icon">
                      <Icon size={17} />
                    </div>
                    <h3>{f.title}</h3>
                    <p>{f.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. How It Works */}
        <section id="how-it-works" className="section">
          <div className="container">
            <div className="section-header">
              <div className="section-kicker">03 · Workflow</div>
              <h2 className="section-title">How MIN-FIGMA keeps canvas, layers, and specs in sync.</h2>
            </div>
            <div className="grid-3">
              <article className="card">
                <div className="section-kicker">Step 01</div>
                <h3>Edit Directly on Canvas or Inspector</h3>
                <p>
                  Every pointer drag, layer reorder, color token selection, or Auto Layout edit emits a
                  typed command to the Rust document engine.
                </p>
              </article>
              <article className="card">
                <div className="section-kicker">Step 02</div>
                <h3>Rust Solves Layout &amp; Viewport Culling</h3>
                <p>
                  <code>minfigma-layout</code> recomputes Taffy boxes and edge constraints while{' '}
                  <code>minfigma-render</code> resolves active variable modes and culls off-screen
                  nodes on demand.
                </p>
              </article>
              <article className="card">
                <div className="section-kicker">Step 03</div>
                <h3>Present, Inspect, or Export via CLI</h3>
                <p>
                  Switch immediately into Prototype Player, Presentation Slides, Dev Mode CSS/W3C
                  tokens, SVG/PNG export, or headless <code>min-figma validate</code> checks.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* 5. Real Product Screenshots */}
        <section id="screenshots" className="section">
          <div className="container">
            <div className="section-header">
              <div className="section-kicker">04 · Real Desktop Captures</div>
              <h2 className="section-title">Captured directly from the compiled Electron app.</h2>
              <p className="section-desc">
                No mocked vectors or synthetic UI renders—every screenshot below is captured live from
                the desktop application.
              </p>
            </div>
            <div className="grid-2">
              {SCREENSHOTS.slice(1).map((shot) => (
                <article key={shot.id} className="stage-card">
                  <div className="stage-chrome">
                    <span className="stage-title-left">{shot.label}</span>
                    <code>{shot.tag}</code>
                  </div>
                  <div className="stage-image-wrap">
                    <img src={shot.src} alt={shot.alt} className="stage-image" loading="lazy" />
                  </div>
                  <div className="stage-caption">
                    <span>{shot.caption}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Installation Instructions */}
        <section id="install" className="section">
          <div className="container">
            <div className="section-header">
              <div className="section-kicker">05 · Installation</div>
              <h2 className="section-title">Run locally from source or use the CLI.</h2>
              <p className="section-desc">
                Requires Rust (<code>cargo</code>) and Node.js <code>&gt;= 20</code>. Core workflows
                work offline with zero external service setup.
              </p>
            </div>

            <div className="shot-tabs" role="tablist" aria-label="Installation Method" style={{ marginBottom: 12 }}>
              <button
                type="button"
                role="tab"
                aria-selected={installTab === 'source'}
                className={`shot-tab ${installTab === 'source' ? 'active' : ''}`}
                onClick={() => setInstallTab('source')}
              >
                Source Build (Linux / macOS / Windows)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={installTab === 'cli'}
                className={`shot-tab ${installTab === 'cli' ? 'active' : ''}`}
                onClick={() => setInstallTab('cli')}
              >
                min-figma CLI Commands
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={installTab === 'installer'}
                className={`shot-tab ${installTab === 'installer' ? 'active' : ''}`}
                onClick={() => setInstallTab('installer')}
              >
                Checksummed Installer Script
              </button>
            </div>

            <div className="code-panel">
              <div className="code-panel-head">
                <span>
                  {installTab === 'source'
                    ? 'bash — clone, test, build native N-API + desktop'
                    : installTab === 'cli'
                      ? 'bash — headless inspection, export & MCP'
                      : 'bash — scripts/install.sh (local checksum verification)'}
                </span>
                <button
                  type="button"
                  className="copy-btn"
                  onClick={() => void copyCommand(installTab, currentInstallText)}
                >
                  {copiedId === installTab ? <Check size={12} /> : <Copy size={12} />}
                  <span>{copiedId === installTab ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre>
                <code>{currentInstallText}</code>
              </pre>
            </div>

            <div className="notice-banner" role="note">
              <strong>Installer publication status:</strong> Prebuilt binary tarballs and a signed
              public release mirror for one-line <code>curl ... | bash</code> installation are not
              published yet. Verify release checksums on GitHub Releases before running automated
              install scripts.
            </div>
          </div>
        </section>

        {/* 7. Technology & Architecture */}
        <section id="architecture" className="section">
          <div className="container">
            <div className="section-header">
              <div className="section-kicker">06 · Engineering Architecture</div>
              <h2 className="section-title">Modular Rust workspace bridged in-process via N-API.</h2>
              <p className="section-desc">
                Rather than duplicating state across Electron background workers, a single native{' '}
                <code>minfigma.node</code> addon handles layout, geometry, and persistence in-process.
              </p>
            </div>
            <div className="stack-list">
              {ARCHITECTURE_STACK.map((row) => (
                <div key={row.crate} className="stack-row">
                  <div className="stack-name">{row.crate}</div>
                  <div className="section-desc">{row.role}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 8. Roadmap */}
        <section id="roadmap" className="section">
          <div className="container">
            <div className="section-header">
              <div className="section-kicker">07 · Honest Roadmap</div>
              <h2 className="section-title">Clear status across implemented and upcoming phases.</h2>
              <p className="section-desc">
                Only features verified by automated tests and runnable desktop builds are marked{' '}
                <code>IMPLEMENTED</code>.
              </p>
            </div>
            <div className="roadmap-grid">
              {ROADMAP_ITEMS.map((item) => {
                const badgeClass =
                  item.status === 'IMPLEMENTED'
                    ? 'implemented'
                    : item.status === 'IN PROGRESS'
                      ? 'progress'
                      : 'planned';
                return (
                  <div key={item.name} className="roadmap-item">
                    <div>
                      <h3 style={{ margin: '0 0 4px', fontSize: 14.5 }}>{item.name}</h3>
                      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
                        {item.detail}
                      </p>
                    </div>
                    <span className={`badge ${badgeClass}`}>{item.status}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 9. Contribute Section */}
        <section id="contribute" className="section">
          <div className="container">
            <div className="section-header">
              <div className="section-kicker">08 · Open-Source Community</div>
              <h2 className="section-title">Contribute to MIN-FIGMA</h2>
              <p className="section-desc">
                MIN-FIGMA is Apache-2.0 licensed clean-room software. Pull requests covering Rust layout
                math, vector booleans, plugin sandboxing, accessibility, and documentation are welcome.
              </p>
            </div>
            <div className="grid-3">
              <article className="card">
                <h3>Source &amp; Pull Requests</h3>
                <p style={{ marginBottom: 14 }}>
                  Fork the repository, add tests covering your Rust or React changes, and submit focused
                  commits.
                </p>
                <a href={REPO_URL} className="btn btn-primary" target="_blank" rel="noreferrer">
                  <GitFork size={14} />
                  <span>Open Repository</span>
                </a>
              </article>
              <article className="card">
                <h3>Report a Bug</h3>
                <p style={{ marginBottom: 14 }}>
                  Include OS version, reproduction steps, and sample <code>.minfigma</code> snippets via
                  our GitHub issue template.
                </p>
                <a href={`${REPO_URL}/issues/new/choose`} className="btn" target="_blank" rel="noreferrer">
                  <span>Open Bug Issue</span>
                </a>
              </article>
              <article className="card">
                <h3>Request a Feature</h3>
                <p style={{ marginBottom: 14 }}>
                  Propose workflow improvements while preserving clean-room boundaries and local-first
                  privacy.
                </p>
                <a href={`${REPO_URL}/issues/new/choose`} className="btn" target="_blank" rel="noreferrer">
                  <span>Propose Feature</span>
                </a>
              </article>
            </div>
          </div>
        </section>

        {/* 10. Documentation */}
        <section id="docs" className="section">
          <div className="container">
            <div className="section-header">
              <div className="section-kicker">09 · Documentation</div>
              <h2 className="section-title">Technical guides shipped alongside the codebase.</h2>
            </div>
            <div className="grid-3">
              {[
                ['README.md', 'Project overview, workspace prerequisites, and CLI usage examples.'],
                ['ARCHITECTURE.md', 'Crate boundaries, N-API bridge, Canvas 2D evaluation, and .minfigma schema.'],
                ['ROADMAP.md', 'Complete feature tracking table separating implemented and planned capabilities.'],
                ['CONTRIBUTING.md', 'Clean-room rules, commit conventions, and local test commands.'],
                ['SECURITY.md', 'Offline-by-default privacy commitments, plugin isolation, and advisory reporting.'],
                ['CHANGELOG.md', 'Release and rebuild history tracked chronologically.'],
              ].map(([docName, docDesc]) => (
                <a
                  key={docName}
                  href={`${REPO_URL}/blob/main/${docName}`}
                  target="_blank"
                  rel="noreferrer"
                  className="card"
                >
                  <div className="card-icon">
                    {docName === 'ARCHITECTURE.md' ? <FileCode2 size={17} /> : <BookOpen size={17} />}
                  </div>
                  <h3>{docName}</h3>
                  <p>{docDesc}</p>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* 11. FAQ */}
        <section id="faq" className="section">
          <div className="container">
            <div className="section-header">
              <div className="section-kicker">10 · Frequently Asked Questions</div>
              <h2 className="section-title">Technical &amp; licensing answers.</h2>
            </div>
            <div className="faq-list">
              {FAQS.map((item) => (
                <details key={item.q} className="faq-item">
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* 12. Footer */}
      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <div className="brand-link" style={{ marginBottom: 8 }}>
              <BrandMark size={20} />
              <span>MIN-FIGMA</span>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Apache License 2.0 · Zero telemetry · Offline by default · Clean-room open source
            </div>
          </div>
          <div className="footer-links">
            <a href={REPO_URL} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href={`${REPO_URL}/blob/main/ARCHITECTURE.md`} target="_blank" rel="noreferrer">
              Architecture
            </a>
            <a href={`${REPO_URL}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noreferrer">
              Contributing
            </a>
            <a href={`${REPO_URL}/blob/main/SECURITY.md`} target="_blank" rel="noreferrer">
              Security &amp; Privacy
            </a>
            <a href={`${REPO_URL}/blob/main/LICENSE`} target="_blank" rel="noreferrer">
              License
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
