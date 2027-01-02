import { test, expect } from '@playwright/test';
import { openPlayground, readEvents, trackEvents } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await openPlayground(page);
});

test('date picker selects a day and clears its value', async ({ page }) => {
  await trackEvents(page, '#demo-date-picker', 'wts-date-change');
  const host = page.locator('#demo-date-picker');
  const trigger = host.locator('.wts-picker-trigger');
  const hidden = host.locator('input.wts-picker-hidden');
  await expect(hidden).toHaveValue('2026-12-24');
  await trigger.click();
  const panel = page.locator('.wts-picker-panel.wts-date-panel.is-open');
  await expect(panel).toBeVisible();
  await panel.locator('[data-wts-calendar-day="2026-12-15"]').click();
  await expect(panel).toBeHidden();
  await expect(hidden).toHaveValue('2026-12-15');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await host.locator('.wts-picker-clear').click();
  await expect(hidden).toHaveValue('');
  await expect(host.locator('.wts-picker-clear')).toBeHidden();
  const events = await readEvents(page);
  expect(events.map((event) => event.value)).toEqual(['2026-12-15', '']);
});

test('hour picker selects an hour and clears its value', async ({ page }) => {
  await trackEvents(page, '#demo-hour-picker', 'wts-hour-change');
  const host = page.locator('#demo-hour-picker');
  const trigger = host.locator('.wts-picker-trigger');
  const hidden = host.locator('input.wts-picker-hidden');
  await expect(hidden).toHaveValue('07');
  await trigger.click();
  const panel = page.locator('.wts-picker-panel.wts-hour-panel.is-open');
  await expect(panel).toBeVisible();
  await panel.locator('.wts-hour-option[data-hour="18"]').click();
  await expect(panel).toBeHidden();
  await expect(hidden).toHaveValue('18');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await host.locator('.wts-picker-clear').click();
  await expect(hidden).toHaveValue('');
  const events = await readEvents(page);
  expect(events.map((event) => event.value)).toEqual(['18', '']);
});

test('Escape closes the picker panel without changing the value', async ({ page }) => {
  const host = page.locator('#demo-hour-picker');
  const trigger = host.locator('.wts-picker-trigger');
  await trigger.click();
  const panel = page.locator('.wts-picker-panel.wts-hour-panel.is-open');
  await expect(panel).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(host.locator('input.wts-picker-hidden')).toHaveValue('07');
});
