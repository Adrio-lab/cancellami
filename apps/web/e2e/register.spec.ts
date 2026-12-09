import { expect, test } from '@playwright/test';
import { DAY, saved, withSave } from './helpers';

test('reminder, complaint, outcome and wipe', async ({ page }) => {
  await page.goto('/');
  const now = await page.evaluate(() => Date.now());
  await withSave(page, {
    step: 4,
    requests: {
      acxiom: { sentAt: now - 35 * DAY },
      criteo: { sentAt: now - 50 * DAY, remindedAt: now - 10 * DAY },
      spokeo: { sentAt: now - 3 * DAY },
    },
  });
  await expect(page.getByRole('heading', { name: 'Le tue richieste' })).toBeVisible();
  await expect(page.getByText('SCADUTA')).toBeVisible();
  await expect(page.getByText('INVIATA · 27 gg')).toBeVisible();

  await page.getByRole('button', { name: 'Sollecito' }).click();
  const reminder = page.getByRole('dialog', { name: 'Sollecito a Acxiom' });
  await expect(reminder.getByLabel('Oggetto')).toHaveValue(/^REMINDER/);
  await reminder.getByRole('button', { name: 'Fatto, sollecito inviato' }).click();
  expect((await saved(page)).requests.acxiom.remindedAt).toBeGreaterThan(0);

  await page.getByRole('button', { name: 'Reclamo al Garante' }).click();
  const complaint = page.getByRole('dialog', { name: 'Reclamo su Criteo' });
  await expect(complaint.locator('textarea')).toHaveValue(/Reclamo ex art\. 77/);
  await complaint.getByRole('button', { name: 'Chiudi' }).click();

  await page.getByRole('listitem').filter({ hasText: 'Spokeo' }).getByRole('button', { name: 'Ha risposto' }).click();
  await page.getByRole('dialog', { name: 'Cosa ha risposto Spokeo?' }).getByRole('button', { name: 'Cancellato' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Spokeo' })).toContainText('CHIUSO');

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Promemoria nel calendario' }).click();
  expect((await download).suggestedFilename()).toBe('cancellami-ripeti.ics');

  await page.getByRole('button', { name: 'Cancella tutto' }).click();
  await page.getByRole('button', { name: 'Sì, cancella' }).click();
  await expect(page.getByRole('heading', { name: 'Fatti cancellare' })).toBeVisible();
  expect(await saved(page)).toBeNull();
});

test('a backup file moves everything to another browser', async ({ page, context }) => {
  await withSave(page, { step: 4, requests: { acxiom: { sentAt: 1_800_000_000_000 } } });
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Scarica backup' }).click();
  const file = await (await download).path();
  const other = await context.browser()!.newPage({ baseURL: 'http://localhost:4174' });
  await other.goto('/');
  await other.getByTestId('backup-file').setInputFiles(file);
  await expect(other.getByRole('heading', { name: 'Le tue richieste' })).toBeVisible();
  await expect(other.getByRole('listitem').filter({ hasText: 'Acxiom' })).toBeVisible();
  await other.close();
});
