/**
 * buildGraph.js — constrói o grafo de navegação a partir do FeatureCollection.
 * Suporta corredores (LineString), salas (Polygon), pontos (Point) e conexões verticais (conectaPara).
 */
import {
  AUTO_CORRIDOR_HALF_WIDTH,
  densifyLine,
  keyOf,
  pointInPolygon,
  segmentsProperlyIntersect,
} from './geoMath.js';
import { addEdge } from './graphUtils.js';
import { normalizeEntryPoints } from '../entryPoints.js';

const DENSIFY_STEP = 15;
const SEW_DIST = 15;
const MAX_CORRIDOR_JUNCTION_DISTANCE = AUTO_CORRIDOR_HALF_WIDTH * 2;
const MAX_CORRIDOR_PARALLEL_COSINE = 0.9;
const MAX_AREA_ACCESS_LINK_DISTANCE = 100;
const MAX_POINT_LINK_DISTANCE = AUTO_CORRIDOR_HALF_WIDTH + 10;

function canConnectBlocks(a, b) {
  return a === b || a === 'global' || b === 'global';
}

function connectorCrossesOtherRoom(start, end, rooms, ignoredRoomId, blockId) {
  for (const room of rooms) {
    if (room.id === ignoredRoomId) continue;
    if (!canConnectBlocks(room.blockId, blockId)) continue;
    const ring = room.ring;
    for (const t of [0.1, 0.5, 0.9]) {
      const sample = {
        x: start.x + (end.x - start.x) * t,
        y: start.y + (end.y - start.y) * t,
      };
      if (pointInPolygon(sample.x, sample.y, ring)) return true;
    }

    for (let i = 0; i < ring.length - 1; i++) {
      const wallStart = { x: ring[i][0], y: ring[i][1] };
      const wallEnd = { x: ring[i + 1][0], y: ring[i + 1][1] };
      if (segmentsProperlyIntersect(start, end, wallStart, wallEnd)) return true;
    }
  }
  return false;
}

function projectToSegment(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return null;

  const t = Math.max(
    0,
    Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared)
  );
  const x = start.x + t * dx;
  const y = start.y + t * dy;
  return { x, y, distance: Math.hypot(point.x - x, point.y - y), t };
}

function intersectSegments(first, second) {
  const firstX = first.b.x - first.a.x;
  const firstY = first.b.y - first.a.y;
  const secondX = second.b.x - second.a.x;
  const secondY = second.b.y - second.a.y;
  const denominator = firstX * secondY - firstY * secondX;
  if (Math.abs(denominator) < 1e-12) return null;

  const offsetX = second.a.x - first.a.x;
  const offsetY = second.a.y - first.a.y;
  const firstT = (offsetX * secondY - offsetY * secondX) / denominator;
  const secondT = (offsetX * firstY - offsetY * firstX) / denominator;
  if (firstT < 0 || firstT > 1 || secondT < 0 || secondT > 1) return null;

  return {
    x: first.a.x + firstT * firstX,
    y: first.a.y + firstT * firstY,
  };
}

function closestPointsOnSegments(first, second) {
  const intersection = intersectSegments(first, second);
  if (intersection) return { first: intersection, second: intersection, distance: 0 };

  const candidates = [
    { first: first.a, second: projectToSegment(first.a, second.a, second.b) },
    { first: first.b, second: projectToSegment(first.b, second.a, second.b) },
    { first: projectToSegment(second.a, first.a, first.b), second: second.a },
    { first: projectToSegment(second.b, first.a, first.b), second: second.b },
  ].map(({ first: a, second: b }) => ({
    first: { x: a.x, y: a.y },
    second: { x: b.x, y: b.y },
    distance: Math.hypot(a.x - b.x, a.y - b.y),
  }));

  return candidates.reduce((closest, candidate) =>
    candidate.distance < closest.distance ? candidate : closest
  );
}

function gapBetweenRanges(aStart, aEnd, bStart, bEnd) {
  const aMin = Math.min(aStart, aEnd);
  const aMax = Math.max(aStart, aEnd);
  const bMin = Math.min(bStart, bEnd);
  const bMax = Math.max(bStart, bEnd);
  return Math.max(0, aMin - bMax, bMin - aMax);
}

function addPointOnCorridorSegment(graph, corridorNodes, segment, point) {
  const key = keyOf(point);
  if (!graph[key]) graph[key] = [];
  const accessible = segment.a.acessivel && segment.b.acessivel;

  for (const endpoint of [segment.a, segment.b]) {
    const distance = Math.hypot(point.x - endpoint.x, point.y - endpoint.y);
    if (distance === 0) continue;
    addEdge(graph, key, endpoint.key, distance, accessible);
    addEdge(graph, endpoint.key, key, distance, accessible);
  }

  const node = {
    ...segment.a,
    x: point.x,
    y: point.y,
    key,
    acessivel: accessible,
    isAnchor: false,
  };
  corridorNodes.push(node);
  return node;
}

function isParallelToSegment(direction, start, end) {
  const directionLength = Math.hypot(direction.x, direction.y);
  const segmentX = end.x - start.x;
  const segmentY = end.y - start.y;
  const segmentLength = Math.hypot(segmentX, segmentY);
  if (directionLength === 0 || segmentLength === 0) return true;

  const cosine = Math.abs(
    (direction.x * segmentX + direction.y * segmentY) /
    (directionLength * segmentLength)
  );
  return cosine >= MAX_CORRIDOR_PARALLEL_COSINE;
}

export function buildGraph(featureCollection) {
  const features = Array.isArray(featureCollection)
    ? featureCollection
    : featureCollection?.features || [];

  const corridors = [];
  const pois = [];

  for (const f of features) {
    const geom = f?.geometry;
    if (!geom) continue;
    const props = f.properties || {};
    const isCorridor = props.kind === 'edge' || props.tipo === 'corredor';

    if (geom.type === 'LineString' && isCorridor) {
      corridors.push({
        coords: geom.coordinates,
        acessivel: props.acessivel !== false,
        blockId: props.blockId,
      });
    } else if (geom.type === 'Polygon' && !isCorridor) {
      const pts = geom.coordinates[0]?.slice(0, -1) || [];
      if (pts.length > 0) {
        const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
        const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
        const accessPoints = normalizeEntryPoints(props);
        pois.push({
          id: props.id,
          name: props.name,
          tipo: props.tipo,
          conectaPara: props.conectaPara,
          x: cx,
          y: cy,
          accessPoints,
          isArea: true,
          blockId: props.blockId,
          acessivel: props.acessivel !== false,
          ring: geom.coordinates[0],
        });
      }
    } else if (geom.type === 'Point') {
      const [px, py] = geom.coordinates;
      pois.push({
        id: props.id,
        name: props.name,
        tipo: props.tipo,
        conectaPara: props.conectaPara,
        x: px,
        y: py,
        accessPoints: [[px, py]],
        isArea: false,
        blockId: props.blockId,
        acessivel: props.acessivel !== false,
      });
    }
  }

  const rooms = pois.filter((poi) => poi.isArea);
  const graph = {};
  const corridorNodes = [];
  const corridorAnchors = [];
  const corridorSegments = [];

  // 1. Densifica cada eixo e cria trilha linear
  for (let cIdx = 0; cIdx < corridors.length; cIdx++) {
    const corr = corridors[cIdx];
    const dense = densifyLine(corr.coords, DENSIFY_STEP);
    const anchorKeys = new Set(
      corr.coords.map(([x, y]) => keyOf({ x, y }))
    );
    const chain = [];
    for (const [x, y] of dense) {
      const key = keyOf({ x, y });
      if (!graph[key]) graph[key] = [];
      chain.push({
        x,
        y,
        key,
        corridorId: cIdx,
        blockId: corr.blockId,
        acessivel: corr.acessivel,
        isAnchor: anchorKeys.has(key),
      });
    }
    for (let i = 0; i < chain.length - 1; i++) {
      const a = chain[i];
      const b = chain[i + 1];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      addEdge(graph, a.key, b.key, d, corr.acessivel);
      addEdge(graph, b.key, a.key, d, corr.acessivel);
      corridorSegments.push({ a, b });
    }
    corridorNodes.push(...chain);
    corridorAnchors.push(...chain.filter((node) => node.isAnchor));

  }

  // 2. Costura vértices explícitos e ramificações em T, nunca linhas paralelas próximas.
  for (let i = 0; i < corridorAnchors.length; i++) {
    const a = corridorAnchors[i];
    for (let j = i + 1; j < corridorAnchors.length; j++) {
      const b = corridorAnchors[j];
      if (a.corridorId === b.corridorId || !canConnectBlocks(a.blockId, b.blockId)) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const linkBlockId = a.blockId === 'global' ? b.blockId : a.blockId;
      const crossesRoom = connectorCrossesOtherRoom(
        { x: a.x, y: a.y },
        { x: b.x, y: b.y },
        rooms,
        null,
        linkBlockId
      );
      if (d > 0 && d <= SEW_DIST && !crossesRoom) {
        const jaTem = graph[a.key]?.some((e) => e.to === b.key);
        if (!jaTem) {
          const accessible = a.acessivel && b.acessivel;
          addEdge(graph, a.key, b.key, d, accessible);
          addEdge(graph, b.key, a.key, d, accessible);
        }
      }
    }
  }

  for (let i = 0; i < corridorSegments.length; i++) {
    const first = corridorSegments[i];
    for (let j = i + 1; j < corridorSegments.length; j++) {
      const second = corridorSegments[j];
      if (first.a.corridorId === second.a.corridorId) continue;
      if (!canConnectBlocks(first.a.blockId, second.a.blockId)) continue;
      if (isParallelToSegment(
        { x: first.b.x - first.a.x, y: first.b.y - first.a.y },
        second.a,
        second.b
      )) {
        continue;
      }

      const boundsDistanceX = gapBetweenRanges(
        first.a.x,
        first.b.x,
        second.a.x,
        second.b.x
      );
      const boundsDistanceY = gapBetweenRanges(
        first.a.y,
        first.b.y,
        second.a.y,
        second.b.y
      );
      if (Math.hypot(boundsDistanceX, boundsDistanceY) > MAX_CORRIDOR_JUNCTION_DISTANCE) {
        continue;
      }

      const closest = closestPointsOnSegments(first, second);
      if (closest.distance > MAX_CORRIDOR_JUNCTION_DISTANCE) continue;

      const linkBlockId = first.a.blockId === 'global'
        ? second.a.blockId
        : first.a.blockId;
      if (connectorCrossesOtherRoom(
        closest.first,
        closest.second,
        rooms,
        null,
        linkBlockId
      )) {
        continue;
      }

      const firstNode = addPointOnCorridorSegment(
        graph,
        corridorNodes,
        first,
        closest.first
      );
      const secondNode = addPointOnCorridorSegment(
        graph,
        corridorNodes,
        second,
        closest.second
      );
      if (firstNode.key === secondNode.key) continue;

      const accessible = firstNode.acessivel && secondNode.acessivel;
      addEdge(graph, firstNode.key, secondNode.key, closest.distance, accessible);
      addEdge(graph, secondNode.key, firstNode.key, closest.distance, accessible);
    }
  }

  // 3. Conecta os acessos cadastrados à rede; salas sem entrada não recebem atalhos automáticos.
  const poiNodeKey = new Map();
  const poiNodeKeys = new Map();
  for (const poi of pois) {
    const nodeKeys = [];
    for (const [x, y] of poi.accessPoints) {
      const accessKey = keyOf({ x, y });
      if (!graph[accessKey]) graph[accessKey] = [];
      if (!nodeKeys.includes(accessKey)) nodeKeys.push(accessKey);

      if (corridorNodes.length === 0) continue;

      let bestNode = null;
      let bestDistance = Infinity;

      for (const p of corridorNodes) {
        if (!canConnectBlocks(poi.blockId, p.blockId)) continue;
        const distance = Math.hypot(p.x - x, p.y - y);
        const maxDistance = poi.isArea
          ? MAX_AREA_ACCESS_LINK_DISTANCE
          : MAX_POINT_LINK_DISTANCE;
        if (distance > maxDistance) continue;
        if (connectorCrossesOtherRoom(
          { x, y },
          { x: p.x, y: p.y },
          rooms,
          poi.isArea ? poi.id : null,
          poi.blockId
        )) {
          continue;
        }
        if (distance < bestDistance) {
          bestDistance = distance;
          bestNode = p;
        }
      }

      if (bestNode) {
        const accessible = poi.acessivel && bestNode.acessivel;
        addEdge(graph, accessKey, bestNode.key, bestDistance, accessible);
        addEdge(graph, bestNode.key, accessKey, bestDistance, accessible);
      }
    }
    poi.nodeKeys = nodeKeys;
    if (poi.id) {
      poiNodeKeys.set(poi.id, nodeKeys);
      if (nodeKeys.length) poiNodeKey.set(poi.id, nodeKeys[0]);
    }
  }

  // 4. Arestas Verticais (Multi-piso: escadas e elevadores via conectaPara)
  const PESO_ARESTA_VERTICAL = 50;
  for (const poi of pois) {
    if (!poi.conectaPara) continue;
    const target = pois.find(
      (p) => p.id === poi.conectaPara || (p.name && p.name.trim() === poi.conectaPara.trim())
    );
    if (!target) continue;

    const ehAcessivel = poi.acessivel && target.acessivel && poi.tipo !== 'escada';

    for (const uKey of poi.nodeKeys) {
      for (const vKey of target.nodeKeys) {
        addEdge(graph, uKey, vKey, PESO_ARESTA_VERTICAL, ehAcessivel, {
          tipo: 'vertical',
          fromId: poi.id,
          toId: target.id,
        });
        addEdge(graph, vKey, uKey, PESO_ARESTA_VERTICAL, ehAcessivel, {
          tipo: 'vertical',
          fromId: target.id,
          toId: poi.id,
        });
      }
    }
  }

  return {
    graph,
    __meta: {
      poiNodeKey,
      poiNodeKeys,
      roomCenterKey: poiNodeKey,
      vertices: [],
      corridorNodes,
    },
  };
}