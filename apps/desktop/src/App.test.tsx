import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { MinFigmaBridge, StudioState } from './types/studio';

function makeMockBridge(): MinFigmaBridge {
  const state: StudioState = {
    document: {
      schema_version: 1,
      id: 'doc_1',
      name: 'Mock Studio Project',
      active_page_id: 'page_1',
      pages: [
        {
          id: 'page_1',
          name: 'Page 1',
          background: { r: 0.09, g: 0.098, b: 0.137, a: 1 },
          root_ids: ['frame_1'],
          comments: [],
          nodes: {
            frame_1: {
              id: 'frame_1',
              name: 'Hero Frame',
              kind: 'FRAME',
              parent_id: null,
              children: [],
              x: 40,
              y: 40,
              width: 390,
              height: 640,
              rotation_deg: 0,
              visible: true,
              locked: false,
              opacity: 1,
              clip_content: true,
              fills: [{ type: 'SOLID', color: { r: 0.16, g: 0.165, b: 0.21, a: 1 }, visible: true }],
              strokes: [],
              effects: [],
              corner_radii: { top_left: 16, top_right: 16, bottom_right: 16, bottom_left: 16 },
              constraints: { horizontal: 'MIN', vertical: 'MIN' },
              auto_layout: {
                mode: 'VERTICAL',
                padding_top: 16,
                padding_right: 16,
                padding_bottom: 16,
                padding_left: 16,
                item_spacing: 12,
                counter_axis_spacing: 0,
                primary_align: 'MIN',
                counter_align: 'STRETCH',
                primary_sizing: 'FIXED',
                counter_sizing: 'FIXED',
                wrap: false,
                grid_columns: 2,
              },
              child_layout: { sizing_horizontal: 'FIXED', sizing_vertical: 'FIXED', positioning: 'AUTO' },
              text: null,
              text_style: null,
              vector_network: null,
              polygon_sides: 3,
              star_inner_ratio: 0.45,
              component_id: null,
              interactions: [],
              dev: { ready_for_dev: false, notes: '', links: [] },
            },
          },
        },
      ],
      collections: [],
      assets: {},
    },
    filePath: null,
    dirty: false,
    revision: 1,
  };

  return {
    getState: vi.fn(async () => state),
    newBlank: vi.fn(async () => state),
    newStarter: vi.fn(async () => state),
    hasRecovery: vi.fn(async () => false),
    restoreRecovery: vi.fn(async () => null),
    discardRecovery: vi.fn(async () => true),
    dispatch: vi.fn(async () => ({ revision: 2, created_ids: [], can_undo: true, can_redo: false })),
    pushCheckpoint: vi.fn(async () => true),
    undo: vi.fn(async () => null),
    redo: vi.fn(async () => null),
    renderScene: vi.fn(async () => ({
      page_id: 'page_1',
      background_css: '#171923',
      commands: [],
      stats: { total_nodes: 1, drawn_nodes: 1, culled_nodes: 0 },
    })),
    hitTest: vi.fn(async () => 'frame_1'),
    hitTestBox: vi.fn(async () => ['frame_1']),
    computeSnap: vi.fn(async () => ({ dx: 0, dy: 0, guides: [] })),
    inspectNode: vi.fn(async () => ({
      node_id: 'frame_1',
      name: 'Hero Frame',
      kind: 'FRAME' as const,
      width: 390,
      height: 640,
      x: 40,
      y: 40,
      css: 'width: 390px;\nheight: 640px;',
      tokens: [],
      ready_for_dev: false,
    })),
    exportSvg: vi.fn(async () => '<svg />'),
    exportTokens: vi.fn(async () => '{}'),
    openDialog: vi.fn(async () => null),
    openImageDialog: vi.fn(async () => null),
    save: vi.fn(async () => null),
    exportSvgDialog: vi.fn(async () => null),
    exportPngDialog: vi.fn(async () => null),
    exportTokensDialog: vi.fn(async () => null),
    validatePluginManifest: vi.fn(async () => ({ name: 'Demo', permissions: ['read_document'] })),
    getMetrics: vi.fn(async () => ({ rssMb: 92.4, heapUsedMb: 28.1 })),
    onMenuAction: vi.fn(() => () => {}),
  };
}

describe('MIN-FIGMA Desktop Studio (UI3 Architecture)', () => {
  it('renders 5-region UI3 anatomy, syncs selection, switches rail/inspector/Dev modes, and opens players', async () => {
    window.minFigma = makeMockBridge();
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };

    render(<App />);

    await waitFor(() => expect(screen.getByDisplayValue('Mock Studio Project')).toBeTruthy());
    expect(screen.getByText('Hero Frame')).toBeTruthy();

    // Floating UI3 toolbar groups exist
    expect(screen.getByRole('button', { name: 'Select (V)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Frame (F)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Rectangle (R)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pen (P)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Text (T)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add Comment (C)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Actions (Ctrl+K)' })).toBeTruthy();

    // Navigation rail switching
    fireEvent.click(screen.getByRole('button', { name: 'Plugins & MCP (Alt+3)' }));
    expect(screen.getByText('Sandboxed Plugin Host')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Variables & Modes' }));
    fireEvent.click(screen.getByRole('button', { name: /Open Table/i }));
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Variables Manager' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.click(screen.getByRole('button', { name: 'File, Pages & Layers (Alt+1)' }));

    // Select node in layer tree -> Inspector updates -> Open Color Picker -> Toggle Dev Mode in toolbar
    fireEvent.click(screen.getByText('Hero Frame'));
    fireEvent.click(screen.getByRole('button', { name: /HEX color picker/i }));
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Color Picker' })).toBeTruthy());
    fireEvent.click(screen.getByRole('tab', { name: 'Dev Mode' }));
    await waitFor(() => expect(screen.getByText(/width: 390px;/)).toBeTruthy());

    // Exit Dev Mode via toolbar tab -> Switch to Prototype tab -> Play Prototype
    fireEvent.click(screen.getByRole('tab', { name: 'Dev Mode' }));
    const inspectorTablist = screen.getByRole('tablist', { name: 'Inspector Mode' });
    fireEvent.click(within(inspectorTablist).getByRole('tab', { name: 'Prototype' }));
    fireEvent.click(screen.getByRole('button', { name: /Play Prototype/i }));
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Prototype Player' })).toBeTruthy());
  });

  it('supports blank empty state and opens File Browser & Version History', async () => {
    const mock = makeMockBridge();
    const blankState: StudioState = {
      document: {
        schema_version: 1,
        id: 'doc_blank',
        name: 'Untitled',
        active_page_id: 'page_blank',
        pages: [
          {
            id: 'page_blank',
            name: 'Page 1',
            background: { r: 0.09, g: 0.098, b: 0.137, a: 1 },
            root_ids: [],
            comments: [],
            nodes: {},
          },
        ],
        collections: [],
        styles: [],
        assets: {},
        versions: [],
      },
      filePath: null,
      dirty: false,
      revision: 1,
      stats: { total_nodes: 0, active_page_nodes: 0, page_count: 1, estimated_bytes: 280 },
    };
    mock.getState = vi.fn(async () => blankState);
    window.minFigma = mock;

    render(<App />);
    await waitFor(() => expect(screen.getByDisplayValue('Untitled')).toBeTruthy());
    expect(screen.getByText(/Clean Canvas — Page 1/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'MIN-FIGMA Main Menu' }));
    fireEvent.click(screen.getByText(/Back to files/i));
    await waitFor(() =>
      expect(screen.getByRole('dialog', { name: 'File Browser and Version History' })).toBeTruthy(),
    );
  });
});
