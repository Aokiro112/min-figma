import React from 'react';
import { BookOpen, Check, Copy, ExternalLink, FileCode2, GitFork } from 'lucide-react';
import { IsometricHeroScene } from './components/IsometricHeroScene';

const REPO_URL = 'https://github.com/Aokiro112/min-figma';

const SCREENSHOTS = [
  {
    id: 'components',
    label: 'Components & UI3',
    file: 'AppShell.minfigma — Components Panel',
    title: 'Studio Workspace & Component Inspector',
    src: './screenshots/ui3_dark_design.png',
    alt: 'MIN-FIGMA UI3 workspace showing reusable components, active canvas frame, contextual inspector, and floating toolbar',
  },
  {
    id: 'light',
    label: 'Light Graphite',
    file: 'AppShell.minfigma — Light Theme',
    title: 'Light Theme Workspace & Variable Switch',
    src: './screenshots/ui3_light_design.png',
    alt: 'MIN-FIGMA light theme workspace showing pages sidebar, layer hierarchy, selection outline, and design properties panel',
  },
  {
    id: 'prototype',
    label: 'Prototype Wiring',
    file: 'Onboarding.minfigma — Flow Canvas',
    title: 'Interactive Prototype Flow Connections',
    src: './screenshots/ui3_dark_prototype.png',
    alt: 'MIN-FIGMA prototype wiring mode showing Bezier navigation spline from CTA button to destination frame with transition controls',
  },
  {
    id: 'dev-mode',
    label: 'Dev Mode & Tokens',
    file: 'DesignTokens.minfigma — Inspect Mode',
    title: 'Offline CSS & W3C Design Token Inspector',
    src: './screenshots/ui3_dark_dev.png',
    alt: 'MIN-FIGMA Dev Mode inspector outputting CSS declarations, bound variable names, export controls, and W3C JSON design tokens',
  },
  {
    id: 'player',
    label: 'Prototype Player',
    file: 'Onboarding.minfigma — Local Runtime',
    title: 'Local Prototype Preview Window',
    src: './screenshots/ui3_prototype_player.png',
    alt: 'MIN-FIGMA local prototype player presenting interactive screens with back, restart, and close controls',
  },
] as const;

const CRATES = [
  {
    crate: 'minfigma-model',
    tag: 'Schema v1',
    role: 'Pages, nodes, vector networks, variables, components, comments, prototypes, and JSON-patch undo history.',
  },
  {
    crate: 'minfigma-geom',
    tag: 'Math & Booleans',
    role: 'Affine 2D transforms, rotated hit-testing, snap guide detection, kurbo curves, and i_overlay booleans.',
  },
  {
    crate: 'minfigma-layout',
    tag: 'Taffy Engine',
    role: 'Flexbox and grid Auto Layout evaluation paired with parent-resize pin and stretch constraints.',
  },
  {
    crate: 'minfigma-render',
    tag: 'Display Lists',
    role: 'Viewport spatial culling, variable mode resolution, curved Bezier triangulation, and Canvas 2D emission.',
  },
  {
    crate: 'minfigma-core + napi',
    tag: 'In-Process',
    role: 'Command dispatch, atomic file saves, recovery snapshots, Dev CSS export, SVG generation, and N-API bridge.',
  },
  {
    crate: 'minfigma-cli + Desktop',
    tag: 'App Shell',
    role: 'Clap command binary, stdio JSON-RPC MCP server, Electron host, and React 19 UI3 workspace.',
  },
] as const;

const ROADMAP_ITEMS = [
  {
    name: 'UI3 Studio Workspace (Dark & Light Graphite)',
    detail: 'Navigation rail, pages and layers tree, infinite canvas, right inspector, and floating toolbar.',
    status: 'IMPLEMENTED' as const,
  },
  {
    name: 'Rust Document Engine & Atomic Persistence',
    detail: 'Schema v1 .minfigma files, migrations, undo history, crash recovery snapshots, CLI validator.',
    status: 'IMPLEMENTED' as const,
  },
  {
    name: 'Shapes, Vector Networks, Pen Tool & Booleans',
    detail: 'Frames, sections, primitives, images, and Bezier paths powered by kurbo and i_overlay.',
    status: 'IMPLEMENTED' as const,
  },
  {
    name: 'Auto Layout (Taffy), Components & Variables',
    detail: 'Flex/grid containers, hug/fill sizing modes, master instances, and color mode switching.',
    status: 'IMPLEMENTED' as const,
  },
  {
    name: 'Sandboxed Plugin Runtime Execution',
    detail: 'Manifest validation and permission checks work today; isolated worker runtime bridge is underway.',
    status: 'IN PROGRESS' as const,
  },
  {
    name: 'Component Variant Matrix & Multi-User CRDT',
    detail: 'Variant property switching UI, vector brushes, and optional CRDT sync follow core stabilization.',
    status: 'PLANNED' as const,
  },
] as const;

const FAQS = [
  {
    q: 'Does MIN-FIGMA require a cloud account or network connection?',
    a: 'No. Canvas editing, Auto Layout solving, prototype playback, CSS token inspect, and .minfigma saves run locally with zero outbound calls.',
  },
  {
    q: 'Is MIN-FIGMA built from clean-room open-source code?',
    a: 'Yes. It ships under Apache License 2.0 using original Rust crates, Lucide interface glyphs, SIL OFL typefaces, and custom branding.',
  },
  {
    q: 'Why bridge Rust into Electron via N-API instead of IPC workers?',
    a: 'Keeping geometry, Taffy layout, and viewport culling inside one in-process native addon prevents duplicate scene serialization across processes.',
  },
  {
    q: 'Is a public curl release installer live right now?',
    a: 'Not yet. While scripts/install.sh performs local checksummed installs into ~/.local/bin, public tarball mirrors are pending signed releases.',
  },
] as const;

const LAYOUT_DIAGRAM_SPEC = JSON.stringify({
  layout: 'lanes',
  curve: 'curve',
  alt: 'Scene node changes pass through minfigma-layout in Rust across flex bounds, constraints, and render lists.',
  input: { label: 'Scene Node', icon: 'ui:file-code', meta: '142 layers' },
  core: { label: 'minfigma-layout', icon: 'ui:cpu' },
  lanes: [
    { label: 'Flex Bounds', icon: 'ui:layers', meta: 'taffy solve', done: true },
    { label: 'Snap Guides', icon: 'ui:microchip', meta: '0.4 ms', done: true },
    { label: 'CSS Spec', icon: 'typescript', meta: 'ready', done: true },
  ],
  output: { label: 'Display List', icon: 'rust', done: true },
});

const SOURCE_SNIPPET = `git clone ${REPO_URL}.git
cd min-figma
cargo test --workspace
npm install
npm run build:native
npm run build:desktop
npm start`;

const CLI_SNIPPET = `min-figma                          # Launch desktop studio
min-figma --open ./app.minfigma    # Open a native project
min-figma validate ./app.minfigma  # Verify schema & integrity
min-figma export ./app.minfigma --format svg --out ./export.svg
min-figma mcp ./app.minfigma       # Start local stdio MCP server`;

const INSTALLER_SNIPPET = `# Local checksummed Linux installer included in repository:
bash ./scripts/install.sh --from-local ./dist-release/min-figma-linux-x64.tar.gz
min-figma --version`;

export const App: React.FC = () => {
  const [activeShotId, setActiveShotId] = React.useState<string>(SCREENSHOTS[0].id);
  const [installTab, setInstallTab] = React.useState<'source' | 'cli' | 'installer'>('source');
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const win = window as unknown as { __mfKitLoaded?: boolean };
    if (
      typeof window === 'undefined' ||
      win.__mfKitLoaded ||
      /jsdom/i.test(window.navigator?.userAgent || '')
    ) {
      return;
    }
    win.__mfKitLoaded = true;

    const kitScripts = [
      './design-kit/system.js',
      './design-kit/motion/motion.js',
      './design-kit/layout/layout.js',
      './design-kit/diagrams/mount.js',
    ];
    for (const src of kitScripts) {
      if (!document.querySelector(`script[data-kit="${src}"]`)) {
        const script = document.createElement('script');
        script.type = 'module';
        script.src = src;
        script.dataset.kit = src;
        document.body.appendChild(script);
      }
    }
  }, []);

  const activeShot = SCREENSHOTS.find((s) => s.id === activeShotId) ?? SCREENSHOTS[0];
  const currentSnippet =
    installTab === 'source'
      ? SOURCE_SNIPPET
      : installTab === 'cli'
        ? CLI_SNIPPET
        : INSTALLER_SNIPPET;

  const copyCommand = async (id: string, text: string) => {
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard unavailable in restricted browser contexts
    }
  };

  return (
    <>
      <header className="nav nav--centre">
        <div className="wrap nav__bar">
          <a className="skip-link" href="#top">
            Skip to content
          </a>
          <a className="nav__logo" href="#top">
            <span className="mark" data-mark="ring" aria-hidden="true" />
            MIN-FIGMA
          </a>

          <nav className="nav__links" aria-label="Main">
            <div className="nav__item">
              <a className="nav__link" href="#features">
                Features{' '}
                <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
                  <path
                    d="M3 4.5l3 3 3-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
              <div className="nav__menu">
                <div className="wrap grid">
                  <div className="menu-col span-3">
                    <p className="t-label">Design Engine</p>
                    <a href="#features">
                      Taffy Auto Layout<span>Flex, grid, and edge constraints</span>
                    </a>
                    <a href="#features">
                      Vector Booleans<span>Kurbo curves and union operations</span>
                    </a>
                    <a href="#captures">
                      UI3 Studio Modes<span>Dark, light, prototype, and inspect</span>
                    </a>
                  </div>
                  <div className="menu-col span-3">
                    <p className="t-label">Developer Handoff</p>
                    <a href="#features">
                      Offline Dev Mode<span>CSS rules and W3C JSON tokens</span>
                    </a>
                    <a href="#architecture">
                      Rust N-API Bridge<span>Seven local crates with zero cloud lock</span>
                    </a>
                    <a href="#install">
                      Headless CLI &amp; MCP<span>Validate schemas and export SVG</span>
                    </a>
                  </div>
                  <a className="menu-card span-3 start-10" href="#captures">
                    <div className="panel">
                      <img
                        className="frame__img"
                        src="./screenshots/ui3_dark_dev.png"
                        alt="MIN-FIGMA offline CSS Dev Mode inspector"
                        width={1651}
                        height={960}
                        loading="lazy"
                      />
                    </div>
                    <span className="t-card">Offline Dev Mode</span>
                    <span className="t-small muted">W3C tokens and CSS rules</span>
                  </a>
                </div>
              </div>
            </div>

            <div className="nav__item">
              <a className="nav__link" href="#captures">
                Captures
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#architecture">
                Crates
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#roadmap">
                Roadmap
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#install">
                Install
              </a>
            </div>
          </nav>

          <div className="nav__actions">
            <a className="nav__link" href={REPO_URL} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a className="btn btn--primary" href="#install">
              Build locally
            </a>
          </div>

          <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path
                d="M2 5h14M2 13h14"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </header>

      <main id="top">
        {/* 1. Hero (hero--collage) */}
        <section className="hero hero--collage" data-enter aria-labelledby="hero-h">
          <div className="wrap">
            <div className="hero-text grid hero__grid">
              <div className="hero__text span-5">
                <h1 id="hero-h">Local design studio for desktop teams</h1>
                <p className="hero__lead">
                  Create vector interfaces, Taffy Auto Layout frames, prototype flows, and offline
                  Dev Mode CSS locally in portable <code>.minfigma</code> files.
                </p>
                <div className="btn-row">
                  <a className="btn btn--primary" href="#install">
                    Build locally
                    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                      <path className="m-arrow__stem" d="M1 6h8" />
                      <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
                    </svg>
                  </a>
                  <a className="btn btn--secondary" href="#captures">
                    Inspect UI captures
                  </a>
                </div>
                <p className="hero__proof">
                  Apache-2.0 source with 7 Rust crates and zero cloud accounts.
                </p>
              </div>

              <IsometricHeroScene />
            </div>
          </div>
        </section>

        {/* 2. Real Desktop Captures (app-frame + mode tabs) */}
        <section className="section ground-surface" id="captures" aria-labelledby="captures-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="captures-h">
                Inspect every editor mode.{' '}
                <span className="muted">Captured from 1651 × 960 desktop builds.</span>
              </h2>
            </div>

            <div className="tabs" role="tablist" aria-label="MIN-FIGMA Workspace Views">
              {SCREENSHOTS.map((shot) => (
                <button
                  key={shot.id}
                  type="button"
                  role="tab"
                  aria-selected={shot.id === activeShot.id}
                  className="tab"
                  onClick={() => setActiveShotId(shot.id)}
                >
                  {shot.label}
                </button>
              ))}
            </div>

            <div className="grid capture-grid">
              <div
                className="capture-window span-8"
                role="img"
                aria-label={`${activeShot.title}: ${activeShot.alt}`}
              >
                <div className="capture-window__bar">
                  <div className="capture-window__left">
                    <span className="capture-window__dots" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span>{activeShot.file}</span>
                  </div>
                  <span className="capture-window__meta">1651 × 960</span>
                </div>
                <div className="capture-window__stage">
                  <img
                    className="capture-window__img"
                    src={activeShot.src}
                    alt={activeShot.alt}
                    width={1651}
                    height={960}
                    loading="lazy"
                  />
                </div>
              </div>

              <aside className="capture-aside span-4 start-9">
                <h3>{activeShot.title}</h3>
                <p>{activeShot.alt}</p>
                <ul className="capture-meta-list">
                  <li>
                    <span>Mode</span>
                    <b>{activeShot.label}</b>
                  </li>
                  <li>
                    <span>Resolution</span>
                    <b>1651 × 960</b>
                  </li>
                  <li>
                    <span>Document</span>
                    <b>{activeShot.file.split(' — ')[0]}</b>
                  </li>
                  <li>
                    <span>Engine</span>
                    <b>minfigma-render + Canvas 2D</b>
                  </li>
                </ul>
              </aside>
            </div>
          </div>
        </section>

        {/* 3. Four Native Subsystems (features-2x2, 2 screens via .g2) */}
        <section className="section g2" id="features" aria-labelledby="features-h">
          <div className="wrap">
            <div className="group">
              <div className="section-head">
                <h2 id="features-h">
                  Four native subsystems inside one desktop process
                </h2>
              </div>

              <div className="grid">
                <article className="card card--row card--open span-6">
                  <h3>Solve Taffy Auto Layout</h3>
                  <p>
                    Compute fixed, hug, and fill container constraints in Rust before submitting a
                    Canvas 2D display list.
                  </p>
                  <div className="panel">
                    <div className="dg" data-diagram={LAYOUT_DIAGRAM_SPEC} data-icon-base="./design-kit/icons" />
                  </div>
                </article>

                <article className="card card--row card--open span-6">
                  <h3>Generate offline Dev Mode CSS</h3>
                  <p>
                    Inspect node bounds, typography tokens, and W3C JSON definitions without external
                    sync dependencies.
                  </p>
                  <div className="panel">
                    <div className="stage stage--fade-b">
                      <div
                        className="at-corner fit"
                        style={{ '--fit-max': '460px', '--ax': '28px', '--ay': '32px' } as React.CSSProperties}
                      >
                        <div className="ui ui-panel ui-diff" data-ui="diff-review">
                          <div className="ui-diff__head">
                            <span className="ui-diff__tool" aria-hidden="true">
                              <img
                                src="./design-kit/icons/typescript.svg"
                                alt=""
                                width={18}
                                height={18}
                                loading="lazy"
                              />
                            </span>
                            <span className="ui-diff__repo">minfigma</span>
                            <i className="ui-diff__slash" aria-hidden="true">
                              /
                            </i>
                            <span className="ui-diff__path">
                              <span className="ui-diff__dir">tokens/</span>
                              <b>button.css</b>
                            </span>
                            <span className="ui-spacer" />
                            <span className="ui-diff__stat">
                              <b className="is-add">
                                <span className="ui-diff__now">+4</span>
                              </b>
                              <b className="is-del">
                                <span className="ui-diff__now">-2</span>
                              </b>
                            </span>
                          </div>
                          <div className="ui-diff__hunk">
                            <span>@@ -12,6 +12,8 @@</span>{' '}
                            <em className="ui-diff__sig">.cta-primary</em>
                          </div>
                          <div className="ui-diff__lines">
                            <div className="ui-diff__ln is-del">
                              <i>12</i>
                              <i />
                              <span className="ui-diff__code" data-i="1">
                                background: #2c2d38;
                              </span>
                            </div>
                            <div className="ui-diff__ln is-add">
                              <i />
                              <i>12</i>
                              <span className="ui-diff__code" data-i="1">
                                background: var(--charcoal);
                              </span>
                            </div>
                            <div className="ui-diff__ln is-target" data-diff-target>
                              <i>13</i>
                              <i>13</i>
                              <span className="ui-diff__code" data-i="1">
                                color: var(--pale-ivory);
                              </span>
                            </div>
                            <div className="ui-diff__thread">
                              <div className="ui-diff__by">
                                <span className="ui-avatar" data-tone="2">
                                  MF
                                </span>
                                <span className="ui-diff__name">Dev Inspect</span>
                                <span className="ui-diff__time">local</span>
                                <span className="ui-spacer" />
                                <span className="ui-chip ui-diff__done">W3C Export</span>
                              </div>
                              <div className="ui-diff__msg">
                                Bound tokens <code>--charcoal</code> and <code>--pale-ivory</code>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            </div>

            <div className="group">
              <div className="grid">
                <article className="card card--row card--open span-6">
                  <h3>Validate projects via headless CLI</h3>
                  <p>
                    Run integrity checks, render static SVGs, or launch the stdio MCP bridge directly
                    from your shell.
                  </p>
                  <div className="panel">
                    <div className="stage">
                      <div
                        className="at-rise fit"
                        style={
                          {
                            '--fit-max': '440px',
                            '--ax': 'max(24px, 50% - 220px)',
                            '--ay': '28px',
                            '--ay-sm': '16px',
                          } as React.CSSProperties
                        }
                        data-ui-loop
                      >
                        <div className="ui ui-panel ui-term" data-ui="terminal-run">
                          <div className="ui-term__head">
                            <span className="ui-dots" aria-hidden="true">
                              <i />
                              <i />
                              <i />
                            </span>
                            <span className="ui-term__title">min-figma</span>
                            <span className="ui-meta">bash</span>
                            <span className="ui-spacer" />
                            <span className="ui-chip ui-chip--plain ui-term__branch">main</span>
                          </div>
                          <div className="ui-term__screen" data-term-screen>
                            <div className="ui-term__track" data-term-track>
                              <div className="ui-term__ln ui-term__cmd">
                                <span className="ui-term__cwd">~/min-figma</span>
                                <span className="ui-term__sig">$</span>
                                <span className="ui-term__typed" data-term-cmd>
                                  cargo test --workspace
                                </span>
                              </div>
                              <div className="ui-term__ln ui-term__meter" data-term-out data-term-meter>
                                <span className="ui-term__bar" style={{ '--p': 1 } as React.CSSProperties}>
                                  <i />
                                </span>
                                <span className="ui-term__count" data-term-count>
                                  7 of 7 crates
                                </span>
                              </div>
                              <div className="ui-term__ln ui-term__log" data-term-out data-term-step>
                                <span className="ui-term__path">minfigma-model</span>
                                <span className="ui-term__n">6 tests</span>
                                <span className="ui-term__t">passed</span>
                              </div>
                              <div className="ui-term__ln ui-term__log" data-term-out data-term-step>
                                <span className="ui-term__path">minfigma-geom</span>
                                <span className="ui-term__n">5 tests</span>
                                <span className="ui-term__t">passed</span>
                              </div>
                              <div className="ui-term__ln ui-term__log" data-term-out data-term-step>
                                <span className="ui-term__path">minfigma-core</span>
                                <span className="ui-term__n">8 tests</span>
                                <span className="ui-term__t">passed</span>
                              </div>
                              <div className="ui-term__ln ui-term__done" data-term-out data-term-done>
                                <b>19 passed</b>
                                <span className="ui-term__dim">in workspace</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>

                <article className="card card--row card--open span-6">
                  <h3>Own documents in portable JSON</h3>
                  <p>
                    Store versioned vector networks, variable modes, and atomic recovery backups on
                    local disk.
                  </p>
                  <div className="panel">
                    <div className="stage stage--fade-br">
                      <div
                        className="at-corner wide"
                        style={{ '--ax': '28px', '--ay': '32px', '--w': '620px' } as React.CSSProperties}
                      >
                        <div className="ui ui-files" data-ui="files" data-reading="Indexing {n} of {total}">
                          <div className="ui-files__status">
                            <span className="ui-dot" />
                            <span data-files-status>6 project modules indexed</span>
                          </div>
                          <ul className="ui-files__grid">
                            <li className="ui-file is-done">
                              <span className="ui-file__icon">
                                <img src="./design-kit/icons/rust.svg" alt="" width={24} height={24} loading="lazy" />
                              </span>
                              <span className="ui-file__name">Core engine</span>
                              <span className="ui-file__kind">Rust crate</span>
                              <span className="ui-file__bar">
                                <i />
                              </span>
                            </li>
                            <li className="ui-file is-done">
                              <span className="ui-file__icon">
                                <img src="./design-kit/icons/typescript.svg" alt="" width={24} height={24} loading="lazy" />
                              </span>
                              <span className="ui-file__name">UI3 inspector</span>
                              <span className="ui-file__kind">TypeScript</span>
                              <span className="ui-file__bar">
                                <i />
                              </span>
                            </li>
                            <li className="ui-file is-done">
                              <span className="ui-file__icon">
                                <img src="./design-kit/icons/electron.svg" alt="" width={24} height={24} loading="lazy" />
                              </span>
                              <span className="ui-file__name">Desktop host</span>
                              <span className="ui-file__kind">Electron</span>
                              <span className="ui-file__bar">
                                <i />
                              </span>
                            </li>
                            <li className="ui-file is-done">
                              <span className="ui-file__icon">
                                <img src="./design-kit/icons/react.svg" alt="" width={24} height={24} loading="lazy" />
                              </span>
                              <span className="ui-file__name">Canvas shell</span>
                              <span className="ui-file__kind">React 19</span>
                              <span className="ui-file__bar">
                                <i />
                              </span>
                            </li>
                            <li className="ui-file is-done">
                              <span className="ui-file__icon">
                                <img src="./design-kit/icons/json.svg" alt="" width={24} height={24} loading="lazy" />
                              </span>
                              <span className="ui-file__name">AppShell.minfigma</span>
                              <span className="ui-file__kind">UTF-8 JSON</span>
                              <span className="ui-file__bar">
                                <i />
                              </span>
                            </li>
                            <li className="ui-file is-done">
                              <span className="ui-file__icon">
                                <img src="./design-kit/icons/md.svg" alt="" width={24} height={24} loading="lazy" />
                              </span>
                              <span className="ui-file__name">ARCHITECTURE.md</span>
                              <span className="ui-file__kind">Markdown</span>
                              <span className="ui-file__bar">
                                <i />
                              </span>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Engineering Architecture (Mocha Core Inverse) */}
        <section
          className="section ground-inverse"
          id="architecture"
          aria-labelledby="arch-h"
        >
          <div className="wrap">
            <div className="section-head">
              <h2 id="arch-h">Seven Rust crates drive the N-API addon</h2>
              <p className="t-lead">
                Layout, boolean path math, display lists, and atomic document persistence execute
                inside a single native binary.
              </p>
            </div>

            <div className="grid">
              {CRATES.map((item) => (
                <article key={item.crate} className="crate-card span-4 m-nolift">
                  <div className="crate-card__head">
                    <span className="crate-card__name">{item.crate}</span>
                    <span className="t-label">{item.tag}</span>
                  </div>
                  <p>{item.role}</p>
                </article>
              ))}
            </div>

            <div className="tool-strip" aria-label="Built with verified open-source tools">
              {[
                ['Rust', './design-kit/icons/rust.svg'],
                ['Electron', './design-kit/icons/electron.svg'],
                ['React', './design-kit/icons/react.svg'],
                ['TypeScript', './design-kit/icons/typescript.svg'],
                ['Node.js', './design-kit/icons/nodejs.svg'],
                ['GitHub', './design-kit/icons/github.svg'],
              ].map(([label, icon]) => (
                <div key={label} className="tool-chip">
                  <img src={icon} alt="" width={20} height={20} loading="lazy" />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Module Status & Counter Rolls (Dealt Moment: counter-rolls) */}
        <section className="section ground-surface" id="roadmap" aria-labelledby="roadmap-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="roadmap-h">Module status across current releases</h2>
              <p className="t-lead muted">
                Capabilities backed by passing tests and runnable desktop builds are marked
                implemented.
              </p>
            </div>

            <ul className="rows">
              {ROADMAP_ITEMS.map((item) => {
                const chipClass =
                  item.status === 'IMPLEMENTED'
                    ? 'status-chip status-chip--done'
                    : item.status === 'IN PROGRESS'
                      ? 'status-chip status-chip--wip'
                      : 'status-chip status-chip--plan';
                return (
                  <li key={item.name}>
                    <div>
                      <span className="rows__name">{item.name}</span>
                      <p className="muted">{item.detail}</p>
                    </div>
                    <span className={chipClass}>{item.status}</span>
                  </li>
                );
              })}
            </ul>

            <div className="stats-strip grid" data-moment="counter-rolls">
              <div className="span-3">
                <p className="t-stat">7</p>
                <p className="t-small muted">Rust crates in the native workspace</p>
              </div>
              <div className="span-3">
                <p className="t-stat">19</p>
                <p className="t-small muted">Passing Rust workspace unit tests</p>
              </div>
              <div className="span-3">
                <p className="t-stat">0</p>
                <p className="t-small muted">Mandatory cloud endpoints or trackers</p>
              </div>
              <div className="span-3">
                <p className="t-stat">1</p>
                <p className="t-small muted">In-process native addon and CLI binary</p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Install (1H desktop, 1H phone) */}
        <section className="section" id="install" aria-labelledby="install-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="install-h">Build from source on Linux or macOS</h2>
              <p className="t-lead muted">
                Clone the repository, verify the Rust workspace tests, compile minfigma.node, and
                launch Electron locally.
              </p>
            </div>

            <div className="tabs" role="tablist" aria-label="Installation Methods">
              <button
                type="button"
                role="tab"
                aria-selected={installTab === 'source'}
                className="tab"
                onClick={() => setInstallTab('source')}
              >
                Build from Source
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={installTab === 'cli'}
                className="tab"
                onClick={() => setInstallTab('cli')}
              >
                min-figma CLI Commands
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={installTab === 'installer'}
                className="tab"
                onClick={() => setInstallTab('installer')}
              >
                Checksummed Installer Script
              </button>
            </div>

            <div className="code-panel">
              <div className="code-panel__head">
                <span>
                  {installTab === 'source'
                    ? 'bash — compile minfigma.node and launch Electron'
                    : installTab === 'cli'
                      ? 'bash — validate .minfigma files, export SVGs, and run MCP'
                      : 'bash — local checksum verification via scripts/install.sh'}
                </span>
                <button
                  type="button"
                  className="copy-pill"
                  onClick={() => void copyCommand(installTab, currentSnippet)}
                >
                  {copiedId === installTab ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedId === installTab ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre>
                <code>{currentSnippet}</code>
              </pre>
            </div>

            <div className="mirror-note" role="note">
              <strong>Release mirror notice:</strong> Signed public tarball mirrors for remote{' '}
              <code>curl</code> installation are not published yet. Build directly from Git source
              or verify local release tarballs via <code>scripts/install.sh</code>.
            </div>
          </div>
        </section>

        {/* 7. Contribute & Questions (1H desktop, 2H tablet/phone) */}
        <section className="section ground-surface" id="faq" aria-labelledby="contribute-h">
          <div className="wrap">
            <div className="grid">
              <div className="span-5 stack-4">
                <h2 id="contribute-h">Contribute to MIN-FIGMA</h2>
                <p className="muted">
                  MIN-FIGMA is Apache-2.0 clean-room software. Pull requests covering Rust layout,
                  vector math, UI accessibility, and test suites are open on GitHub.
                </p>
                <div className="btn-row">
                  <a
                    className="btn btn--primary"
                    href={REPO_URL}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <GitFork size={16} />
                    <span>Open GitHub repo</span>
                  </a>
                  <a
                    className="btn btn--secondary"
                    href={`${REPO_URL}/issues/new/choose`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink size={15} />
                    <span>Report an issue</span>
                  </a>
                </div>
                <div className="stack-2" style={{ marginTop: 12 }}>
                  <a
                    className="link"
                    href={`${REPO_URL}/blob/main/ARCHITECTURE.md`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <FileCode2 size={15} /> Read ARCHITECTURE.md
                  </a>
                  <a
                    className="link"
                    href={`${REPO_URL}/blob/main/CONTRIBUTING.md`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <BookOpen size={15} /> Read CONTRIBUTING.md
                  </a>
                </div>
              </div>

              <div className="span-6 start-7">
                <ul className="faq">
                  {FAQS.map((item) => (
                    <li key={item.q} className="faq__item">
                      <h3>{item.q}</h3>
                      <p>{item.a}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 7. Close + Footer (close-type + footer-dark) */}
      <footer className="footer closing footer--dark" id="contact" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--type">
            <div className="section-head">
              <h2 id="close-h">Compile and run MIN-FIGMA locally</h2>
              <p className="t-lead">Apache-2.0 source code, offline files, zero account walls.</p>
            </div>
            <a className="btn btn--primary btn--xl btn--wide" href="#install">
              Build locally
              <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                <path className="m-arrow__stem" d="M1 6h8" />
                <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
              </svg>
            </a>
          </div>

          <div className="closing__links">
            <div className="grid">
              <div className="span-4 stack-4">
                <a className="nav__logo" href="#top">
                  <span className="mark" data-mark="ring" aria-hidden="true" />
                  MIN-FIGMA
                </a>
                <p className="footer__lede">Clean-room desktop UI studio in Rust.</p>
              </div>
              <div className="span-2 footer__col">
                <h3>Features</h3>
                <ul>
                  <li>
                    <a href="#features">Taffy Layout</a>
                  </li>
                  <li>
                    <a href="#features">Dev Mode CSS</a>
                  </li>
                  <li>
                    <a href="#features">Headless CLI</a>
                  </li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>Captures</h3>
                <ul>
                  <li>
                    <a href="#captures">Components UI3</a>
                  </li>
                  <li>
                    <a href="#captures">Light Graphite</a>
                  </li>
                  <li>
                    <a href="#captures">Prototype Player</a>
                  </li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>Crates</h3>
                <ul>
                  <li>
                    <a href="#architecture">Rust Workspace</a>
                  </li>
                  <li>
                    <a href="#roadmap">Module Status</a>
                  </li>
                  <li>
                    <a href="#install">FAQ</a>
                  </li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>Source</h3>
                <ul>
                  <li>
                    <a href={REPO_URL} target="_blank" rel="noreferrer">
                      GitHub Repo
                    </a>
                  </li>
                  <li>
                    <a href={`${REPO_URL}/blob/main/LICENSE`} target="_blank" rel="noreferrer">
                      Apache-2.0
                    </a>
                  </li>
                  <li>
                    <a href={`${REPO_URL}/blob/main/SECURITY.md`} target="_blank" rel="noreferrer">
                      Security Policy
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            <div className="footer__legal">
              <span>&copy; 2026 MIN-FIGMA Contributors · Apache-2.0 · Zero telemetry</span>
              <div className="socials" />
              <span className="credits">
                Icons via Simple Icons, vscode-icons, and Lucide. Product names and logos are
                trademarks of their owners.
              </span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
};
