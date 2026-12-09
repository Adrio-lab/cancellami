/**
 * Gmail connected (optional). Google Identity Services gives a short-lived token straight to this page:
 * it stays in memory, never in storage and never on a server. With it the page sends the emails and looks
 * for the brokers' replies. Without a client ID (see GMAIL.md) the whole feature stays hidden.
 */
import { type Broker, classifyReply, type Mail, rawMessage, replyQuery } from '@cancellami/core';
import { GOOGLE_CLIENT_ID } from './config';
import { app } from './state.svelte';

const CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID;
const SCOPES = 'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.readonly';
const API = 'https://gmail.googleapis.com/gmail/v1/users/me';

export const gmailAvailable = !!CLIENT_ID;

export const gmail = $state({ email: '', token: '', expires: 0, busy: false, error: '' });
export const connected = () => !!gmail.token && Date.now() < gmail.expires - 30_000;

type TokenResponse = { access_token?: string; expires_in?: number; error?: string };
type GoogleOAuth = { initTokenClient(c: object): { requestAccessToken(o?: object): void } };
declare global { interface Window { google?: { accounts: { oauth2: GoogleOAuth & { revoke(t: string, cb?: () => void): void } } } } }

let loading: Promise<void> | null = null;
function loadGis(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return (loading ??= new Promise((ok, ko) => {
    const s = Object.assign(document.createElement('script'), { src: 'https://accounts.google.com/gsi/client', async: true });
    s.onload = () => ok();
    s.onerror = () => { loading = null; ko(new Error('Non riesco a raggiungere Google. Controlla la connessione.')); };
    document.head.append(s);
  }));
}

/** Opens Google's window; resolves once the page holds a token. */
export async function connect(): Promise<boolean> {
  gmail.error = '';
  try {
    await loadGis();
    const token = await new Promise<TokenResponse>((ok) => {
      window.google!.accounts.oauth2
        .initTokenClient({ client_id: CLIENT_ID, scope: SCOPES, callback: ok, error_callback: () => ok({ error: 'closed' }) })
        .requestAccessToken({ prompt: gmail.email ? '' : 'consent', hint: gmail.email || undefined });
    });
    if (!token.access_token) {
      gmail.error = token.error === 'closed' ? '' : 'Google non ha dato il permesso. Riprova.';
      return false;
    }
    gmail.token = token.access_token;
    gmail.expires = Date.now() + (token.expires_in ?? 3600) * 1000;
    const me = await call<{ emailAddress: string }>('/profile');
    gmail.email = me.emailAddress;
    return true;
  } catch (e) {
    gmail.error = (e as Error).message;
    return false;
  }
}

export function disconnect() {
  if (gmail.token) window.google?.accounts.oauth2.revoke(gmail.token);
  Object.assign(gmail, { email: '', token: '', expires: 0, error: '' });
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  if (!connected() && !(await connect())) throw new Error(gmail.error || 'Collega Gmail per continuare.');
  const r = await fetch(API + path, { ...init, headers: { authorization: `Bearer ${gmail.token}`, 'content-type': 'application/json', ...init?.headers } });
  if (r.status === 401) { gmail.token = ''; throw new Error('La connessione a Gmail è scaduta: ricollegala.'); }
  if (!r.ok) throw new Error(`Gmail ha risposto con un errore (${r.status}).`);
  return r.json();
}

/** Sends one email from the visitor's Gmail; returns the conversation id. */
export async function send(m: Mail): Promise<string> {
  const res = await call<{ id: string; threadId: string }>('/messages/send', { method: 'POST', body: JSON.stringify({ raw: rawMessage(m) }) });
  return res.threadId;
}

type Msg = { id: string; threadId: string; internalDate: string; snippet: string; payload?: { headers?: { name: string; value: string }[] } };
const header = (m: Msg, n: string) => m.payload?.headers?.find((h) => h.name.toLowerCase() === n)?.value ?? '';

/** Looks for the newest message from the broker (in the request's conversation, or anywhere from its domains). */
async function latestReply(b: Broker): Promise<Msg | undefined> {
  const r = app.requests[b.id];
  if (!r?.sentAt) return;
  const found: Msg[] = [];
  if (r.gmailThreadId) {
    const t = await call<{ messages?: Msg[] }>(`/threads/${r.gmailThreadId}?format=metadata&metadataHeaders=From`);
    found.push(...(t.messages ?? []).filter((m) => !header(m, 'from').toLowerCase().includes(gmail.email.toLowerCase())));
  }
  const list = await call<{ messages?: { id: string }[] }>(`/messages?maxResults=3&q=${encodeURIComponent(replyQuery(b, r.sentAt))}`);
  for (const { id } of list.messages ?? []) {
    if (!found.some((m) => m.id === id)) found.push(await call<Msg>(`/messages/${id}?format=metadata&metadataHeaders=From`));
  }
  return found.filter((m) => +m.internalDate > r.sentAt!).sort((a, b) => +b.internalDate - +a.internalDate)[0];
}

/** Checks every open request; returns how many have a new reply. */
export async function checkReplies(list: readonly Broker[], onprogress?: (done: number, total: number) => void): Promise<number> {
  const open = list.filter((b) => app.requests[b.id]?.sentAt && !app.requests[b.id]?.closedAt);
  let fresh = 0;
  gmail.busy = true;
  try {
    for (const [i, b] of open.entries()) {
      onprogress?.(i, open.length);
      const m = await latestReply(b);
      const r = app.requests[b.id];
      if (m && (!r.reply || r.reply.at < +m.internalDate)) {
        const snippet = new DOMParser().parseFromString(m.snippet, 'text/html').documentElement.textContent ?? '';
        r.reply = { at: +m.internalDate, from: header(m, 'from'), snippet, suggestion: classifyReply(snippet) };
        fresh++;
      }
    }
  } finally {
    gmail.busy = false;
  }
  return fresh;
}
