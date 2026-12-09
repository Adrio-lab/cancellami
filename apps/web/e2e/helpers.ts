import type { Page } from '@playwright/test';

export const DAY = 86_400_000;

/** Opens the app with a save already in this browser (as if the visitor had come back). */
export async function withSave(page: Page, save: Record<string, unknown>) {
  await page.goto('/');
  await page.evaluate((s) => localStorage.setItem('cancellami', JSON.stringify(s)), {
    v: 1, intro: false, step: 0, mode: 'hide-my-email', lang: 'auto', requests: {}, excluded: [],
    profile: { name: 'Mario Rossi', emails: ['mario@example.com'] },
    ...save,
  });
  await page.reload();
}

export const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('cancellami') ?? 'null'));
