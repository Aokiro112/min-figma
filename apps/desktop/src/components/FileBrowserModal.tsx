import React from 'react';
import { Clock, FilePlus2, FolderOpen, History, RotateCcw, Sparkles, Trash2, X } from 'lucide-react';
import { DocumentVersion, RecentFileEntry } from '../types/studio';
import { IconButton } from './ui/Controls';

interface FileBrowserModalProps {
  initialTab?: 'files' | 'history';
  currentFilePath: string | null;
  documentName: string;
  versions: DocumentVersion[];
  recentFiles: RecentFileEntry[];
  onNewBlank: () => void;
  onNewStarter: () => void;
  onOpenDialog: () => void;
  onOpenRecent: (filePath: string) => void;
  onCreateSnapshot: (label: string) => void;
  onRestoreSnapshot: (versionId: string) => void;
  onDeleteSnapshot: (versionId: string) => void;
  onClose: () => void;
}

export const FileBrowserModal: React.FC<FileBrowserModalProps> = ({
  initialTab = 'files',
  currentFilePath,
  documentName,
  versions,
  recentFiles,
  onNewBlank,
  onNewStarter,
  onOpenDialog,
  onOpenRecent,
  onCreateSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  onClose,
}) => {
  const [tab, setTab] = React.useState<'files' | 'history'>(initialTab);
  const [snapshotLabel, setSnapshotLabel] = React.useState('');

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="modal-overlay" role="dialog" aria-label="File Browser and Version History" onClick={onClose}>
      <div className="modal-stage" onClick={(e) => e.stopPropagation()}>
        <div
          className="modal-card"
          style={{
            width: 'min(820px, 92vw)',
            height: 'min(580px, 84vh)',
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          <div className="modal-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="ui3-pill-tabs">
                <button
                  type="button"
                  className={`ui3-pill-tab${tab === 'files' ? ' active' : ''}`}
                  onClick={() => setTab('files')}
                >
                  File Browser
                </button>
                <button
                  type="button"
                  className={`ui3-pill-tab${tab === 'history' ? ' active' : ''}`}
                  onClick={() => setTab('history')}
                >
                  Version History ({versions.length})
                </button>
              </div>
            </div>
            <IconButton primary onClick={onClose}>
              <X size={14} />
              <span>Close</span>
            </IconButton>
          </div>

          {tab === 'files' ? (
            <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                <button
                  type="button"
                  className="file-action-card"
                  onClick={() => {
                    onNewBlank();
                    onClose();
                  }}
                >
                  <FilePlus2 size={18} style={{ color: 'var(--accent)' }} />
                  <div style={{ fontWeight: 600 }}>New Blank Design</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Start with an empty canvas</div>
                </button>

                <button
                  type="button"
                  className="file-action-card"
                  onClick={() => {
                    onOpenDialog();
                    onClose();
                  }}
                >
                  <FolderOpen size={18} style={{ color: 'var(--info)' }} />
                  <div style={{ fontWeight: 600 }}>Open .minfigma...</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Load any local project file</div>
                </button>

                <button
                  type="button"
                  className="file-action-card"
                  onClick={() => {
                    onNewStarter();
                    onClose();
                  }}
                >
                  <Sparkles size={18} style={{ color: 'var(--warning)' }} />
                  <div style={{ fontWeight: 600 }}>Starter Showcase Template</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Optional multi-page example</div>
                </button>
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: 'var(--text-secondary)' }}>
                  Recent Local Files ({recentFiles.length})
                </div>
                {recentFiles.length === 0 ? (
                  <div
                    style={{
                      padding: 20,
                      borderRadius: 'var(--radius-md)',
                      border: '1px dashed var(--border)',
                      color: 'var(--text-muted)',
                      fontSize: 12,
                    }}
                  >
                    No saved `.minfigma` files yet. Save your current document (`Ctrl+S`) to register it here.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {recentFiles.map((f) => (
                      <div
                        key={f.path}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 12px',
                          background: f.path === currentFilePath ? 'var(--accent-soft)' : 'var(--surface-2)',
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--radius-sm)',
                          cursor: 'pointer',
                        }}
                        onClick={() => {
                          onOpenRecent(f.path);
                          onClose();
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{f.name}</div>
                          <div
                            className="statusbar-mono"
                            style={{
                              fontSize: 10,
                              color: 'var(--text-muted)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              maxWidth: 480,
                            }}
                          >
                            {f.path}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 11, color: 'var(--text-secondary)' }}>
                          <span>{f.pageCount}p · {f.nodeCount} obj</span>
                          <span className="statusbar-mono">{formatBytes(f.byteSize)}</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--text-muted)' }}>
                            <Clock size={11} />
                            {new Date(f.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="field-input"
                  placeholder={`Checkpoint label for "${documentName}"...`}
                  value={snapshotLabel}
                  onChange={(e) => setSnapshotLabel(e.target.value)}
                  style={{
                    flex: 1,
                    background: 'var(--app-bg)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-xs)',
                    padding: '6px 10px',
                    fontFamily: 'var(--font-ui)',
                  }}
                />
                <IconButton
                  primary
                  onClick={() => {
                    onCreateSnapshot(snapshotLabel.trim() || `Version ${versions.length + 1}`);
                    setSnapshotLabel('');
                  }}
                >
                  <History size={13} />
                  <span>Save Version</span>
                </IconButton>
              </div>

              {versions.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: 12, padding: 16 }}>
                  No version snapshots saved inside this document yet. Save a version checkpoint to restore previous states anytime.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {versions.map((v) => (
                    <div
                      key={v.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 12px',
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600 }}>{v.label}</div>
                        <div className="statusbar-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                          {new Date(v.created_at).toLocaleString()} · {formatBytes(v.snapshot_json.length)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <IconButton subtle onClick={() => onRestoreSnapshot(v.id)}>
                          <RotateCcw size={12} />
                          <span>Restore</span>
                        </IconButton>
                        <IconButton onClick={() => onDeleteSnapshot(v.id)}>
                          <Trash2 size={12} />
                        </IconButton>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
