import assert from 'node:assert/strict';
import test from 'node:test';
import { trimRouteToSalas } from './routeUtils.js';

const feature = {
  type: 'Feature',
  geometry: {
    type: 'Polygon',
    coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]],
  },
  properties: { entryPoints: [[10, 5], [10, 8]] },
};

test('uses the selected route endpoint as the room access marker', () => {
  const route = [
    { lat: 5, lng: 10 },
    { lat: 5, lng: 20 },
    { lat: 8, lng: 10 },
  ];

  assert.deepEqual(trimRouteToSalas(route, feature, true).edgePoint, { lat: 5, lng: 10 });
  assert.deepEqual(trimRouteToSalas(route, feature, false).edgePoint, { lat: 8, lng: 10 });
});
