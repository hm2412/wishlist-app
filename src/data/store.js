// The only file that touches storage. Replace it to use a real backend.
import { useSyncExternalStore } from 'react';
import { adoptUser, deleteUser } from '../domain/actions.js';

const KEY = 'wishlist-db';
const EMPTY = JSON.stringify({ users: {}, lists: {}, items: {}, claims: [], comments: [] });
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l) => {
  listeners.add(l);
  window.addEventListener('storage', l); // live updates from other tabs
  return () => { listeners.delete(l); window.removeEventListener('storage', l); };
};
const raw = () => localStorage.getItem(KEY) || EMPTY;

// Session is per tab, so each tab can be a different person while testing.
function userId() {
  let id = sessionStorage.getItem('uid');
  if (!id) sessionStorage.setItem('uid', (id = `guest:${crypto.randomUUID()}`));
  return id;
}

export function useStore() {
  const data = useSyncExternalStore(subscribe, raw);
  const me = useSyncExternalStore(subscribe, userId);
  return { db: JSON.parse(data), me };
}

export function run(action, ...args) {
  try {
    localStorage.setItem(KEY, JSON.stringify(action(JSON.parse(raw()), ...args)));
    emit();
    return true;
  } catch (e) {
    alert(e.message);
    return false;
  }
}

// Mock sign-in: no passwords are collected or stored.
export function signIn(email) {
  const id = `acct:${email.trim().toLowerCase()}`;
  const from = userId();
  const ok = run((db) => {
    const next = adoptUser(db, from, id);
    return { ...next, users: { ...next.users, [id]: { name: email.split('@')[0] } } };
  });
  if (ok) { sessionStorage.setItem('uid', id); emit(); }
}

export function signOut() { sessionStorage.removeItem('uid'); emit(); }
export function deleteAccount() { if (run(deleteUser, userId())) signOut(); }
