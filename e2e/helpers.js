import { expect } from '@playwright/test';

export async function openPlayground(page) {
  await page.goto('/playground/?lang=en-US');
  await page.waitForFunction(
    () =>
      customElements.get('wts-select') &&
      customElements.get('wts-autocomplete') &&
      customElements.get('wts-date-picker') &&
      customElements.get('wts-hour-picker')
  );
  await page.evaluate(() => document.fonts.ready);
}

export function trackEvents(page, selector, eventName) {
  return page.evaluate(
    ({ selector, eventName }) => {
      window.__wtsEvents = [];
      const host = document.querySelector(selector);
      host.addEventListener(eventName, (event) => window.__wtsEvents.push(event.detail));
    },
    { selector, eventName }
  );
}

export async function readEvents(page) {
  return page.evaluate(() => window.__wtsEvents);
}

export { expect };
