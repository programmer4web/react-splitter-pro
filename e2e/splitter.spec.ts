import { expect, test } from '@playwright/test';

test('drags the horizontal divider with pointer capture', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#horizontal-e2e');
  await section.scrollIntoViewIfNeeded();
  const divider = section.locator('[data-splitter-divider]');
  const root = section.locator('[data-orientation="horizontal"]');
  const box = await divider.boundingBox();
  expect(box).not.toBeNull();

  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width / 2 + 80, box!.y + box!.height / 2, { steps: 5 });
  await page.mouse.up();

  await expect(divider).toBeVisible();
  await expect(root).not.toHaveAttribute('data-resizing', 'true');
});

test('resizes vertically with the mouse and with keyboard', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#vertical-e2e');
  await section.scrollIntoViewIfNeeded();
  const divider = section.locator('[data-splitter-divider]');
  const box = await divider.boundingBox();
  expect(box).not.toBeNull();

  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2 + 40, { steps: 5 });
  await page.mouse.up();

  await divider.focus();
  await page.keyboard.press('ArrowDown');
  await expect(divider).toHaveAttribute('aria-valuenow', /./);
  await page.keyboard.press('End');
  await expect(divider).toHaveAttribute('aria-valuenow', '60');
  await page.keyboard.press('Home');
  await expect(divider).toHaveAttribute('aria-valuenow', '20');
});

test('collapses a panel with the keyboard using the collapse button', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#collapse-e2e');
  await section.scrollIntoViewIfNeeded();
  const button = section.getByRole('button', { name: 'Collapse collapse-left' });
  const panel = section.locator('#collapse-left');

  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await button.focus();
  await page.keyboard.press('Enter');

  await expect(panel).toHaveAttribute('data-collapsed', 'true');
  await expect(section.getByRole('button', { name: 'Expand collapse-left' })).toHaveAttribute('aria-expanded', 'false');
});

