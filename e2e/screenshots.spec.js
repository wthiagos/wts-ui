import { test, expect } from '@playwright/test';
import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { openPlayground } from './helpers.js';

test('captures deterministic component screenshots in playwright-report', async ({
  page,
}, testInfo) => {
  await openPlayground(page);
  const dir = path.resolve('playwright-report', 'screenshots');
  await mkdir(dir, { recursive: true });

  const selectCard = page.locator('#fields2');
  await page.locator('#demo-select .wts-select-trigger').click();
  await expect(page.locator('#demo-select .wts-select-panel')).toBeVisible();
  const selectShot = path.join(dir, `select-open-${testInfo.project.name}.png`);
  await selectCard.screenshot({ path: selectShot, animations: 'disabled' });
  const selectInfo = await stat(selectShot);
  expect(selectInfo.size).toBeGreaterThan(0);

  const pickerCard = page.locator('#pickers');
  await page.locator('#demo-date-picker .wts-picker-trigger').click();
  await expect(page.locator('.wts-picker-panel.wts-date-panel.is-open')).toBeVisible();
  const pickerShot = path.join(dir, `date-picker-open-${testInfo.project.name}.png`);
  await pickerCard.screenshot({ path: pickerShot, animations: 'disabled' });
  const pickerInfo = await stat(pickerShot);
  expect(pickerInfo.size).toBeGreaterThan(0);
});
