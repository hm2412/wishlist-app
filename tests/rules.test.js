import test from 'node:test';
import assert from 'node:assert/strict';
import * as act from '../src/domain/actions.js';
import { ownerItems, friendItems } from '../src/domain/rules.js';

function setup(limit) {
  let db = { users: {}, lists: {}, items: {}, claims: [], comments: [] };
  db = act.saveList(db, 'acct:o', 'L', { title: 'Birthday' });
  db = act.saveItem(db, 'acct:o', 'L', null, { title: 'Book', limit });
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

test('limit of 1 allows one claim; no limit allows many', () => {
  const one = setup(1);
  const next = act.claim(one.db, 'guest:a', one.id);
  assert.throws(() => act.claim(next, 'guest:b', one.id), /Already claimed/);
  const many = setup('');
  const after = act.claim(act.claim(many.db, 'guest:a', many.id), 'guest:b', many.id);
  assert.equal(after.claims.length, 2);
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
