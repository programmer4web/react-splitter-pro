import { cleanup, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import Splitter from './Splitter';

// Vitest does not enable global hooks by default, so clean up explicitly.
afterEach(() => cleanup());

const getPanels = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('[data-splitter-panel]'));

describe('Splitter layout', () => {
  it('renders panel sizes as percentages and allocates remaining space evenly', () => {
    const { container } = render(
      <Splitter>
        <Splitter.Panel id="sidebar" defaultSize="25%">Sidebar</Splitter.Panel>
        <Splitter.Panel id="editor">Editor</Splitter.Panel>
        <Splitter.Panel id="details" defaultSize="15%">Details</Splitter.Panel>
      </Splitter>,
    );

    const panels = getPanels(container);
    expect(panels).toHaveLength(3);
    expect(panels.map((panel) => panel.dataset.sizePercent)).toEqual(['25', '60', '15']);
    expect(panels.map((panel) => panel.style.flex)).toEqual([
      '0 0 25%',
      '0 0 60%',
      '0 0 15%',
    ]);
    expect(within(panels[0]).getByText('Sidebar')).toBeInTheDocument();
  });

  it('normalizes explicit sizes when they exceed 100 percent', () => {
    const { container } = render(
      <Splitter>
        <Splitter.Panel id="one" defaultSize="80%">One</Splitter.Panel>
        <Splitter.Panel id="two" defaultSize="40%">Two</Splitter.Panel>
      </Splitter>,
    );

    expect(getPanels(container).map((panel) => panel.dataset.sizePercent)).toEqual([
      String((80 / 120) * 100),
      String((40 / 120) * 100),
    ]);
  });

  it('supports vertical orientation and retains panel identifiers', () => {
    render(
      <Splitter orientation="vertical" data-testid="splitter">
        <Splitter.Panel id="top" defaultSize="35%">Top pane</Splitter.Panel>
        <Splitter.Panel id="bottom">Bottom pane</Splitter.Panel>
      </Splitter>,
    );

    expect(screen.getByTestId('splitter')).toHaveStyle({ flexDirection: 'column' });
    expect(screen.getByText('Top pane').closest('[data-splitter-panel]')).toHaveAttribute('id', 'top');
    expect(screen.getByText('Bottom pane').closest('[data-splitter-panel]')).toHaveAttribute('id', 'bottom');
  });

  it('renders the same static panel sizing on the server', () => {
    const html = renderToString(
      <Splitter>
        <Splitter.Panel id="a" defaultSize="30%">A</Splitter.Panel>
        <Splitter.Panel id="b">B</Splitter.Panel>
      </Splitter>,
    );

    expect(html).toContain('data-size-percent="30"');
    expect(html).toContain('data-size-percent="70"');
    expect(html).toContain('flex:0 0 30%');
  });
});
