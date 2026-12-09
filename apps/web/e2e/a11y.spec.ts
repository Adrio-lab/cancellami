import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { DAY, withSave } from './helpers';

const axe = async (page: import('@playwright/test').Page) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.length}`);

test('no accessibility problems on any screen', async ({ page }) => {
  await page.goto('/');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await axe(page), 'ingresso').toEqual([]);
  const now = await page.evaluate(() => Date.now());
  for (const step of [0, 1, 2, 3, 4]) {
    await withSave(page, { step, requests: { acxiom: { sentAt: now - 35 * DAY } } });
    expect(await axe(page), `passo ${step + 1}`).toEqual([]);
  }
  await page.getByRole('button', { name: 'Sollecito' }).click();
  expect(await axe(page), 'email').toEqual([]);
});

test('the privacy note opens and closes', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Privacy' }).click();
  const dialog = page.getByRole('dialog', { name: 'Privacy' });
  await expect(dialog).toContainText('restano in questo browser');
  await dialog.getByRole('button', { name: 'Va bene' }).click();
  await expect(dialog).toBeHidden();
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('nothing moves', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Fatti cancellare' })).toBeVisible();
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
  });
});
