import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getRotatedBlockBounds,
  normalizeBlockRotation,
  rotateBlockPoint,
} from './blockTransform.js';

test('rotates a block clockwise around its center and keeps the image extents', () => {
  const bounds = [[0, 0], [10, 20]];

  assert.deepEqual(rotateBlockPoint([0, 0], bounds, 90), [5, 15]);
  assert.deepEqual(getRotatedBlockBounds(bounds, 90), [[-5, 5], [15, 15]]);
});

test('normalizes rotations to one full turn', () => {
  assert.equal(normalizeBlockRotation(-90), 270);
  assert.equal(normalizeBlockRotation(450), 90);
});
