// The only file that holds app state and talks to auth. Pages read it with useStore().
import { useSyncExternalStore } from 'react';
import { supabase } from './supabase.js';
import { setAccountId } from '../domain/rules.js';
import { friendlyOtpError } from './otp.js';
import { prefetchUrls } from './images.js';
import { parseAuthError, canRetryAsSignIn } from './authErrors.js';

const EMPTY = { users: {}, lists: {}, items: {}, claims: [], comments: [] };
let state = { db: EMPTY, me: null, email: '', ready: false, error: null };
const listeners = new Set();
const set = (next) => { state = { ...state, ...next }; listeners.forEach((l) => l()); };
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
export const useStore = () => useSyncExternalStore(subscribe, () => state);

const ms = (t) => new Date(t).getTime();
const fail = (e) => !state.ready && set({ error: e.message || String(e), ready: true });
const redirectTo = () => location.origin + location.pathname;

// Loads everything this user is allowed to see. Light refreshes skip items (they can carry images).
async function refresh(full = true) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;
  const { user } = session;
  setAccountId(user.is_anonymous ? null : user.id);
  const token = location.hash.startsWith('#/s/') ? location.hash.split('/')[2] : null;
  const all = (t) => supabase.from(t).select('*');
  const none = { data: [] };
  const results = await Promise.all([all('profiles'), all('lists'), all('members'), full ? all('items') : none,
    all('claims'), all('comments'), token ? supabase.rpc('list_by_token', { p_token: token }) : none]);
  const bad = results.find((r) => r.error);
  if (bad) return fail(bad.error);
  const [profiles, lists, members, items, claims, comments, shared] = results.map((r) => r.data);

  const db = { users: {}, lists: {}, items: full ? {} : state.db.items, claims: [], comments: [] };
  profiles.forEach((p) => { db.users[p.id] = { name: p.name }; });
  [...lists, ...shared].forEach((l) => {
    db.lists[l.id] = { id: l.id, ownerId: l.owner_id, title: l.title, caption: l.caption, token: l.token, members: {} };
  });
  members.forEach((m) => { if (db.lists[m.list_id]) db.lists[m.list_id].members[m.user_id] = m.name; });
  items.forEach((i) => {
    db.items[i.id] = { id: i.id, listId: i.list_id, addedBy: i.added_by, title: i.title, caption: i.caption, imagePath: i.image_path,
      link: i.link, limit: i.claim_limit || '', removed: i.removed, updatedAt: ms(i.updated_at) };
  });
  db.claims = claims.map((c) => ({ itemId: c.item_id, userId: c.user_id, at: ms(c.created_at) }));
  db.comments = comments.map((c) => ({ id: c.id, itemId: c.item_id, userId: c.user_id, text: c.text, at: ms(c.created_at) }));

  if (full) await prefetchUrls(Object.values(db.items).map((i) => i.imagePath).filter(Boolean)).catch(() => {});

  // First time an account signs in, use its Google or email name instead of the default.
  const first = !user.is_anonymous && db.users[user.id]?.name === 'Friend';
  const name = user.user_metadata?.full_name || user.email?.split('@')[0];
  if (first && name) { await supabase.rpc('set_name', { p_name: name }); db.users[user.id].name = name; }
  set({ db, me: user.id, email: user.email || '', ready: true, error: null });
}

export async function run(fn, ...args) {
  try { await fn(...args); await refresh(); return true; }
  catch (e) { alert(e.message); return false; }
}

// Emails a link and a 6-digit code. Returns { type } to hand to verifyCode, or { error }.
export async function requestEmailCode(email) {
  localStorage.setItem('returnHash', location.hash);
  const { data: { user } } = await supabase.auth.getUser();
  // A guest keeps their activity by adding an email to the same user. If the email already has an account, sign in to that instead.
  if (user?.is_anonymous) {
    const { error } = await supabase.auth.updateUser({ email }, { emailRedirectTo: redirectTo() });
    if (!error) return { type: 'email_change' };
  }
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo() } });
  return error ? { error: error.message } : { type: 'email' };
}

// Returns null on success, or a message to show the person.
export async function verifyCode(email, code, type) {
  const { error } = await supabase.auth.verifyOtp({ email, token: code, type });
  if (error) return friendlyOtpError(error);
  localStorage.removeItem('returnHash');
  await refresh();
  return null;
}

export async function signInGoogle() {
  localStorage.setItem('returnHash', location.hash);
  const { data: { user } } = await supabase.auth.getUser();
  const opts = { provider: 'google', options: { redirectTo: redirectTo() } };
  let { error } = user?.is_anonymous ? await supabase.auth.linkIdentity(opts) : await supabase.auth.signInWithOAuth(opts);
  if (error && user?.is_anonymous) ({ error } = await supabase.auth.signInWithOAuth(opts));
  if (error) alert(error.message);
}

export async function signOut() {
  await supabase.auth.signOut();
  const { error } = await supabase.auth.signInAnonymously();
  if (error) return fail(error);
  location.hash = '#/';
  await refresh();
}

export async function deleteAccount() {
  const { error } = await supabase.functions.invoke('delete-account');
  if (error) return alert('Could not delete your account. Please try again.');
  await signOut();
}

async function boot() {
  try {
    // Errors from a Google round trip arrive in the address. Read them, then clean the address up.
    const urlError = parseAuthError(location.search, location.hash);
    if (urlError) history.replaceState(null, '', location.pathname);
    const tried = sessionStorage.getItem('googleRetry');
    if (!urlError) sessionStorage.removeItem('googleRetry');
    if (canRetryAsSignIn(urlError, tried)) {
      sessionStorage.setItem('googleRetry', '1');
      const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirectTo() } });
      if (error) fail(error);
      return;
    }

    const { data: { session } } = await supabase.auth.getSession(); // also completes an email or Google return
    if (!session) { const { error } = await supabase.auth.signInAnonymously(); if (error) throw error; }
    const back = localStorage.getItem('returnHash');
    localStorage.removeItem('returnHash');
    if (back && !location.hash) location.hash = back;
    await refresh();
    if (urlError) alert(urlError.description || 'Sign-in failed. Please try again.');
    supabase.auth.onAuthStateChange(() => setTimeout(() => refresh(), 0));
    addEventListener('hashchange', () => refresh());
    addEventListener('focus', () => refresh());
    let tick = 0;
    setInterval(() => { if (document.visibilityState === 'visible') refresh(++tick % 6 === 0).catch(() => {}); }, 5000);
  } catch (e) { fail(e); }
}

if (supabase) boot();
else set({ ready: true, error: 'Add your Supabase URL and key to .env.local. See SETUP.md.' });
