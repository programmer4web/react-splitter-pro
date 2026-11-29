import Box from '@mui/material/Box';
import type { SxProps, Theme } from '@mui/material/styles';
import { Children, isValidElement } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';

/** Percentage size used for a panel's initial static layout. */
export type PanelSize = `${number}%`;

/** Props for an individual splitter panel. */
export interface SplitterPanelProps {
  /** Stable panel identifier. */
  id: string;
  /** Initial panel size as a percentage. Unspecified panels share remaining space. */
  defaultSize?: PanelSize;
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

type SplitterComponent = ((props: SplitterProps) => React.ReactElement) & {
  Panel: typeof SplitterPanel;
};

/**
 * MUI-themed flex container for statically sized panels.
 * Interactive resizing and pixel constraints are introduced in later milestones.
 */
const Splitter: SplitterComponent = Object.assign(
  function Splitter({ children, orientation = 'horizontal', sx, className, ...other }: SplitterProps) {
    const panels = Children.toArray(children).filter(
      (child): child is React.ReactElement<SplitterPanelProps> =>
        isValidElement<SplitterPanelProps>(child) && child.type === SplitterPanel,
    );
    const sizes = resolvePanelSizes(panels);

    return (
      <Box
        className={className}
        {...other}
        data-orientation={orientation}
        sx={[
          {
            display: 'flex',
            flexDirection: orientation === 'horizontal' ? 'row' : 'column',
            minWidth: 0,
            minHeight: 0,
            overflow: 'hidden',
          },
          ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
        ]}
      >
        {panels.map((panel, index) => (
          <Box
            key={panel.key ?? panel.props.id}
            id={panel.props.id}
            className={panel.props.className}
            data-splitter-panel=""
            data-size-percent={sizes[index]}
            style={{ flex: `0 0 ${sizes[index]}%` }}
            sx={[{ minWidth: 0, minHeight: 0, overflow: 'auto' }, ...(Array.isArray(panel.props.sx) ? panel.props.sx : panel.props.sx ? [panel.props.sx] : [])]}
          >
            {panel.props.children}
          </Box>
        ))}
      </Box>
    );
  },
  { Panel: SplitterPanel },
);

export { SplitterPanel };
export default Splitter;
