import { test, expect } from '@playwright/test';
import { openPlayground } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await openPlayground(page);
});

test('opens the dropdown and selects an option', async ({ page }) => {
  const select = page.locator('#demo-select');
  const trigger = select.locator('.wts-select-trigger');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(select.locator('.wts-select-panel')).toBeVisible();
  await expect(select.locator('.wts-select-option')).toHaveCount(3);
  await select.locator('.wts-select-option').nth(1).click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(select.locator('input[type="hidden"]')).toHaveValue('back');
  await expect(select.locator('.wts-select-value')).toHaveText('Back');
});

test('supports keyboard navigation and Escape', async ({ page }) => {
  const select = page.locator('#demo-select');
  const trigger = select.locator('.wts-select-trigger');
  await trigger.focus();
  await trigger.press('ArrowDown');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await trigger.press('ArrowDown');
  await trigger.press('Enter');
  await expect(select.locator('input[type="hidden"]')).toHaveValue('back');
  await trigger.press('ArrowDown');
  await trigger.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(select.locator('input[type="hidden"]')).toHaveValue('back');
});

test('scrolling the panel does not select and a later tap selects', async ({
  page,
  browserName,
}) => {
  await page.evaluate(() => {
    const select = document.querySelector('#demo-select');
    select.items = Array.from({ length: 30 }, (_, index) => ({
      value: `item-${index}`,
      label: `Item ${index}`,
    }));
    select.value = 'item-0';
  });
  const select = page.locator('#demo-select');
  const trigger = select.locator('.wts-select-trigger');
  const panel = select.locator('.wts-select-panel');
  const hidden = select.locator('input[type="hidden"]');
  await select.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await trigger.click();
  await expect(panel).toBeVisible();
  await expect(select.locator('.wts-select-option')).toHaveCount(30);
  const box = await panel.boundingBox();
  expect(box).not.toBeNull();
  if (browserName === 'chromium') {
    const session = await page.context().newCDPSession(page);
    const x = Math.round(box.x + box.width / 2);
    const startY = Math.round(box.y + box.height * 0.75);
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y: startY }],
    });
    for (let step = 1; step <= 8; step += 1) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: startY - step * 15 }],
      });
    }
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await session.detach();
  } else {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 220);
  }
  await expect
    .poll(() => panel.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(0);
  await expect(hidden).toHaveValue('item-0');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  const target = select.locator('.wts-select-option').nth(20);
  if (browserName === 'chromium') await target.tap();
  else await target.click();
  await expect(hidden).toHaveValue('item-20');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('dragging over an option does not select it', async ({ page }) => {
  const select = page.locator('#demo-select');
  const trigger = select.locator('.wts-select-trigger');
  await trigger.click();
  const option = select.locator('.wts-select-option').nth(1);
  const box = await option.boundingBox();
  expect(box).not.toBeNull();
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX, startY + 12, { steps: 4 });
  await page.mouse.up();
  await expect(select.locator('input[type="hidden"]')).toHaveValue('chest');
});
