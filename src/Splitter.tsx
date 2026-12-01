import Box from '@mui/material/Box';
import type { ComponentsOverrides, SxProps, Theme } from '@mui/material/styles';
import { useThemeProps } from '@mui/material/styles';
import { useTheme } from '@mui/material/styles';
import {
  Children,
  Fragment,
  createContext,
  forwardRef,
  isValidElement,
  memo,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  ElementType,
  ForwardedRef,
  HTMLAttributes,
  ButtonHTMLAttributes,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from 'react';

/** A panel size can be expressed in pixels or as a percentage of the splitter. */
export type Size = number | `${number}%`;
/**
 * @deprecated Use `Size` instead. `PanelSize` is kept for backwards compatibility
 * and will be removed in a release before v1.0.0.
 */
export type PanelSize = Size;

/** Props for an individual splitter panel. */
export interface SplitterPanelProps {
  /** Stable panel identifier. */
  id: string;
  /** Initial panel size as a percentage. Unspecified panels share remaining space. */
  defaultSize?: Size;
  /** Minimum panel size in pixels or as a percentage. */
  minSize?: Size;
  /** Maximum panel size in pixels or as a percentage. */
  maxSize?: Size;
  /** Allow this panel to collapse. */
  collapsible?: boolean;
  /** Size used when this panel is collapsed. */
  collapsedSize?: Size;
  /** Initial collapsed state. */
  defaultCollapsed?: boolean;
  /** Controlled collapsed state. */
  collapsed?: boolean;
  /** Called when the panel collapsed state changes. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Panel content. */
  children?: ReactNode;
  /** MUI system styles applied to the panel. */
  sx?: SxProps<Theme>;
  /** Optional class name applied to the panel. */
  className?: string;
}

/** Props for the Splitter root. */
export interface SplitterSlots {
  root?: ElementType;
  panel?: ElementType;
  divider?: ElementType;
  collapseButton?: ElementType;
}

/** Extra DOM attributes passed to each rendered slot. `sx` is not supported here. */
export interface SplitterSlotProps {
  root?: HTMLAttributes<HTMLDivElement>;
  panel?: HTMLAttributes<HTMLDivElement>;
  divider?: HTMLAttributes<HTMLDivElement>;
  collapseButton?: ButtonHTMLAttributes<HTMLButtonElement>;
}

export interface SplitterProps extends HTMLAttributes<HTMLDivElement> {
  /** Direct `Splitter.Panel` children. */
  children?: ReactNode;
  /** Layout direction; horizontal places panels left-to-right. */
  orientation?: 'horizontal' | 'vertical';
  /** Width of the divider hit area in pixels. Defaults to 8. */
  handleHitArea?: number;
  /** Disable pointer and keyboard resizing. */
  disabled?: boolean;
  /** Keyboard resize step in pixels. */
  keyboardStep?: number;
  /** Controlled panel sizes, one entry per panel. */
  sizes?: Size[];
  /**
   * Called as panel sizes change. Values are percentage strings (for example `"61.2%"`),
   * so they can be passed back unchanged as `sizes`.
   */
  onSizesChange?: (sizes: `${number}%`[]) => void;
  /** Called when a resize begins. */
  onResizeStart?: () => void;
  /** Called when a resize ends. Values are percentage strings, like `onSizesChange`. */
  onResizeEnd?: (sizes: `${number}%`[]) => void;
  /** localStorage key used to persist sizes and collapsed state. */
  persistKey?: string;
  /** Custom components for splitter areas. */
  slots?: SplitterSlots;
  /** Props passed to custom splitter slots. */
  slotProps?: SplitterSlotProps;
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

function arraysEqual(left: number[] | boolean[], right: number[] | boolean[]): boolean {
  if (left.length !== right.length) return false;
  return left.every((value, index) => value === right[index]);
}

function toPercentString(values: number[]): `${number}%`[] {
  return values.map((value) => `${Number(value.toFixed(4))}%` as `${number}%`);
}

function getPercentageSize(value: unknown): number | undefined {
  if (typeof value !== 'string' || !/^\d+(?:\.\d+)?%$/.test(value)) return undefined;
  const size = Number.parseFloat(value);
  return Number.isFinite(size) && size >= 0 ? size : undefined;
}

function sizeToPixels(value: Size | undefined, containerSize: number): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : undefined;
  const percentage = getPercentageSize(value);
  return percentage === undefined ? undefined : (percentage / 100) * containerSize;
}

function sizeToPercentage(value: Size | undefined, containerSize: number): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 && containerSize > 0
      ? (value / containerSize) * 100
      : undefined;
  }
  return getPercentageSize(value);
}

/** Allocate panel percentages from mixed pixel/percentage sizes. Container-aware after mount. */
function resolvePanelSizes(
  panels: React.ReactElement<SplitterPanelProps>[],
  containerSize = 0,
): number[] {
  const requested = panels.map((panel) =>
    containerSize > 0
      ? sizeToPercentage(panel.props.defaultSize, containerSize)
      : getPercentageSize(panel.props.defaultSize),
  );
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

function normalizeMixedSizes(
  panels: React.ReactElement<SplitterPanelProps>[],
  currentSizes: number[],
  containerSize: number,
  collapsedState: boolean[] = [],
): number[] {
  let minimums = panels.map((panel, index) => collapsedState[index]
    ? 0
    : getConstraintPercentage(panel.props.minSize, 0, containerSize),
  );
  let maximums = panels.map((panel) =>
    getConstraintPercentage(panel.props.maxSize, 100, containerSize),
  );

  const minimumTotal = minimums.reduce((total, value) => total + value, 0);
  if (minimumTotal > 100) {
    minimums = minimums.map((value) => (value / minimumTotal) * 100);
  }

  const effective = currentSizes.map((size, index) => {
    const minimum = minimums[index];
    const maximum = Math.max(minimum, maximums[index]);
    return Math.min(maximum, Math.max(minimum, size));
  });

  let remaining = 100 - effective.reduce((total, value) => total + value, 0);
  if (Math.abs(remaining) < 0.0001) return effective;

  const capacity = effective.map((size, index) => {
    const minimum = minimums[index];
    const maximum = Math.max(minimum, maximums[index]);
    return remaining > 0 ? maximum - size : size - minimum;
  });
  const capacityTotal = capacity.reduce((total, value) => total + Math.max(0, value), 0);

  if (capacityTotal > 0) {
    for (let index = 0; index < effective.length; index += 1) {
      const share = (Math.max(0, capacity[index]) / capacityTotal) * remaining;
      effective[index] += share;
    }
  }

  return effective;
}

interface PersistedLayout {
  panelIds: string[];
  sizes: number[];
  collapsed: boolean[];
}

function readPersistedLayout(key: string, panelIds: string[]): PersistedLayout | null {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<PersistedLayout>;
    if (!Array.isArray(value.panelIds) || !Array.isArray(value.sizes) || !Array.isArray(value.collapsed)) return null;
    if (value.panelIds.length !== panelIds.length || value.sizes.length !== panelIds.length || value.collapsed.length !== panelIds.length) return null;
    if (value.panelIds.some((id, index) => id !== panelIds[index])) return null;
    if (!value.sizes.every((size) => typeof size === 'number' && Number.isFinite(size) && size >= 0 && size <= 100)) return null;
    if (!value.collapsed.every((state) => typeof state === 'boolean')) return null;
    const total = value.sizes.reduce((sum, size) => sum + size, 0);
    if (total <= 0 || Math.abs(total - 100) > 0.01) return null;
    return value as PersistedLayout;
  } catch {
    return null;
  }
}

function writePersistedLayout(key: string, layout: PersistedLayout): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(layout));
  } catch {
    // Storage can be unavailable in private or sandboxed browser contexts.
  }
}

interface ActiveDrag {
  dividerIndex: number;
  pointerId: number;
  startCoordinate: number;
  containerSize: number;
  startSizes: number[];
  captureTarget: HTMLDivElement;
}

function getConstraintPercentage(value: Size | undefined, fallback: number, containerSize: number): number {
  return sizeToPercentage(value, containerSize) ?? fallback;
}

/** Clamp a divider movement against percentage and pixel constraints. */
function clampPairDelta(
  requested: number,
  leftSize: number,
  rightSize: number,
  leftPanel: SplitterPanelProps,
  rightPanel: SplitterPanelProps,
  containerSize: number,
): number {
  const minDelta = Math.max(
    getConstraintPercentage(leftPanel.minSize, 0, containerSize) - leftSize,
    rightSize - getConstraintPercentage(rightPanel.maxSize, 100, containerSize),
  );
  const maxDelta = Math.min(
    getConstraintPercentage(leftPanel.maxSize, 100, containerSize) - leftSize,
    rightSize - getConstraintPercentage(rightPanel.minSize, 0, containerSize),
  );
  if (minDelta > maxDelta) return 0;
  return Math.min(maxDelta, Math.max(minDelta, requested));
}

export interface SplitterHandle {
  setSizes: (sizes: Size[]) => void;
  collapse: (id: string) => void;
  expand: (id: string) => void;
  reset: () => void;
}

const MemoizedPanel = memo(function MemoizedPanel({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
});

const SplitterContext = createContext<SplitterHandle | null>(null);

export function useSplitter(): SplitterHandle | null {
  return useContext(SplitterContext);
}

type SplitterComponent = React.ForwardRefExoticComponent<
  SplitterProps & React.RefAttributes<SplitterHandle>
> & {
  Panel: typeof SplitterPanel;
};

/**
 * MUI-themed flex container for statically sized panels.
 * Interactive resizing and pixel constraints are introduced in later milestones.
 */
const SplitterBase = function Splitter(
  props: SplitterProps,
  ref: ForwardedRef<SplitterHandle>,
) {
    const resolvedProps = useThemeProps({ props, name: 'MuiSplitter' });
    const {
      children,
      orientation = 'horizontal',
      handleHitArea = 8,
      keyboardStep = 10,
      sizes: controlledSizes,
      onSizesChange,
      onResizeStart,
      onResizeEnd,
      persistKey,
      disabled = false,
      sx,
      className,
      slots = {},
      slotProps = {},
      ...other
    } = resolvedProps;
    const RootSlot = slots.root ?? Box;
    const PanelSlot = slots.panel ?? Box;
    const DividerSlot = slots.divider ?? Box;
    const CollapseButtonSlot = slots.collapseButton ?? 'button';
    const panels = Children.toArray(children).filter(
      (child): child is React.ReactElement<SplitterPanelProps> =>
        isValidElement<SplitterPanelProps>(child) && child.type === SplitterPanel,
    );
    const panelSignature = JSON.stringify(panels.map((panel) => ({
      id: panel.props.id,
      defaultSize: panel.props.defaultSize,
      minSize: panel.props.minSize,
      maxSize: panel.props.maxSize,
      collapsible: panel.props.collapsible,
      collapsedSize: panel.props.collapsedSize,
      defaultCollapsed: panel.props.defaultCollapsed,
      collapsed: panel.props.collapsed,
    })));
    const [sizes, setSizesState] = useState<number[]>(() => resolvePanelSizes(panels));
    const [collapsed, setCollapsed] = useState<boolean[]>(() =>
      panels.map((panel) => panel.props.collapsed ?? panel.props.defaultCollapsed ?? false),
    );
    const [containerSize, setContainerSize] = useState(0);
    const persistenceReadyRef = useRef(false);
    const skipNextWriteRef = useRef(false);

    useEffect(() => {
      persistenceReadyRef.current = false;
      if (!persistKey || controlledSizes !== undefined) {
        persistenceReadyRef.current = true;
        return;
      }

      const panelIds = panels.map((panel) => panel.props.id);
      const persisted = readPersistedLayout(`${persistKey}:${orientation}`, panelIds);
      if (persisted) {
        const restoredSizes = normalizeMixedSizes(panels, persisted.sizes, containerSize || 100, persisted.collapsed);
        const restoredCollapsed = panels.map((panel, index) =>
          panel.props.collapsed ?? persisted.collapsed[index] ?? panel.props.defaultCollapsed ?? false,
        );
        // The write effect runs in this same commit with the stale defaults; skip that one write.
        if (!arraysEqual(sizes, restoredSizes) || !arraysEqual(collapsed, restoredCollapsed)) {
          skipNextWriteRef.current = true;
        }
        setSizesState((current) => arraysEqual(current, restoredSizes) ? current : restoredSizes);
        setCollapsed((current) => arraysEqual(current, restoredCollapsed) ? current : restoredCollapsed);
      }
      persistenceReadyRef.current = true;
    }, [persistKey, panelSignature, controlledSizes, orientation]);

    useEffect(() => {
      if (!persistKey || controlledSizes !== undefined || !persistenceReadyRef.current) return;
      if (skipNextWriteRef.current) {
        skipNextWriteRef.current = false;
        return;
      }
      writePersistedLayout(`${persistKey}:${orientation}`, {
        panelIds: panels.map((panel) => panel.props.id),
        sizes,
        collapsed,
      });
    }, [persistKey, panelSignature, sizes, collapsed, controlledSizes, orientation]);

    const setSizes = (
      next: number[] | ((current: number[]) => number[]),
      notify = true,
    ) => {
      if (controlledSizes === undefined) {
        setSizesState((stableCurrent) => {
          const resolved = typeof next === 'function' ? next(stableCurrent) : next;
          if (notify) onSizesChange?.(toPercentString(resolved));
          return arraysEqual(stableCurrent, resolved) ? stableCurrent : resolved;
        });
      } else {
        const resolved = typeof next === 'function' ? next(sizes) : next;
        if (notify) onSizesChange?.(toPercentString(resolved));
      }
    };

    useEffect(() => {
      if (controlledSizes === undefined) return;
      const fallback = resolvePanelSizes(panels, containerSize);
      const normalized = controlledSizes.map((size, index) =>
        sizeToPercentage(size, containerSize || 100) ?? fallback[index] ?? 0,
      );
      const resolved = normalizeMixedSizes(panels, normalized, containerSize || 100, collapsed);
      setSizesState((current) => arraysEqual(current, resolved) ? current : resolved);
    }, [controlledSizes, panelSignature, containerSize, collapsed]);

    const [dragging, setDragging] = useState(false);
    const [announcement, setAnnouncement] = useState('');
    const theme = useTheme();
    const rootRef = useRef<HTMLDivElement>(null);
    const dragRef = useRef<ActiveDrag | null>(null);
    const initialContainerSizeRef = useRef(0);
    const previousSizesRef = useRef<number[]>([]);
    const isHorizontal = orientation === 'horizontal';

    useEffect(() => {
      setCollapsed((current) => {
        const next = panels.map((panel, index) => panel.props.collapsed ?? current[index] ?? panel.props.defaultCollapsed ?? false);
        return arraysEqual(current, next) ? current : next;
      });
    }, [panelSignature]);
    const hitArea = Number.isFinite(handleHitArea) ? Math.max(1, handleHitArea) : 8;

    useEffect(() => {
      const root = rootRef.current;
      if (!root || typeof ResizeObserver === 'undefined') return;

      const update = (width: number, height: number) => {
        const dividerSpace = Math.max(0, panels.length - 1) * hitArea;
        const measured = Math.max(0, (isHorizontal ? width : height) - dividerSpace);
        if (measured <= 0) return;
        setContainerSize((current) => current === measured ? current : measured);
        setSizes((current) => {
          const base = initialContainerSizeRef.current === 0
            ? resolvePanelSizes(panels, measured)
            : current;
          initialContainerSizeRef.current = measured;
          return normalizeMixedSizes(panels, base, measured, collapsed);
        });
      };

      const rect = root.getBoundingClientRect();
      update(rect.width, rect.height);

      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        update(entry.contentRect.width, entry.contentRect.height);
      });
      observer.observe(root);
      return () => observer.disconnect();
    }, [hitArea, isHorizontal, panelSignature]);

    const startDrag = (index: number, event: ReactPointerEvent<HTMLDivElement>) => {
      onResizeStart?.();
      if (disabled || event.button > 0 || !rootRef.current) return;
      const rect = rootRef.current.getBoundingClientRect();
      const dividerSpace = Math.max(0, panels.length - 1) * hitArea;
      const computed = window.getComputedStyle(rootRef.current);
      const gap = Number.parseFloat(isHorizontal ? computed.columnGap : computed.rowGap) || 0;
      const containerSize = (isHorizontal ? rect.width : rect.height) - dividerSpace - gap * 2 * Math.max(0, panels.length - 1);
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
        drag.containerSize,
      );
      const next = [...drag.startSizes];
      next[index] += delta;
      next[index + 1] -= delta;
      setSizes(next);
    };

    const resizeByKeyboard = (
      index: number,
      event: ReactKeyboardEvent<HTMLDivElement>,
    ) => {
      if (disabled) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        toggleCollapsed(index);
        return;
      }

      const handledKeys = isHorizontal
        ? ['ArrowLeft', 'ArrowRight', 'Home', 'End']
        : ['ArrowUp', 'ArrowDown', 'Home', 'End'];
      if (!handledKeys.includes(event.key)) return;

      event.preventDefault();
      const rect = rootRef.current?.getBoundingClientRect();
      const measured = containerSize || (rect ? (isHorizontal ? rect.width : rect.height) : 0);
      if (measured <= 0) return;

      const leftSize = sizes[index];
      const leftPanel = panels[index].props;
      const rightPanel = panels[index + 1].props;
      const minimum = getConstraintPercentage(leftPanel.minSize, 0, measured);
      const maximum = getConstraintPercentage(leftPanel.maxSize, 100, measured);
      let delta = 0;

      if (event.key === 'Home') {
        delta = minimum - leftSize;
      } else if (event.key === 'End') {
        delta = maximum - leftSize;
      } else {
        const stepPixels = (Number.isFinite(keyboardStep) ? Math.max(1, keyboardStep) : 10) * (event.shiftKey ? 5 : 1);
        const stepPercentage = (stepPixels / measured) * 100;
        const positive = isHorizontal
          ? (event.key === 'ArrowRight') !== (theme.direction === 'rtl')
          : event.key === 'ArrowDown';
        delta = positive ? stepPercentage : -stepPercentage;
      }

      const safeDelta = clampPairDelta(
        delta,
        leftSize,
        sizes[index + 1],
        leftPanel,
        rightPanel,
        measured,
      );
      const next = [...sizes];
      next[index] += safeDelta;
      next[index + 1] -= safeDelta;
      setSizes(next);
      setAnnouncement(`${leftPanel.id} ${Math.round(next[index])} percent`);
    };

    const applyCollapse = (targetIndex: number, neighborIndex: number) => {
      if (disabled) return;
      const target = panels[targetIndex].props;
      const isCollapsed = target.collapsed ?? collapsed[targetIndex];

      setSizes((current) => {
        const next = [...current];
        const nextCollapsedState = collapsed.map((value, panelIndex) =>
          panelIndex === targetIndex ? !isCollapsed : value,
        );

        if (isCollapsed) {
          const restored = previousSizesRef.current[targetIndex]
            ?? resolvePanelSizes(panels, containerSize)[targetIndex];
          next[targetIndex] = restored;
          next[neighborIndex] = 100 - restored;
          nextCollapsedState[targetIndex] = false;
        } else {
          previousSizesRef.current[targetIndex] = current[targetIndex];
          const collapsedSize = sizeToPercentage(target.collapsedSize, containerSize)
            ?? getPercentageSize(target.collapsedSize)
            ?? 0;
          const released = current[targetIndex] - collapsedSize;
          next[targetIndex] = collapsedSize;
          next[neighborIndex] += released;
          nextCollapsedState[targetIndex] = true;
        }

        return normalizeMixedSizes(panels, next, containerSize, nextCollapsedState);
      });

      setCollapsed((currentCollapsed) => {
        const next = [...currentCollapsed];
        next[targetIndex] = !isCollapsed;
        return next;
      });
      target.onCollapsedChange?.(!isCollapsed);
      setAnnouncement(`${target.id} ${isCollapsed ? 'expanded' : 'collapsed'}`);
    };

    const toggleCollapsed = (index: number) => {
      if (disabled) return;
      const primary = panels[index].props;
      const secondary = panels[index + 1].props;
      if (!primary.collapsible && !secondary.collapsible) return;

      const targetIndex = primary.collapsible ? index : index + 1;
      const neighborIndex = targetIndex === index ? index + 1 : index;
      applyCollapse(targetIndex, neighborIndex);
    };

    const finishDrag = (event?: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag) return;
      dragRef.current = null;
      setDragging(false);
      onResizeEnd?.(toPercentString(sizes));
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

    useImperativeHandle(ref, () => ({
      setSizes: (nextSizes: Size[]) => {
        const resolved = nextSizes.map((size, index) =>
          sizeToPercentage(size, containerSize || 100) ?? resolvePanelSizes(panels, containerSize)[index] ?? 0,
        );
        const normalized = normalizeMixedSizes(panels, resolved, containerSize || 100, collapsed);
        setSizes(normalized);
      },
      collapse: (id: string) => {
        const dividerIndex = panels.findIndex((panel, index) =>
          panel.props.id === id && (panel.props.collapsible || panels[index + 1]?.props.collapsible),
        );
        if (dividerIndex >= 0) toggleCollapsed(dividerIndex);
      },
      expand: (id: string) => {
        const index = panels.findIndex((panel) => panel.props.id === id);
        if (index < 0) return;
        if (collapsed[index]) {
          const dividerIndex = index > 0 && panels[index - 1].props.collapsible
            ? index - 1
            : index < panels.length - 1
              ? index
              : index - 1;
          if (dividerIndex >= 0) toggleCollapsed(dividerIndex);
        }
      },
      reset: () => {
        const resolved = resolvePanelSizes(panels, containerSize);
        setSizes(resolved);
        setCollapsed(panels.map((panel) => panel.props.collapsible
          ? panel.props.collapsed ?? panel.props.defaultCollapsed ?? false
          : false));
      },
    }), [panels, sizes, containerSize, collapsed, toggleCollapsed]);

    const handleValue: SplitterHandle = {
      setSizes: (nextSizes: Size[]) => {
        const resolved = nextSizes.map((size, index) =>
          sizeToPercentage(size, containerSize || 100) ?? resolvePanelSizes(panels, containerSize)[index] ?? 0,
        );
        setSizes(normalizeMixedSizes(panels, resolved, containerSize || 100, collapsed));
      },
      collapse: (id: string) => {
        const index = panels.findIndex((panel) => panel.props.id === id);
        if (index >= 0) toggleCollapsed(index);
      },
      expand: (id: string) => {
        const index = panels.findIndex((panel) => panel.props.id === id);
        if (index >= 0 && collapsed[index]) toggleCollapsed(index);
      },
      reset: () => {
        setSizes(resolvePanelSizes(panels, containerSize));
        setCollapsed(panels.map((panel) => panel.props.collapsed ?? panel.props.defaultCollapsed ?? false));
      },
    };

    const dividerCount = Math.max(0, panels.length - 1);
    const dividerSpace = dividerCount * hitArea;

    return (
      <SplitterContext.Provider value={handleValue}>
      <RootSlot
        ref={rootRef}
        className={className}
        {...other}
        data-orientation={orientation}
        data-resizing={dragging ? 'true' : undefined}
        dir={theme.direction === 'rtl' ? 'rtl' : 'ltr'}
        {...slotProps.root}
        onPointerMove={moveDrag}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        sx={[
          {
            display: 'flex',
            flexDirection: isHorizontal ? 'row' : 'column',
            position: 'relative',
            width: '100%',
            height: '100%',
            minWidth: 0,
            minHeight: 0,
            boxSizing: 'border-box',
            overflow: 'hidden',
            userSelect: dragging ? 'none' : undefined,
            '&[data-resizing="true"] iframe': { pointerEvents: 'none' },
          },
          ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
        ]}
      >
        {panels.map((panel, index) => (
          <Fragment key={panel.key ?? panel.props.id}>
            <PanelSlot
              id={panel.props.id}
              className={panel.props.className}
              data-splitter-panel=""
              data-size-percent={sizes[index]}
              data-collapsed={collapsed[index] ? 'true' : 'false'}
              style={{ flex: `${sizes[index]} 1 0px` }}
              {...slotProps.panel}
              sx={[{
                boxSizing: 'border-box',
                minWidth: 0,
                minHeight: 0,
                overflow: 'auto',
                flexShrink: 1,
                ...(isHorizontal ? { height: '100%' } : { width: '100%' }),
                transition: dragging ? 'none' : 'flex-basis 180ms ease, flex-grow 180ms ease',
                '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
              }, ...(Array.isArray(panel.props.sx) ? panel.props.sx : panel.props.sx ? [panel.props.sx] : [])]}
            >
              {panel.props.collapsible && panels.length > 1 && (
                <CollapseButtonSlot
                  type="button"
                  data-splitter-collapse=""
                  {...slotProps.collapseButton}
                  aria-label={`${collapsed[index] ? 'Expand' : 'Collapse'} ${panel.props.id}`}
                  aria-expanded={!collapsed[index]}
                  aria-controls={panel.props.id}
                  disabled={disabled}
                  onClick={() => applyCollapse(index, index < panels.length - 1 ? index + 1 : index - 1)}
                  style={{ display: 'block', marginLeft: 'auto' }}
                >
                  {collapsed[index] ? '+' : '−'}
                </CollapseButtonSlot>
              )}
              <MemoizedPanel>{panel.props.children}</MemoizedPanel>
            </PanelSlot>
            {index < panels.length - 1 && (
              <DividerSlot
                key={`divider-${panel.props.id}-${panels[index + 1].props.id}`}
                data-splitter-divider=""
                role="separator"
                tabIndex={disabled ? -1 : 0}
                aria-orientation={isHorizontal ? 'vertical' : 'horizontal'}
                aria-controls={panel.props.id}
                aria-valuemin={getConstraintPercentage(panel.props.minSize, 0, containerSize || 100)}
                aria-valuemax={getConstraintPercentage(panel.props.maxSize, 100, containerSize || 100)}
                aria-valuenow={Math.round(sizes[index] * 100) / 100}
                aria-label={`Resize ${panel.props.id} and ${panels[index + 1].props.id}`}
                data-divider-index={index}
                data-hit-area={hitArea}
                onKeyDown={(event: ReactKeyboardEvent<HTMLDivElement>) => resizeByKeyboard(index, event)}
                onDoubleClick={() => toggleCollapsed(index)}
                onPointerDown={(event: ReactPointerEvent<HTMLDivElement>) => {
                  event.stopPropagation();
                  startDrag(index, event);
                }}
                onPointerMove={moveDrag}
                onPointerUp={finishDrag}
                onPointerCancel={finishDrag}
                onLostPointerCapture={() => finishDrag()}
                {...slotProps.divider}
                sx={{
                  flex: `0 0 ${hitArea}px`,
                  flexShrink: 0,
                  alignSelf: 'stretch',
                  boxSizing: 'border-box',
                  position: 'relative',
                  zIndex: 3,
                  cursor: disabled ? 'default' : isHorizontal ? 'col-resize' : 'row-resize',
                  touchAction: 'none',
                  userSelect: 'none',
                  bgcolor: disabled ? 'action.disabledBackground' : 'divider',
                  transition: 'background-color 120ms ease',
                  ...(isHorizontal
                    ? {
                        width: hitArea,
                        height: '100%',
                        minHeight: 0,
                        borderLeft: '1px solid',
                        borderRight: '1px solid',
                        borderColor: 'divider',
                      }
                    : {
                        width: '100%',
                        height: hitArea,
                        minWidth: 0,
                        borderTop: '1px solid',
                        borderBottom: '1px solid',
                        borderColor: 'divider',
                      }),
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
                  '&:focus-visible': {
                    outline: `2px solid ${theme.palette.primary.main}`,
                    outlineOffset: 2,
                  },
                }}
              />
            )}
          </Fragment>
        ))}
        <Box
          role="status"
          aria-live="polite"
          aria-atomic="true"
          sx={{
            position: 'absolute',
            width: 1,
            height: 1,
            overflow: 'hidden',
            clip: 'rect(0 0 0 0)',
            clipPath: 'inset(50%)',
            whiteSpace: 'nowrap',
          }}
        >
          {announcement}
        </Box>
      </RootSlot>
      </SplitterContext.Provider>
    );
  };

const Splitter: SplitterComponent = Object.assign(
  forwardRef<SplitterHandle, SplitterProps>(SplitterBase),
  { Panel: SplitterPanel },
);

export { SplitterPanel };
export default Splitter;
