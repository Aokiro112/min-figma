import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('MIN-FIGMA Landing Page', () => {
  it('renders hero, real screenshot switcher, honest roadmap, and GitHub contribute section', () => {
    render(<App />);
    expect(screen.getByText(/Design interfaces locally, without lock-in/i)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Contribute to MIN-FIGMA' })).toBeTruthy();
    expect(screen.getAllByText('IMPLEMENTED').length).toBeGreaterThan(0);
    expect(screen.getAllByText('IN PROGRESS').length).toBeGreaterThan(0);
    expect(screen.getAllByText('PLANNED').length).toBeGreaterThan(0);

    // Switch real screenshot tab in Hero showcase
    fireEvent.click(screen.getByRole('tab', { name: 'Dev Mode & Tokens' }));
    expect(screen.getByText('Offline CSS & W3C Design Token Inspector')).toBeTruthy();

    // Switch installation method tab
    fireEvent.click(screen.getByRole('tab', { name: 'min-figma CLI Commands' }));
    expect(screen.getByText(/# Launch desktop studio/i)).toBeTruthy();
  });
});
