// Pure read rules. No React or browser APIs, so they are easy to test.
// Set by the store when the signed-in user is a real account (not an anonymous guest).
let accountId = null;
export const setAccountId = (id) => { accountId = id; };
export const isAccount = (id) => !!id && id === accountId;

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

// The surprise rule: the owner never gets friend data.
export const ownerItems = (db, list) =>
  itemsOf(db, list).filter((i) => !i.removed && !i.addedByFriend).map((i) => ({ ...i, claims: [], comments: [] }));

export const friendItems = (db, list) =>
  itemsOf(db, list).filter((i) => !i.removed || i.claims.length || i.comments.length);
