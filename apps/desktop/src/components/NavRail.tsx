import React from 'react';
import {
  Blocks,
  ChevronDown,
  Component,
  FileText,
  HelpCircle,
  MessageSquare,
  Moon,
  Search,
  Sliders,
  Sun,
} from 'lucide-react';
import { NavRailTab } from '../types/studio';
import { BrandMark } from './BrandMark';

interface NavRailProps {
  activeTab: NavRailTab;
  sidebarOpen: boolean;
  showLabels: boolean;
  theme: 'dark' | 'light';
  commentCount: number;
  dirty: boolean;
  onSelectTab: (tab: NavRailTab) => void;
  onToggleTheme: () => void;
  onOpenShortcuts: () => void;
  onOpenQuickActions: () => void;
  onNewBlank: () => void;
  onNewStarter: () => void;
  onOpenFile: () => void;
  onOpenFileBrowser: (tab?: 'files' | 'history') => void;
  onSave: (saveAs?: boolean) => void;
  onExportSvg: () => void;
  onExportPng: () => void;
  onExportTokens: () => void;
  onToggleRulers: () => void;
  onMinimizeUi: () => void;
}

export const NavRail: React.FC<NavRailProps> = ({
  activeTab,
  sidebarOpen,
  showLabels,
  theme,
  commentCount,
  dirty,
  onSelectTab,
  onToggleTheme,
  onOpenShortcuts,
  onOpenQuickActions,
  onNewBlank,
  onNewStarter,
  onOpenFile,
  onOpenFileBrowser,
  onSave,
  onExportSvg,
  onExportPng,
  onExportTokens,
  onToggleRulers,
  onMinimizeUi,
}) => {
  const [menuOpen, setMenuOpen] = React.useState(false);

  React.useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [menuOpen]);

  const items: Array<{ id: NavRailTab; label: string; title: string; icon: React.ReactNode }> = [
    { id: 'layers', label: 'File', title: 'File, Pages & Layers (Alt+1)', icon: <FileText size={16} /> },
    { id: 'search', label: 'Find', title: 'Search Document (Ctrl+F)', icon: <Search size={16} /> },
    { id: 'assets', label: 'Assets', title: 'Assets & Components (Alt+2)', icon: <Component size={16} /> },
    { id: 'plugins', label: 'Tools', title: 'Plugins & MCP (Alt+3)', icon: <Blocks size={16} /> },
    { id: 'variables', label: 'Vars', title: 'Variables & Modes', icon: <Sliders size={16} /> },
    { id: 'comments', label: 'Notes', title: 'Comments', icon: <MessageSquare size={16} /> },
  ];

  return (
    <nav className="nav-rail" aria-label="Workspace Navigation">
      <div className="nav-rail-group">
        <button
          type="button"
          className={`nav-menu-trigger${menuOpen ? ' open' : ''}`}
          title="MIN-FIGMA Main Menu"
          aria-label="MIN-FIGMA Main Menu"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((v) => !v);
          }}
        >
          <BrandMark size={18} />
          <ChevronDown size={11} />
        </button>

        {menuOpen && (
          <div
            className="popover-menu"
            style={{ top: 48, left: 10 }}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onOpenQuickActions();
              }}
            >
              <span>Quick Actions...</span>
              <span className="menu-shortcut">Ctrl+K</span>
            </button>
            <div className="menu-sep" />
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onOpenFileBrowser('files');
              }}
            >
              <span>File Browser &amp; Templates...</span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onOpenFileBrowser('history');
              }}
            >
              <span>Version History...</span>
            </button>
            <div className="menu-sep" />
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onNewBlank();
              }}
            >
              <span>New Blank File</span>
              <span className="menu-shortcut">Ctrl+N</span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onNewStarter();
              }}
            >
              <span>New Starter Showcase</span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onOpenFile();
              }}
            >
              <span>Open .minfigma...</span>
              <span className="menu-shortcut">Ctrl+O</span>
            </button>
            <div className="menu-sep" />
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onSave(false);
              }}
            >
              <span>Save</span>
              <span className="menu-shortcut">Ctrl+S</span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onSave(true);
              }}
            >
              <span>Save As...</span>
              <span className="menu-shortcut">Ctrl+Shift+S</span>
            </button>
            <div className="menu-sep" />
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onExportSvg();
              }}
            >
              <span>Export SVG...</span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onExportPng();
              }}
            >
              <span>Export PNG...</span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onExportTokens();
              }}
            >
              <span>Export Tokens JSON...</span>
            </button>
            <div className="menu-sep" />
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onToggleTheme();
              }}
            >
              <span>Switch to {theme === 'dark' ? 'Light' : 'Dark'} Theme</span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onToggleRulers();
              }}
            >
              <span>Toggle Rulers</span>
              <span className="menu-shortcut">Shift+R</span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onMinimizeUi();
              }}
            >
              <span>Minimize UI</span>
              <span className="menu-shortcut">Ctrl+\</span>
            </button>
          </div>
        )}

        <div className="rail-divider" />

        {items.map((item) => {
          const isActive = sidebarOpen && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`rail-btn${isActive ? ' active' : ''}`}
              title={item.title}
              aria-label={item.title}
              aria-pressed={isActive}
              onClick={() => onSelectTab(item.id)}
            >
              {item.icon}
              {showLabels && <span className="rail-label">{item.label}</span>}
              {item.id === 'comments' && commentCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: 5,
                    right: 7,
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: 'var(--accent)',
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="nav-rail-group">
        <span
          className="rail-btn"
          style={{ minHeight: 24, cursor: 'default' }}
          title={dirty ? 'Unsaved local changes' : 'All changes saved locally'}
        >
          <span className={`status-dot${dirty ? ' unsaved' : ''}`} />
        </span>
        <button
          type="button"
          className="rail-btn"
          style={{ minHeight: 32 }}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`}
          aria-label="Toggle Theme"
          onClick={onToggleTheme}
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
        <button
          type="button"
          className="rail-btn"
          style={{ minHeight: 32 }}
          title="Keyboard Shortcuts (?)"
          aria-label="Keyboard Shortcuts"
          onClick={onOpenShortcuts}
        >
          <HelpCircle size={15} />
        </button>
      </div>
    </nav>
  );
};
