# react-splitter-pro: Action Plan

Starting-point brief for a coding session. Read it fully, then confirm the open questions at the bottom before writing code.

## 1. Goal

Build `react-splitter-pro`, an open-source, MUI-native resizable panels component: a container with two or more panes separated by draggable dividers (think editor / terminal / sidebar in an IDE).

Why it exists: Material UI has no splitter. Ant Design ships `Splitter`, and most MUI apps use react-resizable-panels, Allotment or similar libraries that do not follow the MUI theme. Strong alternatives exist, so the pitch is not "nobody has this". The pitch is:

- MUI-native: theme tokens, `sx`, slots, dark mode, RTL.
- Best-in-class accessibility: full keyboard support and screen-reader semantics per the WAI-ARIA window splitter pattern.
- Polished, predictable behavior: touch support, min/max/collapse, nested layouts, persisted layouts, SSR-safe.

Secondary goal: visibility for the Evaficy component library (npm, GitHub, Storybook at components.evaficy.com), alongside `react-tour-pro`. Docs and demos matter as much as the code.

## 2. Non-goals (v1)

- No dock/tab layout manager (drag panels between areas, floating windows). That is a different product.
- No grid layouts or 2D (cross) resizing.
- No dependency on react-resizable-panels, Allotment, react-split-pane or similar. Study them for API ideas and edge cases only.
- No React Native support.

## 3. Constraints and stack

- React + TypeScript (strict), Material UI. Check the current stable MUI major and the version used in the existing component repo; declare `@mui/material` and `react` as peer dependencies with a sensible range.
- Storybook for demos and docs (same setup as `react-tour-pro` if possible, so tooling is shared).
- Library build: ESM + CJS + types. Reuse the build tooling from `react-tour-pro` (tsup or Vite library mode).
- Tests: Vitest or Jest + React Testing Library for logic; one Playwright or WebdriverIO e2e suite for real pointer and keyboard dragging.
- SSR-safe (no `window`/`document` access during render; Next.js compatible; avoid layout flash on first paint).

## 4. Proposed public API

Compound component API following MUI conventions (`slots`, `slotProps`, `sx`, theme `components` overrides). Treat this as a draft the session may refine, but keep the shape.

```tsx
<Splitter orientation="horizontal" persistKey="editor-layout">
  <Splitter.Panel id="sidebar" defaultSize="30%" minSize={200} collapsible>
    Sidebar
  </Splitter.Panel>
  <Splitter.Panel id="content">Content</Splitter.Panel>
  <Splitter.Panel id="details" defaultSize="25%" minSize={150} maxSize="40%">
    Details
  </Splitter.Panel>
</Splitter>
```

```ts
type Size = number | `${number}%`;   // px or percentage

interface SplitterProps {
  orientation?: 'horizontal' | 'vertical';        // default 'horizontal'
  /** Controlled sizes (one entry per panel, same order). */
  sizes?: Size[];
  onSizesChange?: (sizes: number[]) => void;      // percentages, sums to 100
  onResizeStart?: () => void;
  onResizeEnd?: (sizes: number[]) => void;
  /** Persist layout in localStorage under this key (opt-in, guarded with try/catch). */
  persistKey?: string;
  /** Pixel size of the invisible hit area around the divider. */
  handleHitArea?: number;                          // default 8
  /** Live resize while dragging, or show a ghost line and apply on release. */
  resizeMode?: 'live' | 'deferred';                // default 'live'
  /** Step size in px for arrow keys (Shift = larger step). */
  keyboardStep?: number;                           // default 10
  disabled?: boolean;
  slots?: { root?; panel?; divider?; handle?; collapseButton? };
  slotProps?: { /* matching props per slot */ };
  sx?: SxProps<Theme>;
}

interface PanelProps {
  id: string;                                      // stable id for persistence and a11y
  defaultSize?: Size;
  minSize?: Size;
  maxSize?: Size;
  collapsible?: boolean;
  collapsedSize?: Size;                            // default 0
  defaultCollapsed?: boolean;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  resizable?: boolean;                             // default true
}
```

Also ship:

- `useSplitter()` / panel ref API for imperative control: `setSizes()`, `collapse(id)`, `expand(id)`, `reset()`.
- Theme integration: `MuiSplitter` in `theme.components` (`defaultProps`, `styleOverrides`) with TypeScript module augmentation, following MUI's documented pattern.

## 5. Architecture notes

- **Layout:** CSS flexbox on the container; panel sizes stored as percentages that sum to 100 and applied as `flex-basis`/`flex-grow`. Keep layout in CSS where possible so SSR output is correct before hydration.
- **Dragging:** Pointer Events on the divider with `setPointerCapture` so dragging keeps working when the cursor leaves it; handle mouse, touch and pen with one code path. Set `touch-action` appropriately, and disable text selection and iframe pointer interception while dragging (iframes inside panes are a classic bug).
- **Resize algorithm:** moving a divider redistributes space between its two adjacent panels, clamped by each panel's min/max. Decide and document behavior when constraints conflict, and what happens when the container itself shrinks below the sum of min sizes.
- **Container resizing:** observe the container with `ResizeObserver` and keep proportions (percentages) while honoring pixel min/max.
- **Pixel vs percentage:** support both `Size` formats; convert to a single internal model (suggest percentages) and test the conversion carefully.
- **Collapse/expand:** collapse to `collapsedSize`, remember the previous size to restore, and animate with a CSS transition that is disabled while dragging and when `prefers-reduced-motion` is set.
- **Nested splitters:** must work with inner splitters inside panels (independent pointer capture and keyboard handling).
- **Persistence:** serialize sizes and collapsed state keyed by `persistKey` plus panel ids; validate on load (panel set changed, invalid values) and fall back to defaults. Read after mount to avoid hydration mismatch.
- **Re-render performance:** during drag, avoid re-rendering panel children on every pointer move (update sizes via refs/CSS variables, commit to React state on end, or memoize children). Include a stress story with a heavy child.
- **RTL and orientation:** mirror correctly in `theme.direction = 'rtl'`; vertical orientation uses up/down arrows.

## 6. Accessibility requirements (acceptance criteria)

Follow the WAI-ARIA Authoring Practices "Window Splitter" pattern.

- Each divider has `role="separator"` with `aria-orientation`, `aria-valuenow`, `aria-valuemin`, `aria-valuemax`, `aria-controls` (the primary panel id) and an accessible name (`aria-label` or `aria-labelledby`, customizable).
- Dividers are focusable (`tabIndex=0`) with a visible, theme-aware focus ring.
- Keyboard: Arrow keys resize (by `keyboardStep`, Shift for larger steps), Home/End move to min/max, Enter (or a dedicated key) toggles collapse for collapsible panels, and the direction respects RTL.
- Resize and collapse state changes are exposed through updated ARIA values; optionally add a polite live region announcement.
- Touch targets meet minimum size via `handleHitArea`, without making the visible handle ugly.
- Color contrast of the handle and focus ring meets WCAG AA in light and dark modes.
- Test manually with at least one screen reader (VoiceOver or NVDA) and record the results in the docs.

## 7. Milestones

Time budget is roughly 5-10 hours per week. Each milestone is a shippable increment with a merged PR.

| # | Milestone | Est. hours | Done when |
|---|-----------|-----------|-----------|
| 0 | Repo setup: package scaffold, TS strict, lint, Storybook, CI (reuse react-tour-pro tooling) | 2-3 | Empty `Splitter` renders in Storybook, CI is green |
| 1 | Layout core: two panels, flex layout, percentage model, horizontal/vertical | 5-6 | Static layout correct, SSR output verified |
| 2 | Dragging: pointer events, pointer capture, min/max clamping, N panels | 6-8 | Mouse and touch resizing works in a story |
| 3 | Container resize handling, pixel + percentage sizes, constraint conflicts | 5-6 | Window resize keeps layout sane, tested edge cases |
| 4 | Keyboard and ARIA per section 6, focus styles | 6-8 | Section 6 checklist passes for resizing |
| 5 | Collapse/expand (button, double-click, keyboard), animation, reduced motion | 4-6 | Collapsible panel story and tests |
| 6 | Controlled/uncontrolled sizes, callbacks, imperative API | 4-5 | Controlled demo works with external state |
| 7 | Persistence (`persistKey`) with validation and hydration safety | 3-4 | Layout survives reload, bad data handled |
| 8 | Theming: slots, slotProps, theme overrides, dark mode, RTL, TS augmentation | 4-6 | Custom-themed, dark and RTL stories |
| 9 | Performance pass: avoid child re-renders during drag, iframe handling, stress story | 3-5 | Heavy-child story stays smooth |
| 10 | Tests: unit tests for sizing logic, e2e for pointer and keyboard | 6-8 | CI runs all tests, sizing math well covered |
| 11 | Docs and demos: Storybook docs, API table, "IDE layout" demo with test list / test detail / run logs, comparison with Ant `Splitter` and react-resizable-panels | 5-6 | Docs reviewed and published |
| 12 | Publish: npm `react-splitter-pro`, README with GIF, semver 0.x, changelog, MIT license | 2-3 | Installable from npm in a fresh Vite app |

Rough total: 55-75 hours, so about 8-12 weeks at the stated pace.

## 8. Quality checklist before v0.1

- [ ] Works in a fresh Vite + MUI app and a Next.js (App Router) app, with no hydration warnings
- [ ] No console warnings in React StrictMode
- [ ] Dragging works with a mouse, touch (real device or emulation) and a stylus/pen
- [ ] Panels containing iframes, scrollable content and nested splitters behave correctly
- [ ] All public props documented with JSDoc and shown in Storybook controls
- [ ] Bundle size reported (target: small, no heavy dependencies)
- [ ] README: install, minimal example, API, accessibility notes, known limitations
- [ ] Keyboard-only and screen-reader pass documented

## 9. Distribution (after v0.1)

The component alone will not create visibility. Plan time for:

- A launch post: "I built an accessible, MUI-native splitter" with a live demo, the accessibility details, and honest trade-offs versus existing libraries.
- Cross-link with `react-tour-pro` (a combined demo app: IDE-style layout with a guided tour) and use both in Evaficy Smart Test as a real case study.
- Answer existing questions asking for an MUI splitter or resizable panels (GitHub discussions, Stack Overflow) and link where relevant. Contribute context; do not spam.
- Check early signals for `react-tour-pro` (downloads, stars, issues) to decide how much effort to put into distribution versus more components.

## 10. Open questions to settle first

1. Which MUI major version is the repo on, and which versions should be supported?
2. Same repo and Storybook as `react-tour-pro`, or a standalone repo?
3. Internal sizing model: percentages only, or track pixels for panels with pixel constraints? Prototype and choose.
4. Resize mode: ship `live` only in v0.1, or also `deferred`?
5. Compound API (`Splitter.Panel`) versus a `panels` prop array? Compound is the draft; confirm it works well with persistence and dynamic panels (conditionally rendered panels).
6. Behavior when a panel is added or removed at runtime: redistribute proportionally, or reset?

## 11. References to study (API and behavior ideas only)

- Ant Design `Splitter`
- react-resizable-panels (shadcn Resizable), Allotment, react-split-pane
- WAI-ARIA Authoring Practices: Window Splitter pattern
- MUI docs: theme components and module augmentation, the `slots`/`slotProps` pattern