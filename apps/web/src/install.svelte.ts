/**
 * Adding the app to the Home screen. Android Chrome (and desktop Chrome/Edge) offer their own install
 * prompt, which the page can open with one tap; iPhone and iPad need Share › Aggiungi alla schermata Home.
 */
type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const ua = navigator.userAgent;
export const platform: 'ios' | 'android' | 'desktop' =
  /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'desktop';
/** Safari on iPhone: other iOS browsers add to the Home screen from their own Share button too, with the same steps */
export const iosNotSafari = platform === 'ios' && /CriOS|FxiOS|EdgiOS/.test(ua);

export const install = $state({
  /** already opened from the Home screen */
  installed: matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true,
  canPrompt: false,
});

let deferred: Prompt | null = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e as Prompt;
  install.canPrompt = true;
});
addEventListener('appinstalled', () => {
  install.installed = true;
  install.canPrompt = false;
});

/** Opens the browser's own install prompt; false if there is none. */
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  await deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null;
  install.canPrompt = false;
  if (outcome === 'accepted') install.installed = true;
  return true;
}
