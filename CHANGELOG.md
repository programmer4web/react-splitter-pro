# Changelog

## 1.0.0

- Stable release. Public API frozen as documented in `plan.md` section 12.4.
- Changes since 0.1.3: none to the public API. Release checks: unit tests, typecheck, build, Playwright (Chromium), package contents, Storybook build, consumer install, and manual browser checks of the 1.0.0-rc.1 in Vite and Next.js.

## 1.0.0-rc.1

- Release candidate for 1.0.0. Public API is frozen as documented in `plan.md` section 12.4.
- No API changes since 0.1.3. Release-candidate checks: unit tests, typecheck, build, Playwright (Chromium), package contents, Storybook build, and consumer install.

## 0.1.3

- **Added:** collapse button for each collapsible panel, with `aria-expanded`, `aria-controls`, and a label. It is rendered only when the splitter has at least two panels.
- **Added:** `collapseButton` slot, typed as `ButtonHTMLAttributes<HTMLButtonElement>` in `slotProps`.
- **Breaking:** `SplitterSlots` no longer accepts `handle`. It was never rendered.
- **Breaking:** `SplitterSlotProps` is typed per slot as `HTMLAttributes<HTMLDivElement>` for `root`, `panel`, and `divider`. The previous `Record<string, unknown>` accepted any key. `sx` is not supported in `slotProps`.
- `slotProps` are now type-checked without `as object` casts.

## 0.1.1

- Added npm package metadata: keywords, repository, bugs, homepage, package scripts, and changelog
- Updated package release preparation metadata

## 0.1.0

- Initial MUI-native resizable panels package
- Horizontal and vertical layouts
- Pointer, touch, pen, and keyboard resizing
- Pixel and percentage sizes with constraints
- Collapse/expand support
- Controlled and uncontrolled state
- Imperative API and persistence
- MUI theming, slots, dark mode, and RTL
- Nested splitters and iframe drag protection
- Unit, Storybook, and Playwright coverage
