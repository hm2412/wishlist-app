// Reads errors that Supabase sends back in the page address after a Google round trip. Pure, so it can be tested.
export function parseAuthError(search, hash) {
  const fromSearch = new URLSearchParams(search);
  const fromHash = new URLSearchParams(hash.startsWith('#error') ? hash.slice(1) : '');
  const pick = (key) => fromSearch.get(key) || fromHash.get(key);
  if (!pick('error')) return null;
  return { code: pick('error_code'), description: pick('error_description') };
}

// A guest who picks Google links it to their guest user. If that Google account already belongs to
// someone, they meant to sign in, so we try again as a normal sign-in (once only, so it can never loop).
export const RETRY_CODES = ['identity_already_exists', 'email_exists'];
export const canRetryAsSignIn = (error, alreadyTried) => !!error && !alreadyTried && RETRY_CODES.includes(error.code);
