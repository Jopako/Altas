import assert from 'node:assert/strict';
import test from 'node:test';
import { buildGraph } from './buildGraph.js';
import { dijkstraBetweenCandidates } from './dijkstra.js';

function feature(geometry, properties) {
  return { type: 'Feature', geometry, properties };
}

function hasPath(graph, start, destination) {
  const pending = [start];
  const visited = new Set();

  while (pending.length > 0) {
    const node = pending.pop();
    if (node === destination) return true;
    if (visited.has(node)) continue;
    visited.add(node);
    pending.push(...(graph[node] || []).map((edge) => edge.to));
  }

  return false;
}

test('connects a room through its marked entrance instead of its centroid', () => {
  const room = feature(
    {
      type: 'Polygon',
      coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]],
    },
    { id: 'room-1', blockId: 'floor-1', entryPoint: [10, 5] }
  );
  const corridor = feature(
    { type: 'LineString', coordinates: [[20, 5], [80, 5]] },
    { id: 'corridor-1', kind: 'edge', blockId: 'floor-1' }
  );

  const { graph, __meta } = buildGraph([room, corridor]);

  assert.equal(__meta.poiNodeKey.get('room-1'), '10,5');
  assert.ok(graph['10,5'].some((edge) => edge.to === '20,5'));
  assert.equal(graph['5,5'], undefined);
});

test('connects each marked room entrance to the corridor network', () => {
  const room = feature(
    {
      type: 'Polygon',
      coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]],
    },
    {
      id: 'room-1',
      blockId: 'floor-1',
      entryPoints: [[10, 5], [10, 8]],
    }
  );
  const corridor = feature(
    { type: 'LineString', coordinates: [[20, 5], [80, 5]] },
    { id: 'corridor-1', kind: 'edge', blockId: 'floor-1' }
  );

  const { graph, __meta } = buildGraph([room, corridor]);

  assert.deepEqual(__meta.poiNodeKeys.get('room-1'), ['10,5', '10,8']);
  assert.ok(graph['10,5'].some((edge) => edge.to === '20,5'));
  assert.ok(graph['10,8'].some((edge) => edge.to === '20,5'));
});

test('chooses the shortest route among multiple origin and destination entrances', () => {
  const graph = {
    'origin-a': [{ to: 'north', weight: 1, acessivel: true }],
    'origin-b': [{ to: 'south', weight: 1, acessivel: true }],
    north: [
      { to: 'origin-a', weight: 1, acessivel: true },
      { to: 'destination', weight: 20, acessivel: true },
    ],
    south: [
      { to: 'origin-b', weight: 1, acessivel: true },
      { to: 'destination', weight: 2, acessivel: true },
    ],
    destination: [],
  };

  const result = dijkstraBetweenCandidates(
    graph,
    ['origin-a', 'origin-b'],
    ['destination']
  );

  assert.equal(result.origemKey, 'origin-b');
  assert.equal(result.destinoKey, 'destination');
  assert.equal(result.distancia, 3);
});

test('does not sew nearby samples along separate corridor lines', () => {
  const corridors = [
    feature(
      { type: 'LineString', coordinates: [[0, 0], [100, 0]] },
      { id: 'corridor-1', kind: 'edge', blockId: 'floor-1' }
    ),
    feature(
      { type: 'LineString', coordinates: [[45, 5], [55, 5]] },
      { id: 'corridor-2', kind: 'edge', blockId: 'floor-1' }
    ),
  ];

  const { graph } = buildGraph(corridors);

  assert.equal(
    graph['50,0'].some((edge) => edge.to === '45,5' || edge.to === '55,5'),
    false
  );
});

test('joins a corridor endpoint to a perpendicular corridor segment', () => {
  const corridors = [
    feature(
      { type: 'LineString', coordinates: [[0, 0], [100, 0]] },
      { id: 'main-corridor', kind: 'edge', blockId: 'floor-1' }
    ),
    feature(
      { type: 'LineString', coordinates: [[50, 20], [50, 10]] },
      { id: 'branch-corridor', kind: 'edge', blockId: 'floor-1' }
    ),
  ];

  const { graph } = buildGraph(corridors);

  assert.equal(hasPath(graph, '50,20', '0,0'), true);
});

test('joins corridor axes that cross between their densified nodes', () => {
  const corridors = [
    feature(
      { type: 'LineString', coordinates: [[0, 0], [100, 0]] },
      { id: 'main-corridor', kind: 'edge', blockId: 'floor-1' }
    ),
    feature(
      { type: 'LineString', coordinates: [[52, -50], [52, 50]] },
      { id: 'crossing-corridor', kind: 'edge', blockId: 'floor-1' }
    ),
  ];

  const { graph } = buildGraph(corridors);

  assert.equal(hasPath(graph, '52,-50', '0,0'), true);
});

test('connects corridors whose automatically generated borders overlap', () => {
  const corridors = [
    feature(
      { type: 'LineString', coordinates: [[0, 0], [100, 0]] },
      { id: 'main-corridor', kind: 'edge', blockId: 'floor-1' }
    ),
    feature(
      { type: 'LineString', coordinates: [[52, 40], [52, 100]] },
      { id: 'branch-corridor', kind: 'edge', blockId: 'floor-1' }
    ),
  ];

  const { graph } = buildGraph(corridors);

  assert.equal(hasPath(graph, '52,100', '0,0'), true);
});

test('does not auto-join a corridor branch through a mapped room', () => {
  const features = [
    feature(
      { type: 'LineString', coordinates: [[0, 0], [100, 0]] },
      { id: 'main-corridor', kind: 'edge', blockId: 'floor-1' }
    ),
    feature(
      { type: 'LineString', coordinates: [[25, 20], [25, 10]] },
      { id: 'blocked-branch', kind: 'edge', blockId: 'floor-1' }
    ),
    feature(
      {
        type: 'Polygon',
        coordinates: [[[10, 2], [40, 2], [40, 8], [10, 8], [10, 2]]],
      },
      { id: 'room-1', blockId: 'floor-1' }
    ),
  ];

  const { graph } = buildGraph(features);

  assert.equal(hasPath(graph, '25,20', '0,0'), false);
});

test('connects a nearby exit point to the centerline but not from too far away', () => {
  const corridor = feature(
    { type: 'LineString', coordinates: [[0, 0], [100, 0]] },
    { id: 'corridor-1', kind: 'edge', blockId: 'floor-1' }
  );
  const nearbyExit = feature(
    { type: 'Point', coordinates: [50, 35] },
    { id: 'exit-near', blockId: 'floor-1' }
  );
  const distantExit = feature(
    { type: 'Point', coordinates: [50, 45] },
    { id: 'exit-far', blockId: 'floor-1' }
  );

  const { graph } = buildGraph([corridor, nearbyExit, distantExit]);

  assert.ok(graph['50,35'].length > 0);
  assert.deepEqual(graph['50,45'], []);
});

test('does not connect nearby corridor endpoints from separate floors', () => {
  const corridors = [
    feature(
      { type: 'LineString', coordinates: [[0, 0], [100, 0]] },
      { id: 'floor-1-corridor', kind: 'edge', blockId: 'floor-1' }
    ),
    feature(
      { type: 'LineString', coordinates: [[0, 10], [100, 10]] },
      { id: 'floor-2-corridor', kind: 'edge', blockId: 'floor-2' }
    ),
  ];

  const { graph } = buildGraph(corridors);

  assert.equal(hasPath(graph, '0,0', '0,10'), false);
});

test('does not treat a missing block id as an explicit global connection', () => {
  const corridors = [
    feature(
      { type: 'LineString', coordinates: [[0, 0], [100, 0]] },
      { id: 'unassigned-corridor', kind: 'edge' }
    ),
    feature(
      { type: 'LineString', coordinates: [[0, 10], [100, 10]] },
      { id: 'floor-corridor', kind: 'edge', blockId: 'floor-1' }
    ),
  ];

  const { graph } = buildGraph(corridors);

  assert.equal(hasPath(graph, '0,0', '0,10'), false);
});

test('allows an explicit global corridor to connect two block networks', () => {
  const corridors = [
    feature(
      { type: 'LineString', coordinates: [[0, 0], [50, 0]] },
      { id: 'floor-1-corridor', kind: 'edge', blockId: 'floor-1' }
    ),
    feature(
      { type: 'LineString', coordinates: [[50, 0], [50, 50]] },
      { id: 'global-connector', kind: 'edge', blockId: 'global' }
    ),
    feature(
      { type: 'LineString', coordinates: [[50, 50], [100, 50]] },
      { id: 'floor-2-corridor', kind: 'edge', blockId: 'floor-2' }
    ),
  ];

  const { graph } = buildGraph(corridors);

  assert.equal(hasPath(graph, '0,0', '100,50'), true);
});

test('does not connect a room without a marked entrance', () => {
  const room = feature(
    {
      type: 'Polygon',
      coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]],
    },
    { id: 'room-1', blockId: 'floor-1' }
  );
  const corridor = feature(
    { type: 'LineString', coordinates: [[20, 5], [80, 5]] },
    { id: 'corridor-1', kind: 'edge', blockId: 'floor-1' }
  );

  const { graph } = buildGraph([room, corridor]);

  assert.equal(graph['5,5'], undefined);
});

test('keeps explicitly drawn corridor-area polygons visual-only', () => {
  const corridorArea = feature(
    {
      type: 'Polygon',
      coordinates: [[[0, 0], [100, 0], [100, 20], [0, 20], [0, 0]]],
    },
    { id: 'corridor-area', kind: 'area', tipo: 'corredor', blockId: 'floor-1' }
  );

  const { graph } = buildGraph([corridorArea]);

  assert.deepEqual(Object.keys(graph), []);
});

test('does not create an automatic room-to-corridor link through another room', () => {
  const room = feature(
    {
      type: 'Polygon',
      coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]],
    },
    { id: 'room-1', blockId: 'floor-1', entryPoint: [10, 5] }
  );
  const obstacle = feature(
    {
      type: 'Polygon',
      coordinates: [[[20, 0], [30, 0], [30, 10], [20, 10], [20, 0]]],
    },
    { id: 'room-2', blockId: 'floor-1' }
  );
  const corridor = feature(
    { type: 'LineString', coordinates: [[40, 5], [80, 5]] },
    { id: 'corridor-1', kind: 'edge', blockId: 'floor-1' }
  );

  const { graph } = buildGraph([room, obstacle, corridor]);

  assert.deepEqual(graph['10,5'], []);
});
