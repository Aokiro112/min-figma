import React from 'react';
import {
  Blocks,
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

  const primaryItems: Array<{ id: NavRailTab; label: string; title: string; icon: React.ReactNode }> = [
    { id: 'layers', label: 'File', title: 'File, Pages & Layers (Alt+1)', icon: <FileText size={16} strokeWidth={1.75} /> },
    { id: 'assets', label: 'Assets', title: 'Assets & Components (Alt+2)', icon: <Component size={16} strokeWidth={1.75} /> },
    { id: 'plugins', label: 'Tools', title: 'Plugins & MCP (Alt+3)', icon: <Blocks size={16} strokeWidth={1.75} /> },
  ];

  const secondaryItems: Array<{ id: NavRailTab; label: string; title: string; icon: React.ReactNode }> = [
    { id: 'variables', label: 'Vars', title: 'Variables & Modes', icon: <Sliders size={16} strokeWidth={1.75} /> },
    { id: 'search', label: 'Find', title: 'Search Document (Ctrl+F)', icon: <Search size={16} strokeWidth={1.75} /> },
    { id: 'comments', label: 'Notes', title: 'Comments', icon: <MessageSquare size={16} strokeWidth={1.75} /> },
  ];

  const renderRailBtn = (item: { id: NavRailTab; label: string; title: string; icon: React.ReactNode }) => {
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
        <span className="rail-icon-box">
          {item.icon}
        </span>
        {showLabels && <span className="rail-label">{item.label}</span>}
        {item.id === 'comments' && commentCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: 4,
              right: 8,
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: 'var(--accent)',
            }}
          />
        )}
      </button>
    );
  };

  return (
    <nav className="nav-rail" aria-label="Workspace Navigation">
      <div className="nav-rail-group">
        <button
          type="button"
          className={`nav-menu-trigger${menuOpen ? ' open' : ''}`}
          title="Main Menu"
          aria-label="MIN-FIGMA Main Menu"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((v) => !v);
          }}
        >
          <BrandMark size={18} />
        </button>

        {menuOpen && (
          <div
            className="popover-menu"
            style={{ top: 44, left: 8 }}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onOpenFileBrowser('files');
              }}
            >
              <span>Back to files</span>
            </button>
            <div className="menu-sep" />
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onOpenQuickActions();
              }}
            >
              <span>Actions...</span>
              <span className="menu-shortcut">Ctrl+K</span>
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
              <span>New design file</span>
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
              <span>New starter showcase</span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onOpenFile();
              }}
            >
              <span>Open local .minfigma...</span>
              <span className="menu-shortcut">Ctrl+O</span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onOpenFileBrowser('history');
              }}
            >
              <span>Show version history</span>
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
              <span>Save local copy...</span>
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
              <span>Export tokens JSON...</span>
            </button>
            <div className="menu-sep" />
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onToggleRulers();
              }}
            >
              <span>Rulers</span>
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
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setMenuOpen(false);
                onToggleTheme();
              }}
            >
              <span>Preferences: {theme === 'dark' ? 'Use light mode' : 'Use dark mode'}</span>
            </button>
          </div>
        )}

        <div className="rail-divider" />
        {primaryItems.map(renderRailBtn)}
        <div className="rail-divider" />
        {secondaryItems.map(renderRailBtn)}
      </div>

      <div className="nav-rail-group">
        <span
          style={{
            width: 24,
            height: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          title={dirty ? 'Unsaved local changes' : 'All changes saved locally'}
        >
          <span className={`status-dot${dirty ? ' unsaved' : ''}`} />
        </span>
        <button
          type="button"
          className="rail-utility-btn"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          aria-label="Toggle Theme"
          onClick={onToggleTheme}
        >
          {theme === 'dark' ? <Sun size={15} strokeWidth={1.75} /> : <Moon size={15} strokeWidth={1.75} />}
        </button>
        <button
          type="button"
          className="rail-utility-btn"
          title="Help & Keyboard Shortcuts (?)"
          aria-label="Keyboard Shortcuts"
          onClick={onOpenShortcuts}
        >
          <HelpCircle size={15} strokeWidth={1.75} />
        </button>
      </div>
    </nav>
  );
};
