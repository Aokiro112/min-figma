import React from 'react';
import {
  Box,
  Code2,
  Cpu,
  Download,
  ExternalLink,
  GitBranch,
  Layers,
  PenTool,
  Play,
  ShieldCheck,
  Terminal,
  Workflow,
} from 'lucide-react';

const REPO_URL = 'https://github.com/Aokiro112/min-figma';

export const App: React.FC = () => {
  const [activePreviewMode, setActivePreviewMode] = React.useState<'design' | 'dev' | 'tokens'>('design');

  return (
    <div>
      <nav className="nav">
        <div className="container nav-inner">
          <a href="#top" className="brand">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="12" height="12" rx="3" fill="#362023" stroke="#D99B52" strokeWidth="1.6" />
              <rect x="10" y="10" width="12" height="12" rx="3" fill="#201B16" stroke="#F3EDE6" strokeWidth="1.6" />
              <circle cx="10" cy="10" r="2.2" fill="#D99B52" />
            </svg>
            <span>MIN-FIGMA</span>
          </a>
          <div className="nav-links">
            <a href="#overview">Capabilities</a>
            <a href="#architecture">Architecture</a>
            <a href="#install">Install</a>
            <a href="#contribute">Contribute</a>
            <a href="#faq">Docs &amp; FAQ</a>
          </div>
          <a className="btn btn-secondary" href={REPO_URL} target="_blank" rel="noreferrer">
            <GitBranch size={14} />
            <span>GitHub</span>
          </a>
        </div>
      </nav>

      <header id="top" className="hero">
        <div className="container">
          <div className="badge">APACHE-2.0 OPEN SOURCE · CLEAN-ROOM RUST + ELECTRON</div>
          <h1>Design interfaces locally, without lock-in.</h1>
          <p className="lead">
            MIN-FIGMA is an independent, open-source desktop design, prototyping, and developer-handoff studio built
            around a Rust geometry and layout core inside a resource-conscious Electron shell.
          </p>
          <div className="cta-row">
            <a className="btn btn-primary" href="#install">
              <Download size={15} />
              <span>Install Desktop CLI</span>
            </a>
            <a className="btn btn-secondary" href={REPO_URL} target="_blank" rel="noreferrer">
              <ExternalLink size={15} />
              <span>View on GitHub</span>
            </a>
          </div>

          <div className="studio-preview" aria-label="Interactive MIN-FIGMA Studio Preview">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                borderBottom: '1px solid var(--border-subtle)',
                background: '#161310',
              }}
            >
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)' }}>
                min-figma — studio_starter.minfigma
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                {(['design', 'dev', 'tokens'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActivePreviewMode(tab)}
                    style={{
                      background: activePreviewMode === tab ? '#362023' : 'transparent',
                      color: activePreviewMode === tab ? '#D99B52' : '#B8AEA3',
                      border: '1px solid #3E332A',
                      borderRadius: 6,
                      padding: '4px 10px',
                      fontSize: 11,
                      cursor: 'pointer',
                    }}
                  >
                    {tab === 'design' ? 'Canvas' : tab === 'dev' ? 'Dev Mode CSS' : 'Tokens JSON'}
                  </button>
                ))}
              </div>
            </div>

            {activePreviewMode === 'design' && (
              <svg viewBox="0 0 960 360" style={{ display: 'block', width: '100%', background: '#110F0D' }}>
                <rect x="0" y="0" width="180" height="360" fill="#161310" />
                <rect x="740" y="0" width="220" height="360" fill="#161310" />
                <line x1="180" y1="0" x2="180" y2="360" stroke="#2A231D" />
                <line x1="740" y1="0" x2="740" y2="360" stroke="#2A231D" />

                <text x="16" y="28" fill="#B5AAA0" fontSize="11" fontFamily="Inter, sans-serif">
                  LAYERS
                </text>
                <rect x="10" y="42" width="160" height="24" rx="4" fill="rgba(74,144,226,0.16)" />
                <text x="20" y="58" fill="#F3EDE6" fontSize="11" fontFamily="Inter, sans-serif">
                  Home Screen
                </text>
                <text x="30" y="84" fill="#B5AAA0" fontSize="11" fontFamily="Inter, sans-serif">
                  Edition Badge
                </text>
                <text x="30" y="106" fill="#B5AAA0" fontSize="11" fontFamily="Inter, sans-serif">
                  Vector Emblem
                </text>
                <text x="30" y="128" fill="#A77BCA" fontSize="11" fontFamily="Inter, sans-serif">
                  Primary CTA (Comp)
                </text>

                <rect x="245" y="42" width="210" height="284" rx="18" fill="#181410" stroke="#4A90E2" strokeWidth="1.5" />
                <text x="245" y="34" fill="#8C8278" fontSize="10" fontFamily="Inter, sans-serif">
                  Home Screen
                </text>
                <rect x="263" y="64" width="110" height="24" rx="12" fill="#362023" />
                <text x="276" y="80" fill="#D99B52" fontSize="9" fontFamily="JetBrains Mono, monospace">
                  OPEN SOURCE
                </text>
                <text x="263" y="118" fill="#F3EDE6" fontSize="20" fontFamily="Instrument Serif, Georgia, serif">
                  Craft Locally.
                </text>
                <path
                  d="M275 215 Q 350 130 425 215 Q 350 185 275 215 Z"
                  fill="#392A16"
                  stroke="#D99B52"
                  strokeWidth="2"
                />
                <rect x="263" y="256" width="174" height="38" rx="10" fill="#D99B52" />
                <text x="306" y="279" fill="#080705" fontSize="11" fontWeight="600" fontFamily="Inter, sans-serif">
                  Open Specs -&gt;
                </text>

                <rect x="520" y="80" width="170" height="190" rx="14" fill="#181410" stroke="#3E332A" />
                <path d="M455 275 C 485 275, 490 170, 520 170" fill="none" stroke="#D99B52" strokeWidth="1.6" strokeDasharray="4 3" />
                <text x="536" y="112" fill="#F3EDE6" fontSize="14" fontFamily="Instrument Serif, Georgia, serif">
                  Specs Screen
                </text>
                <rect x="536" y="132" width="136" height="24" rx="6" fill="#362023" />

                <text x="758" y="28" fill="#B5AAA0" fontSize="11" fontFamily="Inter, sans-serif">
                  AUTO LAYOUT
                </text>
                <rect x="758" y="44" width="184" height="28" rx="6" fill="#201B16" stroke="#2A231D" />
                <text x="768" y="62" fill="#F3EDE6" fontSize="11" fontFamily="JetBrains Mono, monospace">
                  VERTICAL · GAP 20px
                </text>
                <text x="758" y="102" fill="#B5AAA0" fontSize="11" fontFamily="Inter, sans-serif">
                  VARIABLE MODE
                </text>
                <rect x="758" y="118" width="184" height="28" rx="6" fill="#362023" stroke="#41352B" />
                <text x="768" y="136" fill="#D99B52" fontSize="11" fontFamily="JetBrains Mono, monospace">
                  Dark Obsidian
                </text>
              </svg>
            )}

            {activePreviewMode === 'dev' && (
              <pre className="code-panel" style={{ margin: 0, border: 'none', borderRadius: 0 }}>
{`/* Home Screen (Frame) */
width: 390px;
height: 680px;
border-radius: 28px 28px 28px 28px;
background: #161310;
border: 1.5px solid #3E332A;
display: flex;
flex-direction: column;
gap: 20px;
padding: 32px 24px 28px 24px;`}
              </pre>
            )}

            {activePreviewMode === 'tokens' && (
              <pre className="code-panel" style={{ margin: 0, border: 'none', borderRadius: 0 }}>
{`{
  "Theme Tokens": {
    "surface/panel": { "$type": "color", "$value": "#161310" },
    "brand/accent":  { "$type": "color", "$value": "#D99B52" },
    "text/primary":  { "$type": "color", "$value": "#F3EDE6" }
  }
}`}
              </pre>
            )}
          </div>
        </div>
      </header>

      <section id="overview" className="section">
        <div className="container">
          <div className="section-kicker">Product Overview</div>
          <h2>A cohesive creative suite in one local-first app</h2>
          <p className="section-lead">
            Built progressively from publicly documented design workflows—keeping your native `.minfigma` files portable,
            inspectable, and independent of mandatory cloud accounts.
          </p>
          <div className="grid-4">
            {[
              { icon: <Layers size={16} />, title: 'Design Editor', desc: 'Infinite canvas, frames, pages, constraints, shapes, boolean ops, alignment, and undo/redo.' },
              { icon: <PenTool size={16} />, title: 'Vector Networks', desc: 'Branching vertices, cubic Bezier segments, regions, and interactive Pen path creation.' },
              { icon: <Box size={16} />, title: 'Auto Layout & Systems', desc: 'Taffy Flexbox/Grid layout engine, reusable Components, Instances, and Variable Modes.' },
              { icon: <Play size={16} />, title: 'Interactive Prototyping', desc: 'Frame navigation, overlays, back-stack history, and interactive Prototype Player.' },
              { icon: <Workflow size={16} />, title: 'Whiteboard & Slides', desc: 'Sticky notes, node connectors, slide frames, presenter notes, and presentation mode.' },
              { icon: <Code2 size={16} />, title: 'Dev Mode & MCP', desc: 'Live CSS inspection, W3C tokens export, SVG export, and stdio MCP server for coding agents.' },
              { icon: <ShieldCheck size={16} />, title: 'Extensions Sandbox', desc: 'Validated plugin manifests and capability permissions without unrestricted host access.' },
              { icon: <Cpu size={16} />, title: 'Optional AI Hooks', desc: 'Disabled by default. Configure your own local Ollama or external API only when desired.' },
            ].map((item) => (
              <div key={item.title} className="card">
                <div style={{ color: 'var(--accent-amber)', marginBottom: 10 }}>{item.icon}</div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-kicker">How It Works</div>
          <h2>From terminal launch to developer handoff</h2>
          <div className="steps-list">
            {[
              ['01', 'Install MIN-FIGMA', 'Run the checksum-verified Linux installer or build from source with Cargo and npm.'],
              ['02', 'Launch Desktop Studio', 'Type `min-figma` in any terminal to open the native Electron + Rust workspace.'],
              ['03', 'Create or Open', 'Start from the tokenized starter kit or open any versioned `.minfigma` project file.'],
              ['04', 'Design & Prototype', 'Compose Auto Layout frames, vector networks, components, and clickable flows.'],
              ['05', 'Inspect & Export', 'Switch to Dev Mode for CSS & tokens, export SVG, or connect AI agents via MCP.'],
            ].map(([num, title, desc]) => (
              <div key={num} className="card">
                <div className="step-num">{num}</div>
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-kicker">Feature Showcase &amp; Honest Status</div>
          <h2>What works today vs. what is on the roadmap</h2>
          <p className="section-lead">
            Every feature listed as implemented runs directly against our Rust crates today. Upcoming modules are marked
            transparently.
          </p>
          <div className="grid-2">
            <div className="card">
              <span className="status-pill status-implemented">IMPLEMENTED</span>
              <h3>Core Studio, Auto Layout, Prototyping &amp; Dev Mode</h3>
              <p>
                Versioned `.minfigma` documents, Rust `kurbo` + `i_overlay` geometry &amp; booleans, `taffy` Auto Layout,
                smart snap guides, Components/Instances, Dark/Light Variable Modes, Prototype Player, Sticky Notes &amp;
                Connectors, Slides Presenter, Dev Mode CSS/Tokens, SVG export, and `min-figma mcp`.
              </p>
            </div>
            <div className="card">
              <span className="status-pill status-planned">PLANNED</span>
              <h3>Draw Brushes, Motion Timeline, Specs &amp; Optional AI</h3>
              <p>
                Expressive pressure/width vector brushes, timeline keyframe animation (`Motion`), rich Markdown Specs,
                CSV batch asset generation (`Buzz`), live CRDT multiplayer sync, and optional configurable AI generation.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="architecture" className="section">
        <div className="container">
          <div className="section-kicker">Performance &amp; Architecture</div>
          <h2>Rust core in-process, zero background microservices</h2>
          <div className="grid-2">
            <div className="card">
              <h3>Rust Core via Native N-API</h3>
              <p>
                Document state, geometry hit-testing, boolean polygon ops, `taffy` layout, display-list culling, undo/redo,
                and file persistence execute in compiled Rust (`minfigma.node`), loaded directly inside Electron main.
              </p>
            </div>
            <div className="card">
              <h3>On-Demand HiDPI Canvas 2D</h3>
              <p>
                Designed for low idle resource consumption on everyday developer laptops: the canvas repaints only on
                state or viewport changes rather than spinning an idle 60fps loop.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="install" className="section">
        <div className="container">
          <div className="section-kicker">Installation &amp; CLI</div>
          <h2>One command to launch from any terminal</h2>
          <p className="section-lead">
            The Linux installer verifies SHA-256 checksums before unpacking into user-owned `~/.local/share/min-figma` and
            links `min-figma` into `~/.local/bin` without requiring `sudo`.
          </p>
          <pre className="code-panel">
{`# Install from verified GitHub Release (once release artifacts are published)
curl -fsSL https://raw.githubusercontent.com/Aokiro112/min-figma/main/scripts/install.sh | bash

# Launch desktop studio
min-figma
min-figma --open ./project.minfigma

# Headless CLI tools
min-figma validate ./project.minfigma
min-figma export ./project.minfigma --format svg --out ./export.svg
min-figma mcp ./project.minfigma`}
          </pre>
        </div>
      </section>

      <section id="contribute" className="section">
        <div className="container">
          <div className="section-kicker">Open Source</div>
          <h2>Contribute to MIN-FIGMA</h2>
          <p className="section-lead">
            Help build an independent, clean-room creative engineering platform. Report bugs, propose features, improve
            Rust geometry/layout subsystems, or submit pull requests following our clean-room guidelines.
          </p>
          <div className="cta-row">
            <a className="btn btn-primary" href={REPO_URL} target="_blank" rel="noreferrer">
              <Terminal size={15} />
              <span>Contribute on GitHub</span>
            </a>
            <a className="btn btn-secondary" href={`${REPO_URL}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noreferrer">
              <span>Read CONTRIBUTING.md</span>
            </a>
          </div>
        </div>
      </section>

      <section id="faq" className="section">
        <div className="container">
          <div className="section-kicker">Documentation &amp; FAQ</div>
          <h2>Common questions</h2>
          <div className="faq-list">
            {[
              ['Does MIN-FIGMA work offline?', 'Yes. Core editing, saving, Auto Layout, prototyping, and Dev Mode exports run 100% locally with no account or telemetry.'],
              ['What is the native file format?', '`.minfigma` is a deterministic, versioned JSON document format with automatic schema migration and atomic saves.'],
              ['Which platforms are supported?', 'Linux is the primary verified target today (x86_64/arm64). Windows and macOS packaging build on the same Rust + Electron core.'],
              ['Is MIN-FIGMA compatible with .fig files?', 'MIN-FIGMA uses an independent clean-room format and does not depend on undocumented proprietary `.fig` internals.'],
            ].map(([q, a]) => (
              <div key={q} className="card">
                <h3>{q}</h3>
                <p>{a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container footer-inner">
          <div>
            <strong style={{ color: 'var(--text-primary)' }}>MIN-FIGMA</strong> — Independent Open-Source Design Studio
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
            <a href={REPO_URL} target="_blank" rel="noreferrer">GitHub</a>
            <a href={`${REPO_URL}/releases`} target="_blank" rel="noreferrer">Releases</a>
            <a href={`${REPO_URL}/blob/main/ARCHITECTURE.md`} target="_blank" rel="noreferrer">Architecture</a>
            <a href={`${REPO_URL}/blob/main/ROADMAP.md`} target="_blank" rel="noreferrer">Roadmap</a>
            <a href={`${REPO_URL}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noreferrer">Contributing</a>
            <a href={`${REPO_URL}/blob/main/SECURITY.md`} target="_blank" rel="noreferrer">Privacy &amp; Security</a>
            <a href={`${REPO_URL}/blob/main/LICENSE`} target="_blank" rel="noreferrer">Apache-2.0 License</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
