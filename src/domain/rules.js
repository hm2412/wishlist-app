// Pure read rules. No React or browser APIs, so they are easy to test.
export const isAccount = (id) => id.startsWith('acct:');
export const todayString = (d = new Date()) => d.toLocaleDateString('en-CA'); // YYYY-MM-DD
export const isUnlocked = (list, today) => !!list.unlockDate && today >= list.unlockDate;

export const hasFriendActivity = (db, list) =>
  Object.values(db.items).some((i) => i.listId === list.id &&
    ((i.addedBy !== list.ownerId) ||
     [...db.claims, ...db.comments].some((x) => x.itemId === i.id)));

const nameOf = (db, list, id) => list.members[id] || db.users[id]?.name || 'A friend';

function withActivity(db, list, item) {
  const named = (x) => ({ ...x, name: nameOf(db, list, x.userId) });
  return {
    ...item,
    addedByFriend: item.addedBy !== list.ownerId,
    addedByName: nameOf(db, list, item.addedBy),
    claims: db.claims.filter((c) => c.itemId === item.id).map(named),
    comments: db.comments.filter((c) => c.itemId === item.id).map(named),
  };
}

const itemsOf = (db, list) =>
  Object.values(db.items).filter((i) => i.listId === list.id).map((i) => withActivity(db, list, i));

// The surprise rule: before unlock the owner gets no friend data at all.
export function ownerItems(db, list, today) {
  const items = itemsOf(db, list).filter((i) => !i.removed);
  if (isUnlocked(list, today)) return items;
  return items.filter((i) => !i.addedByFriend).map((i) => ({ ...i, claims: [], comments: [] }));
}

export const friendItems = (db, list) =>
  itemsOf(db, list).filter((i) => !i.removed || i.claims.length || i.comments.length);
