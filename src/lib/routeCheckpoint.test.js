import assert from 'node:assert/strict';
import test from 'node:test';
import { findQrFeature, resolveCheckpointOrigin } from './routeCheckpoint.js';

const stairGround = {
  type: 'Feature',
  properties: { id: 'stair-ground', name: 'Escada térreo', tipo: 'escada', blockId: 'ground' },
};
const stairUpper = {
  type: 'Feature',
  properties: { id: 'stair-upper', name: 'Escada superior', tipo: 'escada', blockId: 'upper', conectaPara: 'stair-ground' },
};
const roomUpper = {
  type: 'Feature',
  properties: { id: 'room-upper', name: 'Sala superior', blockId: 'upper' },
};

test('uses the connected floor stair as the checkpoint origin when the destination is on that floor', () => {
  const result = resolveCheckpointOrigin(stairGround, [stairGround, stairUpper, roomUpper], {
    id: 'room-upper',
  });

  assert.equal(result.feature, stairUpper);
  assert.equal(result.blockId, 'upper');
  assert.equal(result.isConnectedCheckpoint, true);
});

test('keeps the scanned stair as origin when the destination is not on the connected floor', () => {
  const destinationGround = {
    id: 'room-ground',
    feature: { properties: { blockId: 'ground' } },
  };
  const result = resolveCheckpointOrigin(stairGround, [stairGround, stairUpper], destinationGround);

  assert.equal(result.feature, stairGround);
  assert.equal(result.blockId, 'ground');
  assert.equal(result.isConnectedCheckpoint, false);
});

test('does not transition from a stair when no route destination is saved', () => {
  const result = resolveCheckpointOrigin(stairGround, [stairGround, stairUpper], null);

  assert.equal(result.feature, stairGround);
  assert.equal(result.isConnectedCheckpoint, false);
});

test('resolves a QR id within its block when POI ids are duplicated across floors', () => {
  const duplicateOnAnotherFloor = {
    type: 'Feature',
    properties: { id: 'same-id', blockId: 'ground' },
  };
  const scannedFeature = {
    type: 'Feature',
    properties: { id: 'same-id', blockId: 'upper' },
  };

  assert.equal(
    findQrFeature([duplicateOnAnotherFloor, scannedFeature], 'same-id', 'upper'),
    scannedFeature
  );
});
