import { expect, test } from '@playwright/test';
import { saved, withSave } from './helpers';

test('"Perché è importante?" explains the right, in plain words', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Fatti cancellare' })).not.toContainText('GDPR');
  await page.getByRole('button', { name: 'Perché è importante?' }).click();
  const dialog = page.getByRole('dialog', { name: /Chi ha i tuoi dati/ });
  await expect(dialog.getByRole('figure')).toBeVisible();
  await expect(dialog).toContainText('È un tuo diritto');
  await dialog.getByRole('button', { name: 'Ho capito' }).click();
  await expect(dialog).toBeHidden();
});

test('after the emails: Home screen and backup, with the steps one tap away', async ({ page }) => {
  await withSave(page, { step: 2, requests: { acxiom: { sentAt: Date.now() } } });
  await page.getByRole('button', { name: 'Continua' }).click();
  await expect(page.getByRole('heading', { name: 'Metti al sicuro le tue richieste' })).toBeVisible();

  await page.getByRole('button', { name: 'Come si fa?' }).click();
  await expect(page.getByRole('list').last()).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Scarica il backup' }).click();
  expect((await download).suggestedFilename()).toMatch(/^cancellami-backup-\d{4}-\d{2}-\d{2}\.json$/);
  await expect(page.getByText(/Backup salvato il/)).toBeVisible();
  expect((await saved(page)).backedUpAt).toBeGreaterThan(0);

  await page.getByRole('button', { name: 'Vai al registro' }).click();
  await expect(page.getByRole('heading', { name: 'Le tue richieste' })).toBeVisible();
});
