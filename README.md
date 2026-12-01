# react-splitter-pro

An accessible, MUI-native resizable panels component for React.

[Live demos](https://components.evaficy.com) · [Evaficy Smart Test](https://app.evaficy.com) · [GitHub](https://github.com/programmer4web/react-splitter-pro)

> Built by [EVAFICY](https://evaficy.com), a React, TypeScript and Node.js development brand.

## Features

- Horizontal and vertical layouts
- Mouse, touch, pen, and keyboard resizing
- Pixel and percentage panel sizes
- Minimum and maximum constraints
- Collapsible panels
- Controlled and uncontrolled sizing
- Imperative `setSizes`, `collapse`, `expand`, and `reset` controls
- Validated `localStorage` persistence
- MUI theme integration, slots, dark mode, and RTL
- Nested splitters and SSR-safe rendering
- ESM and CommonJS builds with TypeScript declarations

## Installation

```bash
npm install react-splitter-pro @mui/material react react-dom
```

## Quick Start

```tsx
import { Splitter } from 'react-splitter-pro';

<Splitter orientation="horizontal" sx={{ height: 520 }}>
  <Splitter.Panel id="sidebar" defaultSize="25%" minSize={180} collapsible>
    Sidebar
  </Splitter.Panel>
  <Splitter.Panel id="editor" defaultSize="50%" minSize="30%">
    Editor
  </Splitter.Panel>
  <Splitter.Panel id="details" defaultSize="25%" minSize={160} maxSize="40%">
    Details
  </Splitter.Panel>
</Splitter>
```

## Controlled Sizes

```tsx
import { useState } from 'react';
import { Splitter } from 'react-splitter-pro';

const [sizes, setSizes] = useState<(number | `${number}%`)[]>(['30%', '70%']);

<Splitter sizes={sizes} onSizesChange={setSizes}>
  <Splitter.Panel id="navigation">Navigation</Splitter.Panel>
  <Splitter.Panel id="content">Content</Splitter.Panel>
</Splitter>
```

## Imperative Control

```tsx
import { useRef } from 'react';
import { Splitter } from 'react-splitter-pro';
import type { SplitterHandle } from 'react-splitter-pro';

const ref = useRef<SplitterHandle>(null);

<Splitter ref={ref}>
  <Splitter.Panel id="left" collapsible>Left</Splitter.Panel>
  <Splitter.Panel id="right">Right</Splitter.Panel>
</Splitter>

<button onClick={() => ref.current?.collapse('left')}>Collapse</button>
<button onClick={() => ref.current?.expand('left')}>Expand</button>
<button onClick={() => ref.current?.setSizes(['40%', '60%'])}>Set sizes</button>
<button onClick={() => ref.current?.reset()}>Reset</button>
```

`useSplitter()` exposes the same imperative handle through context inside a splitter.

## Persistence

```tsx
<Splitter persistKey="editor-layout">
  <Splitter.Panel id="sidebar" defaultSize="25%">Sidebar</Splitter.Panel>
  <Splitter.Panel id="editor" defaultSize="75%">Editor</Splitter.Panel>
</Splitter>
```

Layouts are stored after mount under an orientation-specific key. Panel IDs, array lengths, size values, totals, and collapsed-state types are validated. Invalid JSON or blocked storage safely falls back to defaults.

**Limitation:** `persistKey` applies only to uncontrolled splitters. When `sizes` is provided, the parent owns the layout, so nothing is written to or restored from `localStorage`. To persist a controlled layout, save the `onSizesChange` value yourself and pass the restored value back as `sizes`.

## Theming and Slots

```tsx
import { createTheme, ThemeProvider } from '@mui/material/styles';

const theme = createTheme({
  direction: 'rtl',
  palette: { mode: 'dark' },
  components: {
    MuiSplitter: { defaultProps: { handleHitArea: 8 } },
  },
});

<ThemeProvider theme={theme}>
  <Splitter
    slots={{ root: 'section', panel: 'article', divider: 'div' }}
    slotProps={{ root: { 'aria-label': 'Resizable workspace' } }}
  />
</ThemeProvider>
```

Slots: `root`, `panel`, `divider`, and `collapseButton`. Collapsible panels render a collapse button with `aria-expanded` and `aria-controls`.

## Splitter Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Layout direction. |
| `sizes` | `Size[]` | — | Controlled panel sizes. |
| `onSizesChange` | `(sizes: `${number}%`[]) => void` | — | Called as sizes change. Values are percentage strings (for example `"61.2%"`) summing to 100, and can be passed back unchanged as `sizes`. |
| `onResizeStart` | `() => void` | — | Called when resizing starts. |
| `onResizeEnd` | `(sizes: `${number}%`[]) => void` | — | Called when resizing ends. Values are percentage strings, like `onSizesChange`. |
| `persistKey` | `string` | — | Opt-in layout persistence key. |
| `handleHitArea` | `number` | `8` | Divider hit area in pixels. |
| `keyboardStep` | `number` | `10` | Arrow-key step in pixels; Shift uses 5x. |
| `disabled` | `boolean` | `false` | Disables pointer and keyboard resizing. |
| `slots` | `SplitterSlots` | — | Custom root, panel, divider, handle, and collapse-button components. |
| `slotProps` | `SplitterSlotProps` | — | Props passed to custom slots. |
| `sx` | `SxProps<Theme>` | — | MUI system styles for the root. |

## Panel Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | required | Stable panel identifier. |
| `defaultSize` | `Size` | — | Initial size in pixels or percentage. |
| `minSize` | `Size` | `0` | Minimum size. |
| `maxSize` | `Size` | — | Maximum size. |
| `collapsible` | `boolean` | `false` | Enables collapse/expand. |
| `collapsedSize` | `Size` | `0` | Size while collapsed. |
| `defaultCollapsed` | `boolean` | `false` | Initial uncontrolled collapsed state. |
| `collapsed` | `boolean` | — | Controlled collapsed state. |
| `onCollapsedChange` | `(collapsed: boolean) => void` | — | Called when collapsed state changes. |

`Size` is `number | `${number}%``. Numbers are pixels; strings with `%` are percentages.

## Accessibility

- Dividers use `role="separator"`.
- Dividers are keyboard focusable.
- `aria-controls`, `aria-orientation`, `aria-valuemin`, `aria-valuemax`, and `aria-valuenow` are updated.
- Arrow keys resize; Shift uses a larger step.
- Home/End move to the configured minimum/maximum.
- Enter toggles a collapsible adjacent panel.
- Resize state is announced through a polite live region.
- RTL horizontal arrows follow theme direction.
- Reduced-motion preferences disable collapse transitions.
- Visible theme-aware focus rings are included.

## SSR

Initial panel layout is calculated from percentages or defaults without browser-only APIs. `ResizeObserver`, `window`, `document`, and `localStorage` access is limited to client effects or guarded helpers.

## Testing

```bash
npm test
npm run build
npm run test:e2e
npm run build-storybook
```

The unit suite covers sizing, constraints, dragging, collapse, persistence, accessibility, RTL, slots, nested splitters, and iframe dragging. Playwright covers real pointer and keyboard behavior in Chromium.

## Comparison

- Compared with React Resizable Panels: MUI-native theme/slots and MUI TypeScript conventions.
- Compared with Allotment: compound panel API, persistence, accessibility, controlled state, and MUI integration.
- Compared with Ant Design Splitter: React/MUI peer dependencies and MUI theme/slot customization.

## Compatibility

- React and React DOM 18 or 19
- MUI Material 5.15, 6, or 7

## Development

```bash
npm ci
npm test
npm run build
npm run storybook
```

## License

MIT License

---

Made by [EVAFICY](https://evaficy.com): custom React and Node.js development, full-stack applications, and [Evaficy Smart Test](https://app.evaficy.com).

More open-source components: [live demos](https://components.evaficy.com) · [GitHub](https://github.com/programmer4web) · [npm](https://www.npmjs.com/~evaficy)

