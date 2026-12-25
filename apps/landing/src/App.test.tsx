import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('MIN-FIGMA Landing Page', () => {
  it('renders hero, contributing CTA, and honest status cards', () => {
    render(<App />);
    expect(screen.getByText(/Design interfaces locally, without lock-in/i)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Contribute to MIN-FIGMA' })).toBeTruthy();
    expect(screen.getByText('IMPLEMENTED')).toBeTruthy();
    expect(screen.getByText('PLANNED')).toBeTruthy();
  });
});
