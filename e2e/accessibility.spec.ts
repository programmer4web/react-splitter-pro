import { expect, test } from '@playwright/test';

// Runs in the browser: returns the WCAG contrast ratio of the focus outline against
// the nearest ancestor with an opaque background (white if none).
function measureFocusRingContrast(el: HTMLElement): number {
  const parse = (value: string): [number, number, number, number] => {
    const parts = (value.match(/[\d.]+/g) ?? []).map(Number);
    return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, parts.length > 3 ? parts[3] : 1];
  };
  const luminance = ([r, g, b]: number[]) => {
    const channel = (value: number) => {
      const c = value / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  };

  let background: [number, number, number, number] = [255, 255, 255, 1];
  for (let node: HTMLElement | null = el.parentElement; node; node = node.parentElement) {
    const color = parse(getComputedStyle(node).backgroundColor);
    if (color[3] > 0) {
      background = color;
      break;
    }
  }

  const outline = parse(getComputedStyle(el).outlineColor);
  const a = luminance(outline);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const readValue = async (locator: import('@playwright/test').Locator) =>
  Number(await locator.getAttribute('aria-valuenow'));

test('exposes separator ARIA semantics for both orientations', async ({ page }) => {
  await page.goto('/');
  const horizontal = page.locator('#horizontal-e2e [data-splitter-divider]');
  const vertical = page.locator('#vertical-e2e [data-splitter-divider]');

  await expect(horizontal).toHaveAttribute('role', 'separator');
  await expect(horizontal).toHaveAttribute('aria-orientation', 'vertical');
  await expect(horizontal).toHaveAttribute('aria-controls', 'left');
  await expect(horizontal).toHaveAttribute('aria-label', 'Resize left and right');
  await expect(horizontal).toHaveAttribute('aria-valuemin', '20');
  await expect(horizontal).toHaveAttribute('aria-valuemax', '60');

  await expect(vertical).toHaveAttribute('aria-orientation', 'horizontal');
  await expect(vertical).toHaveAttribute('aria-valuemin', '20');
  await expect(vertical).toHaveAttribute('aria-valuemax', '60');
});

test('Shift+Arrow moves the divider five times farther than Arrow', async ({ page }) => {
  await page.goto('/');
  const divider = page.locator('#horizontal-e2e [data-splitter-divider]');
  await divider.focus();

  const start = await readValue(divider);
  await page.keyboard.press('ArrowRight');
  const afterArrow = await readValue(divider);
  expect(afterArrow - start).toBeCloseTo(1.25, 1);

  await page.keyboard.press('Shift+ArrowRight');
  const afterShift = await readValue(divider);
  expect(afterShift - afterArrow).toBeCloseTo(6.25, 0);
});

test('Enter toggles collapse and restores the previous size', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#collapse-e2e');
  await section.scrollIntoViewIfNeeded();
  const divider = section.locator('[data-splitter-divider]');
  await divider.focus();

  const before = await readValue(divider);
  await page.keyboard.press('Enter');
  await expect.poll(() => readValue(divider)).not.toBe(before);

  await page.keyboard.press('Enter');
  await expect.poll(() => readValue(divider)).toBe(before);
});

test('vertical dividers respond to Up and Down, not Left and Right', async ({ page }) => {
  await page.goto('/');
  const divider = page.locator('#vertical-e2e [data-splitter-divider]');
  await divider.focus();

  const start = await readValue(divider);
  await page.keyboard.press('ArrowRight');
  await expect(divider).toHaveAttribute('aria-valuenow', String(start));

  await page.keyboard.press('ArrowDown');
  const afterDown = await readValue(divider);
  expect(afterDown).toBeGreaterThan(start);

  await page.keyboard.press('ArrowUp');
  await expect(divider).toHaveAttribute('aria-valuenow', String(start));
});

test('RTL reverses horizontal arrow direction', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#rtl-e2e');
  await section.scrollIntoViewIfNeeded();
  const divider = section.locator('[data-splitter-divider]');
  await divider.focus();

  const start = await readValue(divider);
  await page.keyboard.press('ArrowRight');
  expect(await readValue(divider)).toBeCloseTo(start - 1.25, 1);
});

test('dark theme keeps keyboard resizing working', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#dark-e2e');
  await section.scrollIntoViewIfNeeded();
  const divider = section.locator('[data-splitter-divider]');
  await divider.focus();

  const start = await readValue(divider);
  await page.keyboard.press('ArrowRight');
  expect(await readValue(divider)).toBeCloseTo(start + 1.25, 1);
});

test('dark theme changes the divider border color', async ({ page }) => {
  await page.goto('/');
  const borderColor = (sectionId: string) =>
    page.locator(`#${sectionId} [data-splitter-divider]`).evaluate(
      (el) => getComputedStyle(el as HTMLElement).borderLeftColor,
    );

  const light = await borderColor('horizontal-e2e');
  const dark = await borderColor('dark-e2e');
  expect(dark).not.toBe(light);
});

test('focused divider shows a visible focus indicator', async ({ page }) => {
  await page.goto('/');
  const divider = page.locator('#horizontal-e2e [data-splitter-divider]');
  await page.keyboard.press('Tab');
  await divider.focus();
  await page.keyboard.press('ArrowRight');

  const outline = await divider.evaluate((el) => {
    const style = getComputedStyle(el);
    return { style: style.outlineStyle, width: style.outlineWidth };
  });
  expect(outline.style).not.toBe('none');
  expect(parseFloat(outline.width)).toBeGreaterThan(0);
});

test('focus ring meets the 3:1 non-text contrast ratio against its background', async ({ page }) => {
  await page.goto('/');
  const divider = page.locator('#horizontal-e2e [data-splitter-divider]');
  await divider.focus();
  await page.keyboard.press('ArrowRight');

  const contrast = await divider.evaluate(measureFocusRingContrast);
  expect(contrast).toBeGreaterThanOrEqual(3);
});

test('contrast check fails when the focus ring is white on white', async ({ page }) => {
  await page.goto('/');
  await page.addStyleTag({
    content: '[data-splitter-divider] { outline: 2px solid #ffffff !important; }',
  });
  const divider = page.locator('#horizontal-e2e [data-splitter-divider]');
  await divider.focus();
  await page.keyboard.press('ArrowRight');

  const contrast = await divider.evaluate(measureFocusRingContrast);
  expect(contrast).toBeLessThan(3);
});
