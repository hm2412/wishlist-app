import test from 'node:test';
import assert from 'node:assert/strict';
import { filesToRemove, survivingPaths } from '../supabase/functions/delete-account/plan.js';

test('survivingPaths keeps only files of items someone else claimed', () => {
  const items = [{ id: 'a', image_path: 'L/U/a.webp' }, { id: 'b', image_path: 'L/U/b.webp' }, { id: 'c', image_path: null }];
  const claims = [{ item_id: 'a' }, { item_id: 'c' }];
  assert.deepEqual(survivingPaths(items, claims), ['L/U/a.webp']);
});

test('filesToRemove deletes all owned-list files and the user\'s own uploads, except kept ones', () => {
  const owned = ['mine/f1/x.webp', 'mine/u/y.jpg'];
  const other = ['theirs/u/keep.webp', 'theirs/u/go.webp'];
  assert.deepEqual(filesToRemove(owned, other, ['theirs/u/keep.webp']), ['mine/f1/x.webp', 'mine/u/y.jpg', 'theirs/u/go.webp']);
});

test('filesToRemove has no duplicates and handles empty input', () => {
  assert.deepEqual(filesToRemove(['a', 'a'], ['a'], []), ['a']);
  assert.deepEqual(filesToRemove([], [], []), []);
});
