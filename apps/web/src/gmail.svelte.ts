/**
 * Gmail connected (optional). Google Identity Services gives a short-lived token straight to this page:
 * it stays in memory, never in storage and never on a server. With it the page sends the emails and looks
 * for the brokers' replies. Without a client ID (see GMAIL.md) the whole feature stays hidden.
 */
import { type Broker, classifyReply, isBounce, type Mail, rawMessage, replyQuery } from '@cancellami/core';
import { GOOGLE_CLIENT_ID } from './config';
import { app, setOutcome } from './state.svelte';

const CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID;
const SEND = 'https://www.googleapis.com/auth/gmail.send';
const READ = 'https://www.googleapis.com/auth/gmail.readonly';
const SCOPES = `${SEND} ${READ}`;
const API = 'https://gmail.googleapis.com/gmail/v1/users/me';

export const gmailAvailable = !!CLIENT_ID;

export const gmail = $state({ email: '', token: '', expires: 0, canRead: false, busy: false, error: '' });
export const connected = () => !!gmail.token && Date.now() < gmail.expires - 30_000;

type TokenResponse = { access_token?: string; expires_in?: number; scope?: string; error?: string };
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
export async function connect(again = false): Promise<boolean> {
  gmail.error = '';
  try {
    await loadGis();
    const token = await new Promise<TokenResponse>((ok) => {
      window.google!.accounts.oauth2
        .initTokenClient({ client_id: CLIENT_ID, scope: SCOPES, callback: ok, error_callback: () => ok({ error: 'closed' }) })
        .requestAccessToken({ prompt: gmail.email && !again ? '' : 'consent', hint: gmail.email || undefined });
    });
    if (!token.access_token) {
      gmail.error = token.error === 'closed' ? '' : 'Google non ha dato il permesso. Riprova.';
      return false;
    }
    gmail.token = token.access_token;
    // Google lets people untick a permission: without "read" the app can send but not find replies
    gmail.canRead = !token.scope || token.scope.split(' ').includes(READ);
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
  Object.assign(gmail, { email: '', token: '', expires: 0, canRead: false, error: '' });
}

const NO_READ = 'Per leggere le risposte Google deve darti anche il permesso di lettura: ricollega Gmail e spunta tutte le caselle.';

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  if (!connected() && !(await connect())) throw new Error(gmail.error || 'Collega Gmail per continuare.');
  const r = await fetch(API + path, { ...init, headers: { authorization: `Bearer ${gmail.token}`, 'content-type': 'application/json', ...init?.headers } });
  if (r.status === 401) { gmail.token = ''; throw new Error('La connessione a Gmail è scaduta: ricollegala.'); }
  if (r.status === 403) throw new Error(path.includes('send') ? 'Google non ha dato il permesso di inviare: ricollega Gmail e spunta tutte le caselle.' : NO_READ);
  if (r.status === 429) throw new Error('Gmail chiede di rallentare: riprova tra qualche minuto.');
  if (!r.ok) throw new Error(`Gmail ha risposto con un errore (${r.status}).`);
  return r.json();
}

/** Sends one email from the visitor's Gmail; returns the conversation id. */
export async function send(m: Mail): Promise<string> {
  const res = await call<{ id: string; threadId: string }>('/messages/send', { method: 'POST', body: JSON.stringify({ raw: rawMessage(m) }) });
  return res.threadId;
}

type Part = { mimeType?: string; body?: { data?: string }; parts?: Part[] };
type Msg = { id: string; threadId: string; internalDate: string; snippet: string; payload?: Part & { headers?: { name: string; value: string }[] } };
const header = (m: Msg, n: string) => m.payload?.headers?.find((h) => h.name.toLowerCase() === n)?.value ?? '';
const fromMe = (m: Msg) => !!gmail.email && header(m, 'from').toLowerCase().includes(gmail.email.toLowerCase());

const b64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
const htmlText = (h: string) => new DOMParser().parseFromString(h, 'text/html').documentElement.textContent ?? '';

/** The readable text of a message: the plain part if there is one, otherwise the HTML without tags. */
function bodyText(p: Part | undefined): string {
  if (!p) return '';
  const all: Part[] = [];
  const walk = (x: Part) => { all.push(x); x.parts?.forEach(walk); };
  walk(p);
  const plain = all.find((x) => x.mimeType === 'text/plain' && x.body?.data);
  if (plain) return b64(plain.body!.data!);
  const html = all.find((x) => x.mimeType === 'text/html' && x.body?.data);
  return html ? htmlText(b64(html.body!.data!)) : '';
}

/** The newest message about the request: in its conversation, or from the broker since it went out. */
async function latestReply(b: Broker): Promise<Msg | undefined> {
  const r = app.requests[b.id];
  if (!r?.sentAt) return;
  const since = r.remindedAt ?? r.sentAt;
  const ids = new Set<string>();
  const dates = new Map<string, number>();
  if (r.gmailThreadId) {
    try {
      const t = await call<{ messages?: Msg[] }>(`/threads/${r.gmailThreadId}?format=metadata&metadataHeaders=From`);
      for (const m of t.messages ?? []) if (!fromMe(m)) { ids.add(m.id); dates.set(m.id, +m.internalDate); }
    } catch (e) {
      if ((e as Error).message === NO_READ) throw e; // a deleted conversation is not an error: the search below still runs
    }
  }
  const list = await call<{ messages?: { id: string }[] }>(`/messages?maxResults=5&q=${encodeURIComponent(replyQuery(b, r.sentAt))}`);
  for (const { id } of list.messages ?? []) ids.add(id);
  // newest first; the full message only for the ones that may be newer
  const found: Msg[] = [];
  for (const id of ids) {
    if (dates.has(id) && dates.get(id)! <= since) continue;
    const m = await call<Msg>(`/messages/${id}?format=full`);
    if (!fromMe(m) && +m.internalDate > since) found.push(m);
  }
  return found.sort((x, y) => +y.internalDate - +x.internalDate)[0];
}

/** Checks every open request; a reply's outcome is applied when its words are clear (the visitor can reopen). */
export async function checkReplies(list: readonly Broker[], onprogress?: (done: number, total: number) => void): Promise<{ fresh: number; closed: number }> {
  if (connected() && !gmail.canRead) throw new Error(NO_READ);
  const open = list.filter((b) => app.requests[b.id]?.sentAt && !app.requests[b.id]?.closedAt);
  let fresh = 0, closed = 0;
  gmail.busy = true;
  try {
    for (const [i, b] of open.entries()) {
      onprogress?.(i, open.length);
      const m = await latestReply(b);
      const r = app.requests[b.id];
      if (!m || (r.reply && r.reply.at >= +m.internalDate)) continue;
      const from = header(m, 'from');
      const text = bodyText(m.payload) || htmlText(m.snippet);
      const bounced = isBounce(from, text);
      const suggestion = bounced ? undefined : classifyReply(text.slice(0, 4000));
      r.reply = { at: +m.internalDate, from, snippet: htmlText(m.snippet), suggestion, ...(bounced ? { bounced } : {}) };
      fresh++;
      if (suggestion && suggestion !== 'refused') {
        setOutcome(b.id, suggestion);
        if (suggestion !== 'asks-id') closed++;
      }
    }
  } finally {
    gmail.busy = false;
  }
  return { fresh, closed };
}
