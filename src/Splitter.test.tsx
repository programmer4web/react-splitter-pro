import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

// Vitest does not enable global hooks by default, so clean up explicitly.
afterEach(() => cleanup());
import Splitter from './Splitter';

describe('Splitter', () => {
  it('renders its content in a horizontal layout by default', () => {
    render(<Splitter><div>Panel content</div></Splitter>);

    const root = screen.getByText('Panel content').parentElement;
    expect(root).toHaveAttribute('data-orientation', 'horizontal');
    expect(root).toHaveStyle({ display: 'flex', flexDirection: 'row' });
  });

  it('supports a vertical layout', () => {
    render(<Splitter orientation="vertical"><div>Panel content</div></Splitter>);

    expect(screen.getByText('Panel content').parentElement).toHaveAttribute('data-orientation', 'vertical');
  });
});
