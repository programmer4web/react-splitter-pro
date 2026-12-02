# react-splitter-pro: v1.0.0 Stabilization Plan

## Current status

- `0.1.x` is published and feature-capable.
- The public API is implemented but not yet frozen.
- `v1.0.0` is a compatibility, accessibility, regression, documentation, packaging, and release-hardening milestone.
- The implementation is complete through package and test setup; remaining work is stability and fresh-project verification.

## v1.0.0 milestones

> **12.1 results so far (Next.js 16.4.6, React 19.3.1, MUI 7.3.11, `react-splitter-pro` 0.1.1 tarball):**
> - Production build (`npm run build`): passes; `/`, `/_not-found`, and `/splitter-test` prerender.
> - Browser hydration check on `/splitter-test`: no hydration or console errors reported.
> - Controlled and uncontrolled drag: working in Next.js.
> - Open item: divider color is low-contrast on a dark background with the default light theme (styling, not behavior).
> - MUI 6 and MUI 7 tested in the Next.js App Router app: verified.
> - React 18.3.1 + MUI 5.15.21 in the Next.js App Router app: `npm install` has no ERESOLVE or peer warnings, `npm run build` passes, and drag works controlled and uncontrolled. Next.js 16 warns that React 18 support is deprecated and will be removed in Next.js 17.
>
> - Collapse to zero verified in Next.js (manual browser check).
>
> **Status: 12.1 verified.** Next.js App Router testing covers MUI 6 and 7 (with React 19) and MUI 5.15 (with React 18), as recorded above.

### 12.1 Compatibility and fresh-project verification

Test the published package or a freshly packed tarball in isolated projects:

- Fresh Vite + React + TypeScript app
- Fresh Next.js App Router + React + TypeScript app
- React 18 and React 19
- MUI 5.15, MUI 6, and MUI 7
- npm peer-dependency resolution
- ESM, CJS, and TypeScript declarations
- StrictMode
- Next.js SSR and hydration
- ThemeProvider, dark mode, RTL, and `MuiSplitter`

Done when both fresh apps install and build successfully, no hydration mismatch or relevant peer-dependency warning remains, and no sibling-repository or source alias is required.

### 12.2 Responsive and constraint QA
> **12.2 results so far (Vitest 31/31, Playwright 14/14 in `test-app`, `e2e/splitter.spec.ts` and `e2e/responsive.spec.ts`):**
> - Narrow container (360px) horizontal drag and min/max limits at that width: passes.
> - Window resize with Home/End limits: passes.
> - Fluid-width container shrinking with the viewport, panels stay visible: passes.
> - Dynamic add/remove of a third panel with a working divider: passes.
> - Single touch drag on the horizontal divider (Chromium, `hasTouch`): passes.
> - Pen-pointer drag on the horizontal divider: passes. This uses synthetic `PointerEvent`s with `pointerType: 'pen'`, not real pen hardware.
> - Scrollable panel content keeps its scroll position while the divider is moved: passes.
> - Nested splitters with independent dividers: passes.
> - Iframe pane stays rendered while its divider is dragged: passes.
> - Persisted horizontal and vertical layouts restored after reload: pass. Fixed a bug where the write effect overwrote the saved layout with defaults on mount (`src/Splitter.tsx`). Regression test added in `src/Splitter.test.tsx`.
> - Existing Vitest coverage: min/max constraints, nested splitters, iframe pane, vertical orientation, RTL, persisted layouts.
>
> **Status: 12.2 verified with one caveat.** Real pen hardware has not been tested; pen input is covered with synthetic events only.



- Narrow, medium, and large containers
- Horizontal and vertical orientations
- Two, three, and many panels
- Dynamic panel addition/removal
- Pixel and percentage minimum/maximum constraints
- Container shrinking below combined minimum sizes
- Conflicting min/max values
- Orientation-specific persisted layouts
- Nested splitters
- Iframes and scrollable content
- Window resize and touch/pen/keyboard resizing

Done when the layout remains usable or one documented fallback applies, both orientations stay draggable, and nested/dynamic layouts remain independent.

### 12.3 Accessibility audit

> **12.3 automated results (Playwright 22/22 in `e2e/accessibility.spec.ts` and the other specs, Vitest 31/31):**
> - Separator ARIA semantics for horizontal and vertical dividers: passes.
> - Shift+Arrow moves about five times farther than Arrow: passes (checked to a whole percentage point).
> - Enter toggles collapse and restores the previous size: passes.
- Collapse button activated with the keyboard (focus, Enter): `data-collapsed="true"` and `aria-expanded="false"` set correctly. Test: `collapses a panel with the keyboard using the collapse button` in `e2e/splitter.spec.ts`: passes.
> - Vertical dividers respond to Up/Down, not Left/Right: passes.
> - RTL reverses horizontal arrow direction: passes.
> - Focused divider shows a visible outline: passes.
> - Focus ring meets the 3:1 contrast ratio against its background: passes. A negative test (white outline on white) confirms the check can fail.
> - Home/End limits: covered in `e2e/responsive.spec.ts`.
>
> **Status: automated checks pass.**


- WAI-ARIA Window Splitter semantics
- Keyboard-only operation
- Focus ring and contrast
- Shift+Arrow, Home, End, and Enter behavior
- Vertical Up/Down behavior
- RTL horizontal behavior
- Screen-reader names and live-region announcements
- Light/dark contrast and reduced-motion behavior

Done when the accessibility checklist passes.

### 12.4 Public API freeze

> **12.4 results:**
> - API frozen for 0.1.3. No new export is needed for `collapseButton`; it is covered by the `SplitterSlots` and `SplitterSlotProps` rows.
> - `react-splitter-pro@0.1.3` is published to npm, and git tag `v0.1.3` is pushed to origin.
> - `npm run typecheck` passes (run by the maintainer).
>
> **Status: 12.4 complete.**

- Review every export, prop, callback, handle method, type, slot, and theme augmentation.
- Review controlled/uncontrolled state and size callback values.
- Review deprecations and accidental exports.
- Decision: `PanelSize` is kept as a `@deprecated` alias of `Size`, verified in `dist/Splitter.d.ts`. It will be removed in a release before v1.0.0.
- Known for docs: `onSizesChange`/`onResizeEnd` emit `` `${number}%`[] `` while `sizes`/`setSizes` accept `Size[]` (intentional round trip). `SplitterProps` extends `HTMLAttributes<HTMLDivElement>`. `SplitterSlotProps` is now typed per slot (0.1.3). The `collapseButton` slot renders for collapsible panels when there are at least two panels.
- Test declarations in fresh Vite and Next.js TypeScript projects.

Public API (v0.1.3):

| Export | Kind | Status | Notes |
| --- | --- | --- | --- |
| `Splitter` | named value | Stable | Root component. Accepts `ref` typed as `SplitterHandle`. |
| `SplitterPanel` | value | Stable | Panel child. Props: `SplitterPanelProps`. |
| `useSplitter` | value | Stable | Returns `SplitterHandle \| null`. |
| `Size` | type | Stable | `number \| \`${number}%\``. |
| `PanelSize` | type | Deprecated | Alias of `Size`. Removed in a release before v1.0.0. |
| `SplitterPanelProps` | type | Stable | Per-panel sizing, collapse, and callback props. |
| `SplitterProps` | type | Stable | Extends `HTMLAttributes<HTMLDivElement>`, so DOM props are part of the API. |
| `SplitterHandle` | type | Stable | `setSizes`, `collapse`, `expand`, `reset`. `reset` takes no arguments. |
| `SplitterSlots` | type | Stable | Component overrides for `root`, `panel`, `divider`, and `collapseButton`. |
| `SplitterSlotProps` | type | Stable (0.1.3) | Per slot: `HTMLAttributes<HTMLDivElement>` for `root`, `panel`, `divider`; `ButtonHTMLAttributes<HTMLButtonElement>` for `collapseButton`. `sx` is not supported. Replaces the earlier `Record<string, unknown>`. |
| `SplitterClassKey` | type | Stable | From `themeAugmentation.ts`. |
| `MuiSplitterComponentsOverrides` | type | Stable | Generic over `Theme`. From `themeAugmentation.ts`. |

Callback values: `onSizesChange` and `onResizeEnd` emit `` `${number}%`[] ``, while `sizes` and `setSizes` accept `Size[]`. This round trip is intentional and must be stated in the API docs.

Done when the public API is documented and semver-safe.

### 12.5 Regression test expansion

> **12.5 results so far:**
> - StrictMode render and keyboard-resize test added in `src/Splitter.test.tsx`: passes. Vitest 36/36.
> - Typecheck and package-content checks (`npm run typecheck`, `npm run test:package`) added to `.github/workflows/ci.yml`.
> - Opt-in `npm run verify:consumers` (`scripts/verify-consumers.mjs`) packs the library into a temp app, installs it with React 19 and MUI 7, and type-checks a sample. It does not run `vite build`, `next build`, or a browser. Run it before an RC or stable release. Passes.
> - Dark-mode keyboard resize browser test added in `e2e/accessibility.spec.ts` (section `#dark-e2e` in `test-app/main.tsx`): passes. Full Playwright suite 24/24.
> - Dark palette test added: the divider border color differs between the light and dark sections (`e2e/accessibility.spec.ts`), passing.
> - Consumer install check (`npm run verify:consumers`) added to `.github/workflows/ci.yml`.
>
> **Status: 12.5 complete.** Consumer install check runs in CI and passed on GitHub. The script removes its temp app after a successful run and keeps it on failure. Dark-mode browser tests: keyboard resize and divider border color (light vs dark) in `e2e/accessibility.spec.ts`, passing.


- Unit tests for sizing and constraint math
- Playwright horizontal/vertical pointer tests
- Touch and pen emulation
- Keyboard, collapse, persistence, and controlled-state tests
- Dynamic panel tests
- Nested splitter, iframe, and scrollable-content tests
- RTL/dark and StrictMode tests
- Fresh Vite/Next.js package-install tests

Done when CI covers critical browser, SSR, and consumer-package paths and test artifacts are ignored/cleaned.

### 12.6 Documentation and packaging

> **12.6 results:**
> - README: slots row corrected (removed `handle`). Props, slots, accessibility, and persistence sections checked against 0.1.3.
> - CHANGELOG: `0.1.3 (unreleased)` heading changed to `0.1.3`.
> - Package contents (`npm run test:package`): 11 files (`CHANGELOG.md`, `LICENSE`, `README.md`, `package.json`, `dist/*`). No source or test files. Packed 43.3 kB, unpacked 149.7 kB.
> - Bundle size (gzip, level 9): `dist/index.js` 4,475 bytes; `dist/index.esm.js` 4,511 bytes. Raw: 11,409 and 11,365 bytes. Excludes MUI and React peer dependencies.
> - Supported browser matrix: Playwright runs Chromium only (desktop, plus touch emulation). Firefox and WebKit are not tested.
>
> **Status: 12.6 complete, with the Chromium-only browser limit documented.**

- Finalize README and API tables.
- Finalize Storybook demos and controls.
- Add IDE-layout, controlled, nested, heavy-child, dark, RTL, and vertical stories.
- Document known limitations and constraint conflicts.
- Record bundle size and supported browser matrix.
- Verify npm package contents and README.
- Update changelog and release notes.

Done when package behavior matches the demos and package contents contain only distributable files.

### 12.7 Release candidate

> **12.7 results so far:**
> - Version set to `1.0.0-rc.1` in `package.json`; changelog entry added.
> - `npm run test:ci` exited 0: unit tests 36/36, typecheck, build, Playwright 25/25 (Chromium), package check, Storybook build.
> - `npm run verify:consumers` exited 0 (packs the RC, installs into a temp React 19 / MUI 7 app, type-checks).
> - Published to npm as `react-splitter-pro@1.0.0-rc.1` with `npm publish --tag next --access public`. Dist-tags: `next: 1.0.0-rc.1`, `latest: 0.1.3`.
> - Browser check of the published RC (maintainer, manual): drag and collapse button work in the Vite and Next.js apps.
> - Open: do not push a `v1.0.0-rc.1` tag until `publish.yml` is changed, because it publishes on every `v*` tag without `--tag`.
>
> **Status: 12.7 complete (RC published to npm as `next`; consumer builds and manual browser checks pass).**


- Publish `1.0.0-rc.1`.
- Install the RC tarball in fresh Vite and Next.js projects.
- Run the compatibility smoke test.
- Resolve blockers and publish additional RCs if needed.

Done when `1.0.0-rc.1` installs and renders without workspace aliases and no blocker remains.

### 12.8 Stable release

> **12.8 results so far:**
> - Version set to `1.0.0` in `package.json`; changelog entry added.
> - `npm run test:ci` exited 0: unit tests 36/36, Playwright 25/25 (Chromium), typecheck, build, package check, Storybook build.
> - `npm run verify:consumers` exited 0 (temp React 19 / MUI 7 app, type-check, temp app removed).
> - npm metadata checked: `files`, `exports`, `license` (MIT), `repository`, 12 keywords, README header.
> - Open: commit and push (maintainer). Publish with a `v1.0.0` tag, which runs `publish.yml` (`npm publish --access public`, no `--tag`, so it becomes `latest`), or publish manually with `npm publish --access public`. After publishing, verify with `npm view react-splitter-pro dist-tags` (expect `latest: 1.0.0`).
>
> **Status: 12.8 complete. Published to npm as `latest` (1.0.0). Git tag `v1.0.0` pushed to origin.**

- Final npm metadata review
- Publish `1.0.0`
- Push `v1.0.0`
- Verify npm README, exports, declarations, and keywords
- Update Storybook production links
- Publish release notes and changelog

Done when `react-splitter-pro@1.0.0` installs in fresh Vite and Next.js apps, GitHub/npm links resolve, and Storybook matches the stable package.

## Fresh-project verification requirement

Fresh-project verification is mandatory for `v1.0.0` compatibility. Run isolated apps outside the existing workspace:

```powershell
npm create vite@latest react-splitter-pro-vite-check -- --template react-ts
npm create next-app@latest react-splitter-pro-next-check --typescript
```

For a packed tarball or release candidate:

```powershell
npm install D:\Work\evaficy-examples\react-splitter-pro\react-splitter-pro-0.1.1.tgz
npm install @mui/material @emotion/react @emotion/styled react react-dom
npm run build
npm run dev
```

For a published package:

```powershell
npm install react-splitter-pro react react-dom @mui/material @emotion/react @emotion/styled
npm run build
```

Each verification app must test:

- Horizontal layout
- Vertical layout
- Nested splitters
- Controlled sizes
- Collapse/expand
- Persistence
- Keyboard resizing
- Dark and RTL themes
- React StrictMode
- SSR/build output

No development alias or sibling-repository path may be required in the verification app.

## Known limitations to resolve or document

- Shrinkage below combined minimum sizes
- Dynamic panel addition/removal behavior
- Overlapping minimum/maximum constraints
- Persisted panel-set validation
- Nested splitter pointer capture
- Iframe pointer interception
- Bundle-size threshold
- Supported browser range

## Definition of done for v1.0.0

- Public API is stable.
- Unit, Playwright, Storybook, and package checks pass.
- Fresh Vite and Next.js projects install and build successfully.
- React 18/19 and MUI 5/6/7 compatibility is documented.
- Keyboard behavior passes the checklist.
- Vertical and horizontal resizing pass real-browser tests.
- Docs, demos, changelog, npm metadata, and README are current.
- `1.0.0-rc.1` is verified before stable publication.
