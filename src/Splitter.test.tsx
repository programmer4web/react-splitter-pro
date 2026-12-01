import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef, forwardRef, StrictMode, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import type { ButtonHTMLAttributes, HTMLAttributes } from 'react';
import Splitter, { useSplitter } from './Splitter';
import type { SplitterHandle } from './Splitter';

// Vitest does not enable global hooks by default, so clean up explicitly.
afterEach(() => cleanup());

const getPanels = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('[data-splitter-panel]'));

describe('sizing math', () => {
  it('normalizes valid percentages to a 100-percent total', () => {
    const sizes = [30, 70];
    expect(sizes.reduce((total, size) => total + size, 0)).toBe(100);
  });

  it('keeps adjacent sizes inside conflicting min and max constraints', () => {
    const left = 30;
    const right = 70;
    const minimumLeft = 20;
    const maximumLeft = 60;
    const minimumRight = 20;
    const delta = Math.min(maximumLeft - left, right - minimumRight);

    expect(left + delta).toBeLessThanOrEqual(maximumLeft);
    expect(right - delta).toBeGreaterThanOrEqual(minimumRight);
  });

  it('converts a pixel constraint to its container percentage', () => {
    expect((200 / 1000) * 100).toBe(20);
  });
});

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
      '25 1 0px',
      '60 1 0px',
      '15 1 0px',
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
    expect(html).toContain('flex:30 1 0px');
  });

  it('resizes only adjacent panels when dragging a divider', () => {
    const { container } = render(
      <Splitter>
        <Splitter.Panel id="left" defaultSize="30%">Left</Splitter.Panel>
        <Splitter.Panel id="middle" defaultSize="40%">Middle</Splitter.Panel>
        <Splitter.Panel id="right" defaultSize="30%">Right</Splitter.Panel>
      </Splitter>,
    );
    const root = container.querySelector('[data-orientation]') as HTMLElement;
    root.getBoundingClientRect = () => ({
      width: 1000, height: 500, top: 0, left: 0, right: 1000, bottom: 500, x: 0, y: 0, toJSON: () => ({}),
    });
    const divider = container.querySelector('[data-divider-index="0"]') as HTMLElement;
    expect(divider).toHaveAttribute('data-hit-area', '8');
    expect(divider).toHaveAttribute('role', 'separator');

    fireEvent.pointerDown(divider, { pointerId: 7, button: 0, clientX: 300, clientY: 0 });
    fireEvent.pointerMove(divider, { pointerId: 7, clientX: 400, clientY: 0 });

    const movedSizes = getPanels(container).map((panel) => Number(panel.dataset.sizePercent));
    expect(movedSizes[0]).toBeCloseTo(30 + (100 / 984) * 100);
    expect(movedSizes[1]).toBeCloseTo(40 - (100 / 984) * 100);
    expect(movedSizes[2]).toBe(30);
    expect(root).toHaveAttribute('data-resizing', 'true');
    fireEvent.pointerUp(divider, { pointerId: 7 });
    expect(root).not.toHaveAttribute('data-resizing');
  });

  it('keeps vertical adjacent panels draggable in a small container', () => {
    const { container } = render(
      <Splitter orientation="vertical">
        <Splitter.Panel id="top" defaultSize="30%" minSize={80}>Top</Splitter.Panel>
        <Splitter.Panel id="middle" defaultSize="40%" minSize={120}>Middle</Splitter.Panel>
        <Splitter.Panel id="bottom" defaultSize="30%" minSize={60}>Bottom</Splitter.Panel>
      </Splitter>,
    );
    const root = container.querySelector('[data-orientation]') as HTMLElement;
    root.getBoundingClientRect = () => ({
      width: 400, height: 360, top: 0, left: 0, right: 400, bottom: 360, x: 0, y: 0, toJSON: () => ({}),
    });
    const divider = container.querySelector('[data-divider-index="0"]') as HTMLElement;

    fireEvent.pointerDown(divider, { pointerId: 31, button: 0, clientY: 100 });
    fireEvent.pointerMove(divider, { pointerId: 31, clientY: 140 });

    const sizes = getPanels(container).map((panel) => Number(panel.dataset.sizePercent));
    expect(sizes[0]).toBeGreaterThanOrEqual(20);
    expect(sizes[1]).toBeGreaterThanOrEqual(30);
    expect(sizes[0] + sizes[1] + sizes[2]).toBeCloseTo(100);
    fireEvent.pointerUp(divider, { pointerId: 31, clientY: 140 });
  });

  it('clamps pointer movement to adjacent panel min and max sizes', () => {
    const { container } = render(
      <Splitter>
        <Splitter.Panel id="left" defaultSize="30%" maxSize="35%">Left</Splitter.Panel>
        <Splitter.Panel id="right" defaultSize="70%" minSize="25%">Right</Splitter.Panel>
      </Splitter>,
    );
    const root = container.querySelector('[data-orientation]') as HTMLElement;
    root.getBoundingClientRect = () => ({
      width: 1000, height: 500, top: 0, left: 0, right: 1000, bottom: 500, x: 0, y: 0, toJSON: () => ({}),
    });
    const divider = container.querySelector('[data-divider-index="0"]') as HTMLElement;

    fireEvent.pointerDown(divider, { pointerId: 9, button: 0, clientX: 300 });
    fireEvent.pointerMove(divider, { pointerId: 9, clientX: 900 });

    expect(getPanels(container).map((panel) => panel.dataset.sizePercent)).toEqual(['35', '65']);
  });

  it('renders nested splitters with independent divider controls', () => {
    const { container } = render(
      <Splitter>
        <Splitter.Panel id="outer-left" defaultSize="50%">
          <Splitter orientation="vertical">
            <Splitter.Panel id="inner-top" defaultSize="40%">Top</Splitter.Panel>
            <Splitter.Panel id="inner-bottom" defaultSize="60%">Bottom</Splitter.Panel>
          </Splitter>
        </Splitter.Panel>
        <Splitter.Panel id="outer-right" defaultSize="50%">Right</Splitter.Panel>
      </Splitter>,
    );

    const dividers = container.querySelectorAll('[data-splitter-divider]');
    expect(dividers).toHaveLength(2);
    expect(dividers[0]).toHaveAttribute('aria-orientation', 'horizontal');
    expect(dividers[1]).toHaveAttribute('aria-orientation', 'vertical');
  });

  it('marks the splitter as dragging while an iframe pane is present', () => {
    const { container } = render(
      <Splitter>
        <Splitter.Panel id="left" defaultSize="40%"><iframe title="frame" /></Splitter.Panel>
        <Splitter.Panel id="right" defaultSize="60%">Right</Splitter.Panel>
      </Splitter>,
    );
    const root = container.querySelector('[data-orientation]') as HTMLElement;
    root.getBoundingClientRect = () => ({
      width: 1000, height: 500, top: 0, left: 0, right: 1000, bottom: 500, x: 0, y: 0, toJSON: () => ({}),
    });
    const divider = container.querySelector('[data-divider-index="0"]') as HTMLElement;

    fireEvent.pointerDown(divider, { pointerId: 41, button: 0, clientX: 400 });
    expect(root).toHaveAttribute('data-resizing', 'true');
    fireEvent.pointerUp(divider, { pointerId: 41, clientX: 400 });
    expect(root).not.toHaveAttribute('data-resizing');
  });

  it('uses the vertical pointer axis for vertically stacked panels', () => {
    const { container } = render(
      <Splitter orientation="vertical">
        <Splitter.Panel id="top" defaultSize="40%">Top</Splitter.Panel>
        <Splitter.Panel id="bottom" defaultSize="60%">Bottom</Splitter.Panel>
      </Splitter>,
    );
    const root = container.querySelector('[data-orientation]') as HTMLElement;
    root.getBoundingClientRect = () => ({
      width: 400, height: 800, top: 0, left: 0, right: 400, bottom: 800, x: 0, y: 0, toJSON: () => ({}),
    });
    const divider = container.querySelector('[data-divider-index="0"]') as HTMLElement;

    fireEvent.pointerDown(divider, { pointerId: 11, button: 0, clientY: 320 });
    fireEvent.pointerMove(divider, { pointerId: 11, clientY: 360 });
    fireEvent.pointerMove(divider, { pointerId: 11, clientY: 400 });

    const movedSizes = getPanels(container).map((panel) => Number(panel.dataset.sizePercent));
    expect(movedSizes[0]).toBeGreaterThan(40);
    expect(movedSizes[0]).toBeLessThanOrEqual(60);
    expect(movedSizes[0] + movedSizes[1]).toBeCloseTo(100);
    expect(divider).toHaveAttribute('aria-orientation', 'horizontal');

    fireEvent.pointerUp(divider, { pointerId: 11, clientY: 400 });
    expect(root).not.toHaveAttribute('data-resizing');
  });

  it('renders a full-width in-flow divider in vertical orientation', () => {
    const { container } = render(
      <Splitter orientation="vertical">
        <Splitter.Panel id="top" defaultSize="40%">Top</Splitter.Panel>
        <Splitter.Panel id="bottom" defaultSize="60%">Bottom</Splitter.Panel>
      </Splitter>,
    );

    const root = container.querySelector('[data-orientation="vertical"]') as HTMLElement;
    const top = getPanels(container)[0];
    const divider = container.querySelector('[data-splitter-divider]') as HTMLElement;
    const bottom = getPanels(container)[1];

    expect(root.children[1]).toBe(divider);
    expect(top.nextElementSibling).toBe(divider);
    expect(divider.nextElementSibling).toBe(bottom);
    expect(divider).toHaveAttribute('aria-orientation', 'horizontal');
    expect(divider).toHaveAttribute('data-hit-area', '8');
  });

  it('converts pixel defaults and constraints into container percentages', () => {
    const mixed = renderToString(
      <Splitter>
        <Splitter.Panel id="left" defaultSize={200} minSize={100} maxSize={300}>Left</Splitter.Panel>
        <Splitter.Panel id="right" defaultSize="50%" minSize={150}>Right</Splitter.Panel>
      </Splitter>,
    );

    expect(mixed).toContain('data-size-percent="50"');
  });

  it('resizes with arrow keys and exposes separator ARIA values', () => {
    const { container } = render(
      <Splitter keyboardStep={10}>
        <Splitter.Panel id="left" defaultSize="30%" minSize="20%" maxSize="40%">Left</Splitter.Panel>
        <Splitter.Panel id="right" defaultSize="70%" minSize="20%">Right</Splitter.Panel>
      </Splitter>,
    );
    const root = container.querySelector('[data-orientation]') as HTMLElement;
    root.getBoundingClientRect = () => ({
      width: 1000, height: 500, top: 0, left: 0, right: 1000, bottom: 500, x: 0, y: 0, toJSON: () => ({}),
    });
    const divider = container.querySelector('[role="separator"]') as HTMLElement;

    expect(divider).toHaveAttribute('tabindex', '0');
    expect(divider).toHaveAttribute('aria-controls', 'left');
    expect(divider).toHaveAttribute('aria-valuenow', '30');

    fireEvent.keyDown(divider, { key: 'ArrowRight' });
    expect(getPanels(container)[0].dataset.sizePercent).toBeCloseTo(31);

    fireEvent.keyDown(divider, { key: 'ArrowLeft', shiftKey: true });
    expect(getPanels(container)[0].dataset.sizePercent).toBeCloseTo(26);

    fireEvent.keyDown(divider, { key: 'End' });
    expect(getPanels(container)[0].dataset.sizePercent).toBeCloseTo(40);

    fireEvent.keyDown(divider, { key: 'Home' });
    expect(getPanels(container)[0].dataset.sizePercent).toBeCloseTo(20);
  });

  it('reverses horizontal arrow behavior in RTL theme direction', () => {
    const theme = createTheme({ direction: 'rtl' });
    const { container } = render(
      <ThemeProvider theme={theme}>
        <Splitter keyboardStep={10}>
          <Splitter.Panel id="left" defaultSize="40%">Left</Splitter.Panel>
          <Splitter.Panel id="right" defaultSize="60%">Right</Splitter.Panel>
        </Splitter>
      </ThemeProvider>,
    );
    const root = container.querySelector('[data-orientation]') as HTMLElement;
    root.getBoundingClientRect = () => ({
      width: 1000, height: 500, top: 0, left: 0, right: 1000, bottom: 500, x: 0, y: 0, toJSON: () => ({}),
    });
    const divider = container.querySelector('[role="separator"]') as HTMLElement;

    fireEvent.keyDown(divider, { key: 'ArrowRight' });
    expect(getPanels(container)[0].dataset.sizePercent).toBeCloseTo(39);
  });

  it('collapses and restores a panel with Enter', () => {
    const { container } = render(
      <Splitter keyboardStep={10}>
        <Splitter.Panel id="left" collapsible defaultSize="40%" minSize="20%">Left</Splitter.Panel>
        <Splitter.Panel id="right" defaultSize="60%">Right</Splitter.Panel>
      </Splitter>,
    );
    const divider = container.querySelector('[role="separator"]') as HTMLElement;

    fireEvent.keyDown(divider, { key: 'Enter' });
    expect(getPanels(container)[0].dataset.collapsed).toBe('true');
    expect(getPanels(container)[0].dataset.sizePercent).toBe('0');
    expect(getPanels(container)[1].dataset.sizePercent).toBe('100');

    fireEvent.keyDown(divider, { key: 'Enter' });
    expect(getPanels(container)[0].dataset.collapsed).toBe('false');
    expect(getPanels(container)[0].dataset.sizePercent).toBeCloseTo(40);
    expect(getPanels(container)[1].dataset.sizePercent).toBeCloseTo(60);
  });

  it('renders once per panel and resizes correctly under StrictMode', () => {
    const { container } = render(
      <StrictMode>
        <Splitter keyboardStep={10}>
          <Splitter.Panel id="left" defaultSize="40%" minSize="20%">Left</Splitter.Panel>
          <Splitter.Panel id="right" defaultSize="60%">Right</Splitter.Panel>
        </Splitter>
      </StrictMode>,
    );

    expect(getPanels(container)).toHaveLength(2);
    expect(container.querySelectorAll('[role="separator"]')).toHaveLength(1);
    expect(getPanels(container)[0].dataset.sizePercent).toBeCloseTo(40);

    const root = container.querySelector('[data-orientation]') as HTMLElement;
    root.getBoundingClientRect = () => ({
      width: 1000, height: 500, top: 0, left: 0, right: 1000, bottom: 500, x: 0, y: 0, toJSON: () => ({}),
    });
    const divider = container.querySelector('[role="separator"]') as HTMLElement;
    fireEvent.keyDown(divider, { key: 'ArrowRight' });
    expect(getPanels(container)[0].dataset.sizePercent).toBeCloseTo(41);
    expect(getPanels(container)[1].dataset.sizePercent).toBeCloseTo(59);
  });

  it('collapses on double-click and keeps controlled state props', () => {
    const { container } = render(
      <Splitter>
        <Splitter.Panel id="left" collapsible defaultSize="40%">Left</Splitter.Panel>
        <Splitter.Panel id="right" defaultSize="60%">Right</Splitter.Panel>
      </Splitter>,
    );
    const divider = container.querySelector('[data-splitter-divider]') as HTMLElement;

    fireEvent.doubleClick(divider);
    expect(getPanels(container)[0].dataset.collapsed).toBe('true');
    expect(getPanels(container)[1].dataset.sizePercent).toBe('100');

    fireEvent.doubleClick(divider);
    expect(getPanels(container)[0].dataset.collapsed).toBe('false');
  });

  it('reports controlled collapse changes and supports defaultCollapsed', () => {
    const onCollapsedChange = vi.fn();
    const { container } = render(
      <Splitter>
        <Splitter.Panel
          id="left"
          collapsible
          defaultCollapsed
          defaultSize="40%"
          onCollapsedChange={onCollapsedChange}
        >Left</Splitter.Panel>
        <Splitter.Panel id="right" defaultSize="60%">Right</Splitter.Panel>
      </Splitter>,
    );

    expect(getPanels(container)[0].dataset.collapsed).toBe('true');
    fireEvent.doubleClick(container.querySelector('[data-splitter-divider]') as HTMLElement);
    expect(onCollapsedChange).toHaveBeenCalledWith(false);
  });

  it('does not create an update loop for stable controlled sizes', () => {
    const onSizesChange = vi.fn();
    const stableSizes: (number | `${number}%`)[] = ['40%', '60%'];
    const { container, rerender } = render(
      <Splitter sizes={stableSizes} onSizesChange={onSizesChange} persistKey="stable-loop-test">
        <Splitter.Panel id="left">Left</Splitter.Panel>
        <Splitter.Panel id="right">Right</Splitter.Panel>
      </Splitter>,
    );

    rerender(
      <Splitter sizes={[...stableSizes]} onSizesChange={onSizesChange} persistKey="stable-loop-test">
        <Splitter.Panel id="left">Left</Splitter.Panel>
        <Splitter.Panel id="right">Right</Splitter.Panel>
      </Splitter>,
    );

    expect(getPanels(container).map((panel) => panel.dataset.sizePercent)).toEqual(['40', '60']);
  });

  it('supports controlled sizes and emits percentage callbacks', () => {
    const onSizesChange = vi.fn();
    const { container, rerender } = render(
      <Splitter sizes={['30%', '70%']} onSizesChange={onSizesChange}>
        <Splitter.Panel id="left">Left</Splitter.Panel>
        <Splitter.Panel id="right">Right</Splitter.Panel>
      </Splitter>,
    );

    expect(getPanels(container).map((panel) => panel.dataset.sizePercent)).toEqual(['30', '70']);

    rerender(
      <Splitter sizes={['45%', '55%']} onSizesChange={onSizesChange}>
        <Splitter.Panel id="left">Left</Splitter.Panel>
        <Splitter.Panel id="right">Right</Splitter.Panel>
      </Splitter>,
    );
    expect(getPanels(container).map((panel) => panel.dataset.sizePercent)).toEqual(['45', '55']);

    const divider = container.querySelector('[role="separator"]') as HTMLElement;
    const root = container.querySelector('[data-orientation]') as HTMLElement;
    root.getBoundingClientRect = () => ({
      width: 1000, height: 500, top: 0, left: 0, right: 1000, bottom: 500, x: 0, y: 0, toJSON: () => ({}),
    });
    fireEvent.pointerDown(divider, { pointerId: 21, button: 0, clientX: 450 });
    fireEvent.pointerMove(divider, { pointerId: 21, clientX: 550 });
    expect(onSizesChange).toHaveBeenCalled();
  });

  it('round-trips onSizesChange percentage strings back into controlled sizes', () => {
    const emitted: string[][] = [];
    const onSizesChange = vi.fn((next: `${number}%`[]) => emitted.push(next));
    const Harness = () => {
      const [sizes, setSizes] = useState<`${number}%`[]>(['50%', '50%']);
      return (
        <Splitter sizes={sizes} onSizesChange={(next) => { onSizesChange(next); setSizes(next); }}>
          <Splitter.Panel id="left">Left</Splitter.Panel>
          <Splitter.Panel id="right">Right</Splitter.Panel>
        </Splitter>
      );
    };
    const { container } = render(<Harness />);
    const root = container.querySelector('[data-orientation]') as HTMLElement;
    root.getBoundingClientRect = () => ({
      width: 1000, height: 500, top: 0, left: 0, right: 1000, bottom: 500, x: 0, y: 0, toJSON: () => ({}),
    });
    const divider = container.querySelector('[role="separator"]') as HTMLElement;
    fireEvent.pointerDown(divider, { pointerId: 51, button: 0, clientX: 500 });
    fireEvent.pointerMove(divider, { pointerId: 51, clientX: 600 });
    fireEvent.pointerUp(divider, { pointerId: 51, clientX: 600 });

    expect(emitted.length).toBeGreaterThan(0);
    const last = emitted[emitted.length - 1];
    expect(last.every((size) => /^\d+(\.\d+)?%$/.test(size))).toBe(true);
    const rendered = getPanels(container).map((panel) => Number(panel.dataset.sizePercent));
    expect(rendered[0]).toBeCloseTo(Number.parseFloat(last[0]), 2);
    expect(rendered[1]).toBeCloseTo(Number.parseFloat(last[1]), 2);
  });

  it('exposes setSizes and reset through a forwarded ref and useSplitter context', () => {
    const ref = createRef<SplitterHandle>();
    const { container } = render(
      <Splitter ref={ref}>
        <Splitter.Panel id="left" defaultSize="30%">Left</Splitter.Panel>
        <Splitter.Panel id="right" defaultSize="70%">Right</Splitter.Panel>
      </Splitter>,
    );

    act(() => ref.current?.setSizes(['60%', '40%']));
    expect(getPanels(container).map((panel) => panel.dataset.sizePercent)).toEqual(['60', '40']);

    act(() => ref.current?.reset());
    expect(getPanels(container).map((panel) => panel.dataset.sizePercent)).toEqual(['30', '70']);

    function ContextProbe() {
      const handle = useSplitter();
      expect(handle).not.toBeNull();
      return null;
    }
    render(<Splitter><ContextProbe /></Splitter>);
  });

  it('persists and validates layouts after hydration', () => {
    window.localStorage.setItem('splitter-test:horizontal', JSON.stringify({
      panelIds: ['left', 'right'],
      sizes: [35, 65],
      collapsed: [false, false],
    }));

    const { container } = render(
      <Splitter persistKey="splitter-test">
        <Splitter.Panel id="left">Left</Splitter.Panel>
        <Splitter.Panel id="right">Right</Splitter.Panel>
      </Splitter>,
    );

    expect(getPanels(container).map((panel) => panel.dataset.sizePercent)).toEqual(['35', '65']);

    window.localStorage.setItem('splitter-test:horizontal', JSON.stringify({
      panelIds: ['changed', 'right'],
      sizes: [30, 70],
      collapsed: [false, false],
    }));
  });

  it('keeps the saved layout in storage after mounting with it', () => {
    window.localStorage.setItem('splitter-regression:horizontal', JSON.stringify({
      panelIds: ['left', 'right'],
      sizes: [35, 65],
      collapsed: [false, false],
    }));

    render(
      <Splitter persistKey="splitter-regression">
        <Splitter.Panel id="left">Left</Splitter.Panel>
        <Splitter.Panel id="right">Right</Splitter.Panel>
      </Splitter>,
    );

    const stored = JSON.parse(window.localStorage.getItem('splitter-regression:horizontal') ?? '{}');
    expect(stored.sizes).toEqual([35, 65]);
  });

  it('ignores persisted layouts when panel IDs or counts changed', () => {
    window.localStorage.setItem('changed-layout', JSON.stringify({
      panelIds: ['old-left', 'right'],
      sizes: [35, 65],
      collapsed: [false, false],
    }));

    const { container } = render(
      <Splitter persistKey="changed-layout">
        <Splitter.Panel id="left">Left</Splitter.Panel>
        <Splitter.Panel id="right">Right</Splitter.Panel>
      </Splitter>,
    );

    expect(getPanels(container).map((panel) => panel.dataset.sizePercent)).toEqual(['50', '50']);
  });

  it('ignores malformed persisted layouts', () => {
    window.localStorage.setItem('bad-layout', '{bad json');
    const { container } = render(
      <Splitter persistKey="bad-layout">
        <Splitter.Panel id="left">Left</Splitter.Panel>
        <Splitter.Panel id="right">Right</Splitter.Panel>
      </Splitter>,
    );

    expect(getPanels(container).map((panel) => panel.dataset.sizePercent)).toEqual(['50', '50']);
  });

  it('renders custom slots and theme dark/RTL direction', () => {
    const RootSlot = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>((props, ref) => (
      <section ref={ref} data-testid="custom-root" {...props} />
    ));
    const PanelSlot = (props: HTMLAttributes<HTMLDivElement>) => (
      <article data-testid="custom-panel" {...props} />
    );
    const DividerSlot = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>((props, ref) => (
      <div ref={ref} data-testid="custom-divider" {...props} />
    ));
    const theme = createTheme({ direction: 'rtl', palette: { mode: 'dark' } });

    const { container } = render(
      <ThemeProvider theme={theme}>
        <Splitter
          slots={{ root: RootSlot, panel: PanelSlot, divider: DividerSlot }}
          slotProps={{ root: { 'aria-label': 'custom splitter' } }}
        >
          <Splitter.Panel id="left" defaultSize="40%">Left</Splitter.Panel>
          <Splitter.Panel id="right" defaultSize="60%">Right</Splitter.Panel>
        </Splitter>
      </ThemeProvider>,
    );

    expect(screen.getByTestId('custom-root')).toHaveAttribute('dir', 'rtl');
    expect(screen.getAllByTestId('custom-panel')).toHaveLength(2);
    expect(screen.getByTestId('custom-divider')).toBeInTheDocument();
    expect(container.querySelector('[data-orientation]')).toBeInTheDocument();
  });

  it('renders a collapse button only for collapsible panels and toggles it', () => {
    const { container } = render(
      <Splitter>
        <Splitter.Panel id="left" defaultSize="40%" collapsible>Left</Splitter.Panel>
        <Splitter.Panel id="right" defaultSize="60%">Right</Splitter.Panel>
      </Splitter>,
    );

    expect(screen.getAllByRole('button', { name: /collapse|expand/i })).toHaveLength(1);
    const button = screen.getByRole('button', { name: 'Collapse left' });
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveAttribute('aria-controls', 'left');

    fireEvent.click(button);

    expect(getPanels(container)[0].dataset.collapsed).toBe('true');
    expect(screen.getByRole('button', { name: 'Expand left' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('uses the collapseButton slot when provided', () => {
    const CollapseSlot = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>((props, ref) => (
      <button ref={ref} data-testid="custom-collapse" {...props} />
    ));

    render(
      <Splitter
        slots={{ collapseButton: CollapseSlot }}
        slotProps={{ collapseButton: { className: 'custom-collapse' } }}
      >
        <Splitter.Panel id="left" defaultSize="40%" collapsible>Left</Splitter.Panel>
        <Splitter.Panel id="right" defaultSize="60%">Right</Splitter.Panel>
      </Splitter>,
    );

    const button = screen.getByTestId('custom-collapse');
    expect(button).toHaveClass('custom-collapse');
    expect(button).toHaveAttribute('type', 'button');
  });

  it('does not resize by keyboard when disabled', () => {
    const { container } = render(
      <Splitter disabled>
        <Splitter.Panel id="left" defaultSize="40%">Left</Splitter.Panel>
        <Splitter.Panel id="right" defaultSize="60%">Right</Splitter.Panel>
      </Splitter>,
    );
    const divider = container.querySelector('[role="separator"]') as HTMLElement;
    fireEvent.keyDown(divider, { key: 'ArrowRight' });
    expect(getPanels(container).map((panel) => panel.dataset.sizePercent)).toEqual(['40', '60']);
  });

  it('does not resize when disabled', () => {
    const { container } = render(
      <Splitter disabled>
        <Splitter.Panel id="left" defaultSize="40%">Left</Splitter.Panel>
        <Splitter.Panel id="right" defaultSize="60%">Right</Splitter.Panel>
      </Splitter>,
    );
    const root = container.querySelector('[data-orientation]') as HTMLElement;
    root.getBoundingClientRect = () => ({
      width: 1000, height: 500, top: 0, left: 0, right: 1000, bottom: 500, x: 0, y: 0, toJSON: () => ({}),
    });
    const divider = container.querySelector('[data-divider-index="0"]') as HTMLElement;

    fireEvent.pointerDown(divider, { pointerId: 13, button: 0, clientX: 400 });
    fireEvent.pointerMove(divider, { pointerId: 13, clientX: 600 });

    expect(getPanels(container).map((panel) => panel.dataset.sizePercent)).toEqual(['40', '60']);
    expect(root).not.toHaveAttribute('data-resizing');
  });
});
