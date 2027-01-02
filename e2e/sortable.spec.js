import { test, expect } from '@playwright/test';
import { openPlayground, trackEvents, readEvents } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await openPlayground(page);
  await page.waitForFunction(() => customElements.get('wts-sortable'));
  await page
    .locator('#demo-sortable')
    .evaluate((element) =>
      element.scrollIntoView({ block: 'center', behavior: 'instant' })
    );
});

async function dragOrder(page) {
  return page
    .locator('#demo-sortable > .wts-sortable-item')
    .evaluateAll((items) => items.map((item) => item.dataset.id));
}

async function itemBox(page, id) {
  return page.locator(`#demo-sortable [data-id="${id}"]`).boundingBox();
}

async function waitForFiniteAnimations(page) {
  await page.evaluate(async () => {
    const animations = document.getAnimations().filter((animation) => {
      const timing = animation.effect?.getComputedTiming();
      return timing && timing.iterations !== Infinity;
    });
    await Promise.all(
      animations.map((animation) => animation.finished.catch(() => {}))
    );
  });
}

async function dragStart(page, id) {
  const item = page.locator(`#demo-sortable [data-id="${id}"]`);
  const handle = item.locator('.wts-sortable-handle');
  const handleBox = await handle.boundingBox();
  const box = await item.boundingBox();
  expect(handleBox).not.toBeNull();
  expect(box).not.toBeNull();
  return {
    x: handleBox.x + handleBox.width / 2,
    y: handleBox.y + handleBox.height / 2,
    itemTop: box.y,
  };
}

test('dragging down keeps the item under the pointer and reorders stably', async ({
  page,
}) => {
  const start = await dragStart(page, 'supino');
  const last = await itemBox(page, 'agachamento');
  expect(last).not.toBeNull();
  const targetY = last.y + last.height / 2 + 20;
  const delta = targetY - start.y;
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x, targetY, { steps: 12 });

  await expect
    .poll(() => dragOrder(page))
    .toEqual(['remada', 'agachamento', 'supino']);

  const dragged = await itemBox(page, 'supino');
  expect(dragged).not.toBeNull();
  expect(Math.abs(dragged.y - (start.itemTop + delta))).toBeLessThan(2.5);

  await page.mouse.move(start.x, targetY + 1);
  await page.mouse.move(start.x, targetY - 1);
  await expect
    .poll(() => dragOrder(page))
    .toEqual(['remada', 'agachamento', 'supino']);

  await page.mouse.up();
  await expect(page.locator('#demo-sortable [data-id="supino"]')).not.toHaveClass(
    /is-dragging/
  );
});

test('dragging up stops in the middle without oscillating', async ({ page }) => {
  await trackEvents(page, '#demo-sortable', 'wts-reorder');
  const first = await itemBox(page, 'supino');
  const second = await itemBox(page, 'remada');
  expect(first).not.toBeNull();
  expect(second).not.toBeNull();
  const targetY =
    (first.y + first.height / 2 + (second.y + second.height / 2)) / 2;
  const start = await dragStart(page, 'agachamento');

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x, targetY, { steps: 12 });

  await expect
    .poll(() => dragOrder(page))
    .toEqual(['supino', 'agachamento', 'remada']);

  const dragged = await itemBox(page, 'agachamento');
  expect(dragged).not.toBeNull();
  expect(Math.abs(dragged.y - (start.itemTop + targetY - start.y))).toBeLessThan(2.5);

  await page.mouse.move(start.x, targetY - 1);
  await page.mouse.move(start.x, targetY + 1);
  await expect
    .poll(() => dragOrder(page))
    .toEqual(['supino', 'agachamento', 'remada']);

  await page.mouse.up();
  await expect
    .poll(() => dragOrder(page))
    .toEqual(['supino', 'agachamento', 'remada']);
  await expect(page.locator('#demo-sortable [data-id="agachamento"]')).not.toHaveClass(
    /is-dragging/
  );
  await expect.poll(() => readEvents(page)).toHaveLength(1);
  const events = await readEvents(page);
  expect(events[0].ids).toEqual(['supino', 'agachamento', 'remada']);
  expect(events[0].previous).toEqual(['supino', 'remada', 'agachamento']);
});

test('keyboard reordering still works', async ({ page }) => {
  const handle = page.locator(
    '#demo-sortable [data-id="supino"] .wts-sortable-handle'
  );
  await handle.focus();
  await handle.press('ArrowDown');
  await expect.poll(() => dragOrder(page)).toEqual([
    'remada',
    'supino',
    'agachamento',
  ]);
});

test.describe('with motion enabled', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('dragged item follows the pointer while siblings animate', async ({
    page,
  }) => {
    await waitForFiniteAnimations(page);
    const first = await itemBox(page, 'supino');
    const second = await itemBox(page, 'remada');
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    const targetY =
      (first.y + first.height / 2 + (second.y + second.height / 2)) / 2;
    const start = await dragStart(page, 'agachamento');

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x, targetY, { steps: 12 });

    await expect
      .poll(() => dragOrder(page))
      .toEqual(['supino', 'agachamento', 'remada']);
    const dragged = await itemBox(page, 'agachamento');
    expect(dragged).not.toBeNull();
    expect(
      Math.abs(dragged.y - (start.itemTop + targetY - start.y))
    ).toBeLessThan(2.5);

    await page.mouse.up();
    await expect
      .poll(() => dragOrder(page))
      .toEqual(['supino', 'agachamento', 'remada']);
  });
});
