// Pure write rules: (db, ...args) => new db. They throw when a rule is broken.
import { isAccount, isUnlocked, hasFriendActivity } from './rules.js';

const need = (ok, message) => { if (!ok) throw new Error(message); };
const put = (db, table, row) => ({ ...db, [table]: { ...db[table], [row.id]: row } });

export function saveList(db, userId, id, fields, today) {
  const old = db.lists[id];
  need(!old || old.ownerId === userId, 'Not your list');
  need(fields.title?.trim(), 'Title is required');
  const date = fields.unlockDate || '';
  if (date !== (old?.unlockDate || '')) {
    need(!date || date > today, 'Pick a future date');
    const earlier = date && (!old?.unlockDate || date < old.unlockDate);
    need(!(old && earlier && hasFriendActivity(db, old)), 'The date can only be moved later');
  }
  return put(db, 'lists', { members: {}, token: crypto.randomUUID(), ...old, ...fields, id, ownerId: old?.ownerId ?? userId });
}

export function replaceToken(db, userId, listId) {
  const list = db.lists[listId];
  need(list.ownerId === userId, 'Not your list');
  return put(db, 'lists', { ...list, token: crypto.randomUUID() });
}

export function join(db, userId, listId, name) {
  const list = db.lists[listId];
  need(name.trim(), 'Name is required');
  const taken = Object.entries(list.members).filter(([id]) => id !== userId).map(([, n]) => n);
  let unique = name.trim();
  for (let n = 2; taken.includes(unique); n++) unique = `${name.trim()} (${n})`;
  return put(db, 'lists', { ...list, members: { ...list.members, [userId]: unique } });
}

export function saveItem(db, userId, listId, itemId, fields) {
  const old = db.items[itemId];
  need(!old || old.addedBy === userId, 'Not your item');
  need(fields.title?.trim(), 'Title is required');
  need(!fields.link || /^https?:\/\//i.test(fields.link), 'Link must start with http:// or https://');
  need(!fields.limit || (Number.isInteger(+fields.limit) && +fields.limit >= 1), 'Limit must be 1 or more');
  const id = itemId || crypto.randomUUID();
  return put(db, 'items', { ...old, ...fields, id, listId, addedBy: userId, updatedAt: Date.now() });
}

// Always a soft delete, so the owner sees the same result with or without claims.
export function removeItem(db, userId, itemId) {
  const item = db.items[itemId];
  need(item.addedBy === userId, 'Not your item');
  return put(db, 'items', { ...item, removed: true });
}

function openForClaims(db, userId, itemId, today) {
  const item = db.items[itemId];
  const list = db.lists[item.listId];
  need(list.ownerId !== userId, 'Owners cannot claim');
  need(!isUnlocked(list, today), 'Claims are closed');
  return item;
}

export function claim(db, userId, itemId, today) {
  const item = openForClaims(db, userId, itemId, today);
  const claims = db.claims.filter((c) => c.itemId === itemId);
  if (claims.some((c) => c.userId === userId)) return db;
  need(!item.removed, 'This item was removed');
  need(!item.limit || claims.length < +item.limit, 'Already claimed');
  return { ...db, claims: [...db.claims, { itemId, userId, at: Date.now() }] };
}

export function unclaim(db, userId, itemId, today) {
  openForClaims(db, userId, itemId, today);
  return { ...db, claims: db.claims.filter((c) => !(c.itemId === itemId && c.userId === userId)) };
}

export function saveComment(db, userId, itemId, commentId, text) {
  need(text.trim(), 'Comment is empty');
  need(db.lists[db.items[itemId].listId].ownerId !== userId, 'Owners cannot comment');
  const old = db.comments.find((c) => c.id === commentId);
  need(!old || old.userId === userId, 'Not your comment');
  const row = { id: commentId || crypto.randomUUID(), itemId, userId, text: text.trim() };
  return { ...db, comments: old ? db.comments.map((c) => (c === old ? row : c)) : [...db.comments, row] };
}

export const removeComment = (db, userId, commentId) =>
  ({ ...db, comments: db.comments.filter((c) => !(c.id === commentId && c.userId === userId)) });

// Moves a guest's drafts, claims, comments and items into an account.
export function adoptUser(db, from, to) {
  if (isAccount(from)) return db;
  const swap = (v) => (v === from ? to : v);
  const map = (table, fn) => Object.fromEntries(Object.entries(table).map(([k, v]) => [k, fn(v)]));
  const claims = db.claims.map((c) => ({ ...c, userId: swap(c.userId) }));
  return {
    ...db,
    lists: map(db.lists, (l) => ({ ...l, ownerId: swap(l.ownerId),
      members: Object.fromEntries(Object.entries(l.members).map(([k, v]) => [swap(k), v])) })),
    items: map(db.items, (i) => ({ ...i, addedBy: swap(i.addedBy) })),
    claims: claims.filter((c, n) => claims.findIndex((d) => d.itemId === c.itemId && d.userId === c.userId) === n),
    comments: db.comments.map((c) => ({ ...c, userId: swap(c.userId) })),
  };
}

export function deleteUser(db, userId) {
  const claims = db.claims.filter((c) => c.userId !== userId);
  const items = Object.values(db.items)
    .filter((i) => db.lists[i.listId].ownerId !== userId)
    .filter((i) => i.addedBy !== userId || claims.some((c) => c.itemId === i.id))
    .map((i) => [i.id, i.addedBy === userId ? { ...i, addedBy: null } : i]);
  const lists = Object.entries(db.lists).filter(([, l]) => l.ownerId !== userId)
    .map(([id, l]) => { const { [userId]: _, ...members } = l.members; return [id, { ...l, members }]; });
  const users = { ...db.users };
  delete users[userId];
  return { users, lists: Object.fromEntries(lists), items: Object.fromEntries(items), claims,
    comments: db.comments.filter((c) => c.userId !== userId) };
}
