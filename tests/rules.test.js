import test from 'node:test';
import assert from 'node:assert/strict';
import * as act from '../src/domain/actions.js';
import { ownerItems, friendItems } from '../src/domain/rules.js';

function setup() {
  let db = { users: {}, lists: {}, items: {}, claims: [], comments: [] };
  db = act.saveList(db, 'acct:o', 'L', { title: 'Birthday' });
  db = act.saveItem(db, 'acct:o', 'L', null, { title: 'Book' });
  return { db, id: Object.keys(db.items)[0] };
}

test('owner never sees friend activity', () => {
  let { db, id } = setup();
  db = act.claim(db, 'guest:a', id);
  db = act.saveComment(db, 'guest:a', id, null, 'Nice');
  db = act.saveItem(db, 'guest:a', 'L', null, { title: 'Socks' });
  const seen = ownerItems(db, db.lists.L);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].claims.length, 0);
  assert.equal(seen[0].comments.length, 0);
});

test('anyone can claim owner items, but friend-added items cannot be claimed', () => {
  const { db, id } = setup();
  const both = act.claim(act.claim(db, 'guest:a', id), 'guest:b', id);
  assert.equal(both.claims.length, 2);
  const withFriendItem = act.saveItem(db, 'guest:a', 'L', null, { title: 'Socks' });
  const friendItemId = Object.keys(withFriendItem.items).find((k) => k !== id);
  assert.throws(() => act.claim(withFriendItem, 'guest:b', friendItemId), /added by the owner/);
});

test('removed claimed items stay visible to friends only', () => {
  let { db, id } = setup();
  db = act.claim(db, 'guest:a', id);
  db = act.removeItem(db, 'acct:o', id);
  assert.equal(ownerItems(db, db.lists.L).length, 0);
  assert.equal(friendItems(db, db.lists.L)[0].removed, true);
});

test('guest activity moves to the new account', () => {
  const { db, id } = setup();
  const next = act.adoptUser(act.claim(db, 'guest:a', id), 'guest:a', 'acct:a');
  assert.equal(next.claims[0].userId, 'acct:a');
});
