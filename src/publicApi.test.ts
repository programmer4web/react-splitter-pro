import { describe, expect, it } from 'vitest';
import type { Theme } from '@mui/material/styles';
import { Splitter, SplitterPanel, useSplitter } from './index';
import type {
  MuiSplitterComponentsOverrides,
  PanelSize,
  Size,
  SplitterClassKey,
  SplitterHandle,
  SplitterPanelProps,
  SplitterProps,
  SplitterSlotProps,
  SplitterSlots,
} from './index';

// Compile-only guard: if any public type is removed or renamed, this file fails `tsc`.
// Vitest does not type-check, so run the type check explicitly (see plan.md, 12.4).
type Assert<T extends true> = T;
type IsEqual<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
  ? true
  : false;

export type PublicTypeChecks = [
  Assert<IsEqual<PanelSize, Size>>,
  Assert<IsEqual<Size, number | `${number}%`>>,
  Assert<SplitterHandle extends object ? true : false>,
  Assert<SplitterPanelProps extends object ? true : false>,
  Assert<SplitterProps extends object ? true : false>,
  Assert<SplitterSlotProps extends object ? true : false>,
  Assert<SplitterSlots extends object ? true : false>,
  Assert<SplitterClassKey extends string ? true : false>,
];

// Referencing the generic type is enough to fail compilation if it is removed.
export type ThemeOverrides = MuiSplitterComponentsOverrides<Theme>;

describe('public API', () => {
  it('exports the runtime values', () => {
    expect(Splitter).toBeDefined();
    expect(SplitterPanel).toBeDefined();
    expect(typeof useSplitter).toBe('function');
  });

  it('accepts pixel and percentage sizes', () => {
    const pixels: Size = 200;
    const percentage: Size = '50%';
    const legacy: PanelSize = percentage;
    expect([pixels, percentage, legacy]).toHaveLength(3);
  });
});
