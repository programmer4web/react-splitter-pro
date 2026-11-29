import Box from '@mui/material/Box';
import type { SxProps, Theme } from '@mui/material/styles';
import type { ReactNode } from 'react';

/** Props for the Splitter root. */
export interface SplitterProps {
  /** Content rendered inside the splitter. */
  children?: ReactNode;
  /** Layout direction; horizontal places content left-to-right. */
  orientation?: 'horizontal' | 'vertical';
  /** MUI system styles applied to the root. */
  sx?: SxProps<Theme>;
  /** Optional class name applied to the root. */
  className?: string;
}

/**
 * MUI-themed root for resizable panel layouts.
 * Panel sizing and divider interaction are introduced in subsequent releases.
 */
export default function Splitter({
  children,
  orientation = 'horizontal',
  sx,
  className,
}: SplitterProps) {
  return (
    <Box
      className={className}
      data-orientation={orientation}
      sx={{ display: 'flex', flexDirection: orientation === 'horizontal' ? 'row' : 'column', ...sx }}
    >
      {children}
    </Box>
  );
}
