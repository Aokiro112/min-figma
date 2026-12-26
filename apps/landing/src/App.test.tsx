import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('MIN-FIGMA Landing Page', () => {
  it('renders hero, real screenshot switcher, module roadmap, and GitHub contribute section', () => {
    render(<App />);
    expect(screen.getByText(/Local design studio for desktop teams/i)).toBeTruthy();
    expect(
      screen.getByRole('img', { name: /Animated isometric MIN-FIGMA workspace architecture/i }),
    ).toBeTruthy();
    const pauseBtn = screen.getByRole('button', { name: /Pause animation/i });
    fireEvent.click(pauseBtn);
    expect(screen.getByRole('button', { name: /Play animation/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Contribute to MIN-FIGMA' })).toBeTruthy();
    expect(screen.getAllByText('IMPLEMENTED').length).toBeGreaterThan(0);
    expect(screen.getAllByText('IN PROGRESS').length).toBeGreaterThan(0);
    expect(screen.getAllByText('PLANNED').length).toBeGreaterThan(0);

    // Switch real screenshot tab in Captures app-frame
    fireEvent.click(screen.getByRole('tab', { name: 'Dev Mode & Tokens' }));
    expect(screen.getAllByText(/Offline CSS & W3C Design Token Inspector/i).length).toBeGreaterThan(0);

    // Switch installation method tab
    fireEvent.click(screen.getByRole('tab', { name: 'min-figma CLI Commands' }));
    expect(screen.getByText(/# Launch desktop studio/i)).toBeTruthy();
  });
});
