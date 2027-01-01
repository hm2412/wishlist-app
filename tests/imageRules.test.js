import test from 'node:test';
import assert from 'node:assert/strict';
import { scaledSize, buildPath } from '../src/data/imageRules.js';

test('scaledSize shrinks the longest edge to 1200 and keeps the ratio', () => {
  assert.deepEqual(scaledSize(2400, 1200), { width: 1200, height: 600 });
  assert.deepEqual(scaledSize(1000, 3000), { width: 400, height: 1200 });
});

test('scaledSize never enlarges', () => {
  assert.deepEqual(scaledSize(800, 600), { width: 800, height: 600 });
});

test('buildPath matches the shape save_item_v2 accepts', () => {
  const list = '11111111-1111-1111-1111-111111111111';
  const user = '22222222-2222-2222-2222-222222222222';
  const sql = new RegExp(`^${list}/${user}/[A-Za-z0-9-]+\\.(webp|jpg)$`);
  assert.match(buildPath(list, user, 'abc-123', 'image/webp'), sql);
  assert.match(buildPath(list, user, 'abc-123', 'image/jpeg'), sql);
});
