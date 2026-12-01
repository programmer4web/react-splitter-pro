import { expect, test } from '@playwright/test';

test('keeps a horizontal splitter draggable when the container shrinks', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#horizontal-e2e');
  await section.evaluate((el) => {
    (el as HTMLElement).style.width = '360px';
  });
  const divider = section.locator('[data-splitter-divider]');
  const root = section.locator('[data-orientation="horizontal"]');
  const box = await divider.boundingBox();
  expect(box).not.toBeNull();

  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width / 2 + 30, box!.y + box!.height / 2, { steps: 5 });
  await page.mouse.up();

  await expect(root).not.toHaveAttribute('data-resizing', 'true');
  await expect(divider).toHaveAttribute('aria-valuenow', /^\d+(\.\d+)?$/);
});

test('keeps divider values within constraints after window resize', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const section = page.locator('#horizontal-e2e');
  const divider = section.locator('[data-splitter-divider]');

  await page.setViewportSize({ width: 480, height: 800 });
  await expect(divider).toBeVisible();

  await divider.focus();
  await page.keyboard.press('End');
  await expect(divider).toHaveAttribute('aria-valuenow', '60');
  await page.keyboard.press('Home');
  await expect(divider).toHaveAttribute('aria-valuenow', '20');
});

test('fluid container shrinks with the window and keeps panels usable', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const section = page.locator('#fluid-e2e');
  await section.scrollIntoViewIfNeeded();
  const wideBox = await section.boundingBox();

  await page.setViewportSize({ width: 420, height: 800 });
  const narrowBox = await section.boundingBox();
  expect(narrowBox!.width).toBeLessThan(wideBox!.width);

  const divider = section.locator('[data-splitter-divider]');
  await expect(divider).toBeVisible();
  const left = section.locator('#fluid-left');
  const right = section.locator('#fluid-right');
  await expect(left).toBeVisible();
  await expect(right).toBeVisible();
});

test('adds and removes a panel dynamically with a working divider', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#fluid-e2e');
  await section.scrollIntoViewIfNeeded();
  const toggle = page.getByRole('button', { name: 'Toggle third panel' });
  const dividers = section.locator('[data-splitter-divider]');

  await expect(dividers).toHaveCount(1);
  await toggle.click();
  await expect(dividers).toHaveCount(2);
  await expect(section.locator('#fluid-third')).toBeVisible();

  await toggle.click();
  await expect(dividers).toHaveCount(1);
  await expect(section.locator('#fluid-third')).toHaveCount(0);

  const divider = dividers.first();
  const before = await divider.getAttribute('aria-valuenow');
  await divider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(divider).not.toHaveAttribute('aria-valuenow', before!);
});

test('restores a persisted horizontal layout after reload', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#persist-e2e');
  await section.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.localStorage.removeItem('e2e-persist:horizontal'));
  await page.reload();

  const divider = section.locator('[data-splitter-divider]');
  await divider.focus();
  await page.keyboard.press('End');
  await expect(divider).toHaveAttribute('aria-valuenow', '60');

  await page.reload();
  await section.scrollIntoViewIfNeeded();
  await expect(section.locator('[data-splitter-divider]')).toHaveAttribute('aria-valuenow', '60');
});

test('restores a persisted vertical layout after reload', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#persist-vertical-e2e');
  await section.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.localStorage.removeItem('e2e-persist-vertical:vertical'));
  await page.reload();

  const divider = section.locator('[data-splitter-divider]');
  await divider.focus();
  await page.keyboard.press('End');
  await expect(divider).toHaveAttribute('aria-valuenow', '60');

  await page.reload();
  await section.scrollIntoViewIfNeeded();
  await expect(section.locator('[data-splitter-divider]')).toHaveAttribute('aria-valuenow', '60');
});

test('keeps min and max limits at a narrow width', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#horizontal-e2e');
  await section.evaluate((el) => {
    (el as HTMLElement).style.width = '360px';
  });
  const divider = section.locator('[data-splitter-divider]');
  await divider.focus();
  await page.keyboard.press('End');
  await expect(divider).toHaveAttribute('aria-valuenow', '60');
  await page.keyboard.press('Home');
  await expect(divider).toHaveAttribute('aria-valuenow', '20');
});

test.describe('touch input', () => {
  test.use({ hasTouch: true });

  test('drags the horizontal divider with a touch gesture', async ({ page }) => {
    await page.goto('/');
    const section = page.locator('#horizontal-e2e');
    await section.scrollIntoViewIfNeeded();
    const divider = section.locator('[data-splitter-divider]');
    const before = await divider.getAttribute('aria-valuenow');
    const box = await divider.boundingBox();
    expect(box).not.toBeNull();

    const x = box!.x + box!.width / 2;
    const y = box!.y + box!.height / 2;
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let step = 1; step <= 5; step++) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x + step * 16, y }],
      });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

    await expect(divider).not.toHaveAttribute('aria-valuenow', before!);
    await expect(section.locator('[data-orientation="horizontal"]')).not.toHaveAttribute(
      'data-resizing',
      'true',
    );
  });
});
