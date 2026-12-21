import test from 'node:test';
import assert from 'node:assert/strict';
import * as act from '../src/domain/actions.js';
import { ownerItems, friendItems } from '../src/domain/rules.js';

const TODAY = '2026-01-01';
function setup(limit) {
  let db = { users: {}, lists: {}, items: {}, claims: [], comments: [] };
  db = act.saveList(db, 'acct:o', 'L', { title: 'Birthday', unlockDate: '2026-06-01' }, TODAY);
  db = act.saveItem(db, 'acct:o', 'L', null, { title: 'Book', limit });
  return { db, id: Object.keys(db.items)[0] };
}

test('owner sees no friend activity until the unlock date', () => {
  let { db, id } = setup();
  db = act.claim(db, 'guest:a', id, TODAY);
  db = act.saveItem(db, 'guest:a', 'L', null, { title: 'Socks' });
  const locked = ownerItems(db, db.lists.L, TODAY);
  assert.equal(locked.length, 1);
  assert.equal(locked[0].claims.length, 0);
  assert.equal(ownerItems(db, db.lists.L, '2026-06-01').length, 2);
});

test('claim limit is enforced', () => {
  const { db, id } = setup('1');
  const next = act.claim(db, 'guest:a', id, TODAY);
  assert.throws(() => act.claim(next, 'guest:b', id, TODAY), /Already claimed/);
});

test('date cannot move earlier after friend activity', () => {
  const { db, id } = setup();
  const next = act.claim(db, 'guest:a', id, TODAY);
  assert.throws(() => act.saveList(next, 'acct:o', 'L', { title: 'B', unlockDate: '2026-02-01' }, TODAY), /later/);
});

test('removed claimed items stay visible to friends only', () => {
  let { db, id } = setup();
  db = act.claim(db, 'guest:a', id, TODAY);
  db = act.removeItem(db, 'acct:o', id);
  assert.equal(ownerItems(db, db.lists.L, TODAY).length, 0);
  assert.equal(friendItems(db, db.lists.L)[0].removed, true);
});

test('guest activity moves to the new account', () => {
  const { db, id } = setup();
  const next = act.adoptUser(act.claim(db, 'guest:a', id, TODAY), 'guest:a', 'acct:a');
  assert.equal(next.claims[0].userId, 'acct:a');
});
