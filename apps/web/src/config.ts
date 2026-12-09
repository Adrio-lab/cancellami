/**
 * Google OAuth client ID of the "Cancellami" project (Google Cloud), for Gmail collegato.
 * It is public by design: it identifies the app to Google and only works from the origins listed there
 * (cancellami.lopizzoadriano.workers.dev, localhost:5173). The client *secret* is never used nor stored.
 * A build variable VITE_GOOGLE_CLIENT_ID overrides it (the browser tests use a fake one).
 */
export const GOOGLE_CLIENT_ID = '995900593771-m9fhcofar0g4apd2r4nrkr5k1h31udvv.apps.googleusercontent.com';
