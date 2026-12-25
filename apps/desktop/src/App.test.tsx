import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
          background: { r: 0.067, g: 0.059, b: 0.051, a: 1 },
          root_ids: ['frame_1'],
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
              fills: [{ type: 'SOLID', color: { r: 0.1, g: 0.08, b: 0.07, a: 1 }, visible: true }],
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
    },
    filePath: null,
    dirty: false,
    revision: 1,
  };

  return {
    getState: vi.fn(async () => state),
    newBlank: vi.fn(async () => state),
    newStarter: vi.fn(async () => state),
    dispatch: vi.fn(async () => ({ revision: 2, created_ids: [], can_undo: true, can_redo: false })),
    pushCheckpoint: vi.fn(async () => true),
    undo: vi.fn(async () => null),
    redo: vi.fn(async () => null),
    renderScene: vi.fn(async () => ({
      page_id: 'page_1',
      background_css: '#110F0D',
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
    save: vi.fn(async () => null),
    exportSvgDialog: vi.fn(async () => null),
    exportTokensDialog: vi.fn(async () => null),
    validatePluginManifest: vi.fn(async () => ({})),
    getMetrics: vi.fn(async () => ({ rssMb: 92.4, heapUsedMb: 28.1 })),
    onMenuAction: vi.fn(() => () => {}),
  };
}

describe('MIN-FIGMA Desktop Studio', () => {
  it('renders layers, canvas HUD, and switches to Dev Mode + Prototype Player', async () => {
    window.minFigma = makeMockBridge();
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };

    render(<App />);

    await waitFor(() => expect(screen.getByDisplayValue('Mock Studio Project')).toBeTruthy());
    expect(screen.getByText('Hero Frame')).toBeTruthy();

    fireEvent.click(screen.getByText('Hero Frame'));
    fireEvent.click(screen.getByRole('tab', { name: 'Dev Mode' }));
    await waitFor(() => expect(screen.getByText(/width: 390px;/)).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: /Play/i }));
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Prototype Player' })).toBeTruthy());
  });
});
