import { expect, type Page, test } from '@playwright/test';
import { DAY, saved, withSave } from './helpers';

const b64url = (s: string) => Buffer.from(s).toString('base64url');
type Fake = { scope?: string; replies?: Record<string, { from: string; text: string }> };

/**
 * Google's sign-in window and the Gmail API, faked: no network leaves the test.
 * Every sent message gets thread "t-<n>"; `replies` maps a thread to the broker's answer in it.
 */
async function fakeGoogle(page: Page, { scope = 'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.readonly', replies = {} }: Fake = {}) {
  await page.addInitScript((scope) => {
    (window as unknown as { google: unknown }).google = {
      accounts: { oauth2: {
        initTokenClient: (c: { callback: (t: object) => void }) => ({ requestAccessToken: () => c.callback({ access_token: 'tok', expires_in: 3600, scope }) }),
        revoke: () => {},
      } },
    };
  }, scope);
  const sent: string[] = [];
  const at = String(Date.now() + 60_000);
  const msg = (id: string, from: string, text: string) => ({
    id, threadId: id.slice(2), internalDate: at, snippet: text.slice(0, 100),
    payload: { mimeType: 'multipart/alternative', headers: [{ name: 'From', value: from }], parts: [{ mimeType: 'text/plain', body: { data: b64url(text) } }] },
  });
  await page.route('https://gmail.googleapis.com/**', async (route) => {
    const url = new URL(route.request().url());
    const json = (b: object, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(b) });
    const p = url.pathname;
    if (p.endsWith('/profile')) return json({ emailAddress: 'mario@gmail.com' });
    if (p.endsWith('/messages/send')) {
      sent.push(route.request().postDataJSON().raw);
      return json({ id: `m-${sent.length}`, threadId: `t-${sent.length}` });
    }
    if (!scope.includes('readonly')) return json({ error: { code: 403 } }, 403);
    const thread = p.match(/\/threads\/(.+)$/)?.[1];
    if (thread) {
      const r = replies[thread];
      return json({ messages: [
        { id: 'mine', threadId: thread, internalDate: String(Date.now() - DAY), snippet: '', payload: { headers: [{ name: 'From', value: 'Mario <mario@gmail.com>' }] } },
        ...(r ? [msg(`r-${thread}`, r.from, r.text)] : []),
      ] });
    }
    const id = p.match(/\/messages\/(r-.+)$/)?.[1];
    if (id) { const r = replies[id.slice(2)]; return json(msg(id, r.from, r.text)); }
    if (p.endsWith('/messages')) return json({});
    return json({});
  });
  return sent;
}

test('connect Gmail, send from the app, the reply closes the request by itself', async ({ page }) => {
  const sent = await fakeGoogle(page, { replies: { 't-1': { from: 'Acxiom <dataprotection@acxiom.com>', text: 'Dear Mario, your personal data has been deleted from our systems.' } } });
  await withSave(page, { step: 1, mode: 'gmail' });
  await page.getByRole('button', { name: 'Collega Gmail' }).click();
  await expect(page.getByText('mario@gmail.com')).toBeVisible();
  await page.getByRole('button', { name: 'Continua' }).click();

  await page.getByRole('button', { name: /Scrivi al primo/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Richiesta a Acxiom' });
  await dialog.getByRole('button', { name: 'Invia e vai al prossimo' }).click();
  await expect(page.getByRole('dialog', { name: 'Richiesta a LiveRamp' })).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(Buffer.from(sent[0], 'base64url').toString()).toContain('To: dataprotection@acxiom.com');
  expect((await saved(page)).requests.acxiom.gmailThreadId).toBe('t-1');

  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Continua' }).click();
  await page.getByRole('button', { name: 'Vai al registro' }).click();
  // connected in this visit: the register looks for replies on its own
  const row = page.getByRole('listitem').filter({ hasText: 'Acxiom' });
  await expect(row).toContainText('CHIUSO');
  await expect(row).toContainText('Cancellato');
  await row.getByRole('button', { name: 'Riapri' }).click();
  await expect(row).not.toContainText('CHIUSO');
});

test('send to every broker with an email in one go', async ({ page }) => {
  const sent = await fakeGoogle(page);
  await withSave(page, { step: 1, mode: 'gmail' });
  await page.getByRole('button', { name: 'Collega Gmail' }).click();
  await page.getByRole('button', { name: 'Continua' }).click();
  await page.getByRole('checkbox', { name: 'Scrivi a Acxiom' }).uncheck();

  const button = page.getByRole('button', { name: /Invia a tutti quelli con email \((\d+)\)/ });
  const n = Number((await button.textContent())!.match(/\((\d+)\)/)![1]);
  expect(n).toBeGreaterThan(30);
  await page.clock.install();
  await button.click();
  const box = page.getByRole('dialog', { name: `Invio ${n} richieste?` });
  await expect(box).toContainText('mario@gmail.com');
  await expect(box).toContainText('accettano solo il modulo');
  await box.getByRole('button', { name: `Invia ${n} email` }).click();
  const done = page.getByRole('dialog', { name: 'Fatto' });
  for (let i = 0; i < n * 4 && !(await done.isVisible()); i++) await page.clock.runFor(1600);
  await expect(page.getByRole('dialog', { name: 'Fatto' })).toContainText(`${n} di ${n}`);
  expect(sent).toHaveLength(n);
  const s = await saved(page);
  expect(s.requests.acxiom).toBeUndefined();
  expect(s.requests.liveramp.gmailThreadId).toBeTruthy();
  expect(Object.values(s.requests).every((r) => (r as { sentAt?: number }).sentAt)).toBe(true);
  await page.getByRole('button', { name: 'Chiudi' }).click();
  await expect(page.getByRole('button', { name: /Invia a tutti/ })).toHaveCount(0);
});

test('without the read permission the app says how to fix it', async ({ page }) => {
  await fakeGoogle(page, { scope: 'https://www.googleapis.com/auth/gmail.send' });
  await withSave(page, { step: 1, mode: 'gmail' });
  await page.getByRole('button', { name: 'Collega Gmail' }).click();
  await expect(page.getByText('solo il permesso di inviare')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ricollega Gmail' })).toBeVisible();
});

test('a bounced email is flagged, not counted as an answer', async ({ page }) => {
  await fakeGoogle(page, { replies: { t9: { from: 'Mail Delivery Subsystem <mailer-daemon@googlemail.com>', text: "Address not found. Your message wasn't delivered." } } });
  await withSave(page, { step: 4, mode: 'gmail', requests: { epsilon: { sentAt: Date.now() - 2 * DAY, gmailThreadId: 't9' } } });
  await page.getByRole('button', { name: 'Controlla le risposte in Gmail' }).click();
  const row = page.getByRole('listitem').filter({ hasText: 'Epsilon' });
  await expect(row).toContainText('RIMBALZATA');
  await expect(row.getByRole('link', { name: "Segnala l'indirizzo" })).toBeVisible();
});

test('without Gmail connected, the old way still works', async ({ page }) => {
  await withSave(page, { step: 2, mode: 'hide-my-email' });
  await page.getByRole('button', { name: /Scrivi al primo/ }).click();
  await expect(page.getByRole('button', { name: /Invia/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Apri in Mail' })).toBeVisible();
});
