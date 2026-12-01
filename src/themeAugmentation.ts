import type { ComponentsOverrides } from '@mui/material/styles';
import type { SplitterProps } from './Splitter';

export type SplitterClassKey =
  | 'root'
  | 'panel'
  | 'divider'
  | 'handle'
  | 'collapseButton';

declare module '@mui/material/styles' {
  interface ComponentsPropsList {
    MuiSplitter: SplitterProps;
  }

  interface ComponentNameToClassKey {
    MuiSplitter: SplitterClassKey;
  }

  interface Components<Theme = unknown> {
    MuiSplitter?: {
      defaultProps?: Partial<SplitterProps>;
      styleOverrides?: ComponentsOverrides<Theme>['MuiSplitter'];
      variants?: Array<{
        props: Partial<SplitterProps>;
        style: object;
      }>;
    };
  }
}

export type MuiSplitterComponentsOverrides<Theme> = ComponentsOverrides<Theme>['MuiSplitter'];
