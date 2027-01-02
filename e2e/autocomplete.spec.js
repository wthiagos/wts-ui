import { test, expect } from '@playwright/test';
import { openPlayground, readEvents, trackEvents } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await openPlayground(page);
});

test('filters suggestions and selects with Enter', async ({ page }) => {
  await trackEvents(page, '#demo-autocomplete', 'wts-select');
  const host = page.locator('#demo-autocomplete');
  const input = host.locator('input.wts-input');
  const panel = host.locator('.wts-autocomplete-panel');
  await input.click();
  await input.fill('sup');
  await expect(panel).toBeVisible();
  await expect(panel.locator('.wts-autocomplete-option')).toHaveCount(1);
  await input.press('Enter');
  await expect(panel).toBeHidden();
  await expect(input).toHaveValue('Dumbbell bench press');
  const events = await readEvents(page);
  expect(events).toHaveLength(1);
  expect(events[0].value).toBe('supino');
});

test('strict mode rejects unknown text and clears invalid on a valid pick', async ({
  page,
}) => {
  const host = page.locator('#demo-autocomplete');
  const input = host.locator('input.wts-input');
  const strictToggle = page.locator('#demo-autocomplete-strict');
  await page.locator('label.wts-check', { has: strictToggle }).click();
  await expect(strictToggle).toBeChecked();
  await input.click();
  await input.fill('not-an-exercise');
  await input.press('Enter');
  await expect(input).toHaveValue('');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(host.locator('.wts-float-field')).toHaveClass(/is-invalid/);
  await input.fill('rem');
  await expect(host.locator('.wts-autocomplete-option')).toHaveCount(1);
  await input.press('Enter');
  await expect(input).toHaveValue('Bent-over row');
  await expect(input).not.toHaveAttribute('aria-invalid', 'true');
  await expect(host.locator('.wts-float-field')).not.toHaveClass(/is-invalid/);
});
