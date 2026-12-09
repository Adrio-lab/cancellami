import { expect, test } from '@playwright/test';
import { saved, withSave } from './helpers';

test('the page never gets wider than the screen', async ({ page }) => {
  for (const step of [0, 1, 2, 3, 4]) {
    await withSave(page, { step });
    const [doc, win] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    expect(doc, `step ${step}`).toBeLessThanOrEqual(win);
  }
});

test('from the landing screen to the first email', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Fatti cancellare' })).toBeVisible();
  await page.getByRole('button', { name: 'Inizia' }).click();

  const go = page.getByRole('button', { name: 'Continua' });
  await expect(go).toBeDisabled();
  await page.getByLabel('Nome e cognome').fill('Mario Rossi');
  const emails = page.locator('#emails');
  await emails.fill('non-una-email');
  await emails.press('Enter');
  await expect(page.getByRole('alert')).toContainText("non sembra un'email");
  await emails.fill('mario@example.com');
  await emails.press('Enter');
  await expect(go).toBeEnabled();
  await go.click();

  await expect(page.getByRole('heading', { name: 'Da quale indirizzo scrivi?' })).toBeFocused();
  await page.getByText("Un'altra app di posta").click();
  await page.getByRole('button', { name: 'Continua' }).click();

  await expect(page.getByRole('heading', { name: 'A chi scriviamo?' })).toBeVisible();
  await page.getByRole('button', { name: /Scrivi al primo/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Richiesta a Acxiom' });
  await expect(dialog.getByLabel('A', { exact: true })).toHaveValue('dataprotection@acxiom.com');
  await expect(dialog.getByLabel('Testo')).toHaveValue(/Article 3\(2\)/);
  await expect(dialog.getByRole('link', { name: 'Apri nella mail' })).toBeVisible();

  await dialog.getByRole('button', { name: 'Fatto, il prossimo' }).click();
  await expect(page.getByRole('dialog', { name: 'Richiesta a LiveRamp' })).toBeVisible();
  expect((await saved(page)).requests.acxiom.sentAt).toBeGreaterThan(0);
});

test('an EU broker gets Italian, and the steps follow the send mode', async ({ page }) => {
  await withSave(page, { step: 2, mode: 'hide-my-email' });
  await page.getByRole('radio', { name: 'UE' }).check({ force: true });
  await page.getByRole('button', { name: 'Criteo' }).click();
  const dialog = page.getByRole('dialog', { name: 'Richiesta a Criteo' });
  await expect(dialog.getByLabel('Testo')).toHaveValue(/^Spett\.le Criteo/);
  await expect(dialog).toContainText('Nascondi la mia email');
  await expect(dialog.getByRole('link', { name: 'Apri in Mail' })).toHaveAttribute('href', /^mailto:dpo%40criteo\.com\?/);
});

test('a broker with only a form leads to the form', async ({ page }) => {
  await withSave(page, { step: 2 });
  await page.getByRole('button', { name: 'PimEyes' }).click();
  const dialog = page.getByRole('dialog', { name: 'Richiesta a PimEyes' });
  await expect(dialog.getByRole('link', { name: 'Apri modulo' })).toHaveAttribute('href', 'https://pimeyes.com/en/opt-out-request-form');
  await expect(dialog.getByRole('link', { name: /Apri in/ })).toHaveCount(0);
});

test('an unchecked broker is skipped by "Scrivi al primo"', async ({ page }) => {
  await withSave(page, { step: 2 });
  await page.getByRole('checkbox', { name: 'Scrivi a Acxiom' }).uncheck();
  await page.getByRole('button', { name: /Scrivi al primo/ }).click();
  await expect(page.getByRole('dialog', { name: 'Richiesta a LiveRamp' })).toBeVisible();
});
