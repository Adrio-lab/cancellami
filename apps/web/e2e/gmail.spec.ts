import { expect, type Page, test } from '@playwright/test';
import { saved, withSave } from './helpers';

/** Google's sign-in window and the Gmail API, faked: no network leaves the test. */
async function fakeGoogle(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { google: unknown }).google = {
      accounts: { oauth2: {
        initTokenClient: (c: { callback: (t: object) => void }) => ({ requestAccessToken: () => c.callback({ access_token: 'tok', expires_in: 3600 }) }),
        revoke: () => {},
      } },
    };
  });
  const sent: string[] = [];
  await page.route('https://gmail.googleapis.com/**', async (route) => {
    const url = new URL(route.request().url());
    const json = (b: object) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(b) });
    if (url.pathname.endsWith('/profile')) return json({ emailAddress: 'mario@gmail.com' });
    if (url.pathname.endsWith('/messages/send')) { sent.push(route.request().postDataJSON().raw); return json({ id: 'm1', threadId: 't1' }); }
    if (url.pathname.includes('/threads/')) return json({ messages: [
      { id: 'm1', threadId: 't1', internalDate: String(Date.now() - 1000), snippet: 'Richiesta', payload: { headers: [{ name: 'From', value: 'Mario <mario@gmail.com>' }] } },
      { id: 'm2', threadId: 't1', internalDate: String(Date.now() + 60_000), snippet: 'Your personal data has been deleted from our systems.', payload: { headers: [{ name: 'From', value: 'Acxiom <dataprotection@acxiom.com>' }] } },
    ] });
    if (url.pathname.endsWith('/messages')) return json({});
    return json({});
  });
  return sent;
}

test('connect Gmail, send from the app, find the reply', async ({ page }) => {
  const sent = await fakeGoogle(page);
  await withSave(page, { step: 1, mode: 'gmail' });
  await page.getByRole('button', { name: 'Collega Gmail' }).click();
  await expect(page.getByText('mario@gmail.com')).toBeVisible();
  await page.getByRole('button', { name: 'Continua' }).click();

  await page.getByRole('button', { name: /Scrivi al primo/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Richiesta a Acxiom' });
  await dialog.getByRole('button', { name: 'Invia e vai al prossimo' }).click();
  await expect(page.getByRole('dialog', { name: 'Richiesta a LiveRamp' })).toBeVisible();
  expect(sent).toHaveLength(1);
  const mime = Buffer.from(sent[0], 'base64url').toString();
  expect(mime).toContain('To: dataprotection@acxiom.com');
  expect((await saved(page)).requests.acxiom.gmailThreadId).toBe('t1');

  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Continua' }).click();
  await page.getByRole('button', { name: 'Vai al registro' }).click();
  await page.getByRole('button', { name: 'Controlla le risposte in Gmail' }).click();
  const row = page.getByRole('listitem').filter({ hasText: 'Acxiom' });
  await expect(row).toContainText('has been deleted');
  await row.getByRole('button', { name: /Sembra «Cancellato»/ }).click();
  await expect(row).toContainText('CHIUSO');
});

test('without Gmail connected, the old way still works', async ({ page }) => {
  await withSave(page, { step: 2, mode: 'hide-my-email' });
  await page.getByRole('button', { name: /Scrivi al primo/ }).click();
  await expect(page.getByRole('button', { name: /Invia/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Apri in Mail' })).toBeVisible();
});
