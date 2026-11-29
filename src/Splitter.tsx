import Box from '@mui/material/Box';
import type { SxProps, Theme } from '@mui/material/styles';
import { Children, Fragment, isValidElement, useRef, useState } from 'react';
import type { HTMLAttributes, PointerEvent as ReactPointerEvent, ReactNode } from 'react';

/** Percentage size used for a panel's initial static layout. */
export type PanelSize = `${number}%`;

/** Props for an individual splitter panel. */
export interface SplitterPanelProps {
  /** Stable panel identifier. */
  id: string;
  /** Initial panel size as a percentage. Unspecified panels share remaining space. */
  defaultSize?: PanelSize;
  /** Minimum panel size as a percentage. */
  minSize?: PanelSize;
  /** Maximum panel size as a percentage. */
  maxSize?: PanelSize;
  /** Panel content. */
  children?: ReactNode;
  /** MUI system styles applied to the panel. */
  sx?: SxProps<Theme>;
  /** Optional class name applied to the panel. */
  className?: string;
}

/** Props for the Splitter root. */
export interface SplitterProps extends HTMLAttributes<HTMLDivElement> {
  /** Direct `Splitter.Panel` children. */
  children?: ReactNode;
  /** Layout direction; horizontal places panels left-to-right. */
  orientation?: 'horizontal' | 'vertical';
  /** Width of the divider hit area in pixels. Defaults to 16. */
  handleHitArea?: number;
  /** Disable pointer resizing. */
  disabled?: boolean;
  /** MUI system styles applied to the root. */
  sx?: SxProps<Theme>;
}

/** A panel rendered inside `Splitter`. */
function SplitterPanel({ id, children, className, sx }: SplitterPanelProps) {
  return (
    <Box
      id={id}
      className={className}
      data-splitter-panel=""
      sx={[{ minWidth: 0, minHeight: 0, overflow: 'auto' }, ...(Array.isArray(sx) ? sx : sx ? [sx] : [])]}
    >
      {children}
    </Box>
  );
}

function getPanelSize(value: unknown): number | undefined {
  if (typeof value !== 'string' || !/^\d+(?:\.\d+)?%$/.test(value)) return undefined;
  const size = Number.parseFloat(value);
  return Number.isFinite(size) && size >= 0 ? size : undefined;
}

/** Allocate panel percentages without reading browser layout, so SSR matches hydration. */
function resolvePanelSizes(panels: React.ReactElement<SplitterPanelProps>[]): number[] {
  const requested = panels.map((panel) => getPanelSize(panel.props.defaultSize));
  const definedTotal = requested.reduce<number>((total, size) => total + (size ?? 0), 0);
  const undefinedCount = requested.filter((size) => size === undefined).length;

  if (definedTotal > 100 || undefinedCount === 0) {
    const total = definedTotal || requested.length;
    return requested.map((size) => ((size ?? 0) / total) * 100);
  }

  const remaining = Math.max(0, 100 - definedTotal);
  const share = undefinedCount > 0 ? remaining / undefinedCount : 0;
  return requested.map((size) => size ?? share);
}

interface ActiveDrag {
  dividerIndex: number;
  pointerId: number;
  startCoordinate: number;
  containerSize: number;
  startSizes: number[];
  captureTarget: HTMLDivElement;
}

function getConstraint(value: unknown, fallback: number): number {
  return getPanelSize(value) ?? fallback;
}

/** Clamp a divider movement so neither adjacent panel violates its percentage bounds. */
function clampPairDelta(
  requested: number,
  leftSize: number,
  rightSize: number,
  leftPanel: SplitterPanelProps,
  rightPanel: SplitterPanelProps,
): number {
  const minDelta = Math.max(
    getConstraint(leftPanel.minSize, 0) - leftSize,
    rightSize - getConstraint(rightPanel.maxSize, 100),
  );
  const maxDelta = Math.min(
    getConstraint(leftPanel.maxSize, 100) - leftSize,
    rightSize - getConstraint(rightPanel.minSize, 0),
  );
  if (minDelta > maxDelta) return 0;
  return Math.min(maxDelta, Math.max(minDelta, requested));
}

type SplitterComponent = ((props: SplitterProps) => React.ReactElement) & {
  Panel: typeof SplitterPanel;
};

/**
 * MUI-themed flex container for statically sized panels.
 * Interactive resizing and pixel constraints are introduced in later milestones.
 */
const Splitter: SplitterComponent = Object.assign(
  function Splitter({
    children,
    orientation = 'horizontal',
    handleHitArea = 16,
    disabled = false,
    sx,
    className,
    ...other
  }: SplitterProps) {
    const panels = Children.toArray(children).filter(
      (child): child is React.ReactElement<SplitterPanelProps> =>
        isValidElement<SplitterPanelProps>(child) && child.type === SplitterPanel,
    );
    const [sizes, setSizes] = useState<number[]>(() => resolvePanelSizes(panels));
    const [dragging, setDragging] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const dragRef = useRef<ActiveDrag | null>(null);
    const isHorizontal = orientation === 'horizontal';
    const hitArea = Number.isFinite(handleHitArea) ? Math.max(1, handleHitArea) : 8;

    const startDrag = (index: number, event: ReactPointerEvent<HTMLDivElement>) => {
      if (disabled || event.button > 0 || !rootRef.current) return;
      const rect = rootRef.current.getBoundingClientRect();
      const dividerSpace = Math.max(0, panels.length - 1) * hitArea;
      const childGapCount = Math.max(0, panels.length * 2 - 2);
      const computed = window.getComputedStyle(rootRef.current);
      const gap = Number.parseFloat(isHorizontal ? computed.columnGap : computed.rowGap) || 0;
      const containerSize = (isHorizontal ? rect.width : rect.height) - dividerSpace - childGapCount * gap;
      if (containerSize <= 0) return;
      event.preventDefault();
      dragRef.current = {
        dividerIndex: index,
        pointerId: event.pointerId,
        startCoordinate: isHorizontal ? event.clientX : event.clientY,
        containerSize,
        startSizes: [...sizes],
        captureTarget: event.currentTarget,
      };
      setDragging(true);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture can be unavailable in test environments or older browsers.
      }
    };

    const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const coordinate = isHorizontal ? event.clientX : event.clientY;
      const requestedDelta = ((coordinate - drag.startCoordinate) / drag.containerSize) * 100;
      const index = drag.dividerIndex;
      const delta = clampPairDelta(
        requestedDelta,
        drag.startSizes[index],
        drag.startSizes[index + 1],
        panels[index].props,
        panels[index + 1].props,
      );
      const next = [...drag.startSizes];
      next[index] += delta;
      next[index + 1] -= delta;
      setSizes(next);
    };

    const finishDrag = (event?: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag) return;
      dragRef.current = null;
      setDragging(false);
      if (event) {
        try {
          if (drag.captureTarget.hasPointerCapture(event.pointerId)) {
            drag.captureTarget.releasePointerCapture(event.pointerId);
          }
        } catch {
          // Ignore capture already released by the browser.
        }
      }
    };

    const dividerCount = Math.max(0, panels.length - 1);
    const dividerSpace = dividerCount * hitArea;

    return (
      <Box
        ref={rootRef}
        className={className}
        {...other}
        data-orientation={orientation}
        data-resizing={dragging ? 'true' : undefined}
        onPointerMove={moveDrag}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        sx={[
          {
            display: 'flex',
            flexDirection: isHorizontal ? 'row' : 'column',
            position: 'relative',
            minWidth: 0,
            minHeight: 0,
            overflow: 'hidden',
            userSelect: dragging ? 'none' : undefined,
            '&[data-resizing="true"] iframe': { pointerEvents: 'none' },
          },
          ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
        ]}
      >
        {panels.map((panel, index) => (
          <Fragment key={panel.key ?? panel.props.id}>
            <Box
              id={panel.props.id}
              className={panel.props.className}
              data-splitter-panel=""
              data-size-percent={sizes[index]}
              style={{ flex: `${sizes[index]} 1 0px` }}
              sx={[{ minWidth: 0, minHeight: 0, overflow: 'auto' }, ...(Array.isArray(panel.props.sx) ? panel.props.sx : panel.props.sx ? [panel.props.sx] : [])]}
            >
              {panel.props.children}
            </Box>
            {index < panels.length - 1 && (
              <Box
                key={`divider-${panel.props.id}-${panels[index + 1].props.id}`}
                data-splitter-divider=""
                role="separator"
                aria-orientation={isHorizontal ? 'vertical' : 'horizontal'}
                aria-label={`Resize ${panel.props.id} and ${panels[index + 1].props.id}`}
                data-divider-index={index}
                data-hit-area={hitArea}
                onPointerDown={(event) => startDrag(index, event)}
                onPointerMove={moveDrag}
                onPointerUp={finishDrag}
                onPointerCancel={finishDrag}
                onLostPointerCapture={() => finishDrag()}
                sx={{
                  flex: `0 0 ${hitArea}px`,
                  alignSelf: 'stretch',
                  position: 'relative',
                  zIndex: 3,
                  cursor: disabled ? 'default' : isHorizontal ? 'col-resize' : 'row-resize',
                  touchAction: 'none',
                  userSelect: 'none',
                  bgcolor: disabled ? 'action.disabledBackground' : 'divider',
                  transition: 'background-color 120ms ease',
                  ...(isHorizontal
                    ? { minHeight: 0, borderLeft: '1px solid', borderRight: '1px solid', borderColor: 'divider' }
                    : { minWidth: 0, borderTop: '1px solid', borderBottom: '1px solid', borderColor: 'divider' }),
                  '&::after': {
                    content: '""',
                    position: 'absolute',
                    bgcolor: 'text.secondary',
                    borderRadius: 2,
                    ...(isHorizontal
                      ? { width: 3, top: '30%', bottom: '30%', left: '50%', transform: 'translateX(-50%)' }
                      : { height: 3, left: '30%', right: '30%', top: '50%', transform: 'translateY(-50%)' }),
                  },
                  '&:hover': { bgcolor: 'primary.light' },
                  '&:hover::after': { bgcolor: 'primary.dark' },
                  '&:active': { bgcolor: 'primary.main' },
                }}
              />
            )}
          </Fragment>
        ))}
      </Box>
    );
  },
  { Panel: SplitterPanel },
);

export { SplitterPanel };
export default Splitter;
