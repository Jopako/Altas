export function normalizeBlockRotation(rotation = 0) {
  const numericRotation = Number.isFinite(rotation) ? rotation : 0;
  return ((numericRotation % 360) + 360) % 360;
}

export function getBlockCenter(bounds) {
  if (!Array.isArray(bounds) || bounds.length !== 2) return null;
  return {
    x: (bounds[0][1] + bounds[1][1]) / 2,
    y: (bounds[0][0] + bounds[1][0]) / 2,
  };
}

export function rotateBlockPoint(point, bounds, rotationDelta) {
  const center = getBlockCenter(bounds);
  if (!center) return point;

  const angle = -rotationDelta * Math.PI / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = point[0] - center.x;
  const dy = point[1] - center.y;

  return [
    center.x + dx * cos - dy * sin,
    center.y + dx * sin + dy * cos,
    ...point.slice(2),
  ];
}

export function getRotatedBlockCorners(bounds, rotation = 0) {
  if (!Array.isArray(bounds) || bounds.length !== 2) return [];

  const south = bounds[0][0];
  const west = bounds[0][1];
  const north = bounds[1][0];
  const east = bounds[1][1];
  const corners = [
    [west, south],
    [east, south],
    [east, north],
    [west, north],
  ];

  return normalizeBlockRotation(rotation) === 0
    ? corners
    : corners.map((point) => rotateBlockPoint(point, bounds, rotation));
}

export function getRotatedBlockBounds(bounds, rotation = 0) {
  const corners = getRotatedBlockCorners(bounds, rotation);
  if (corners.length === 0) return bounds;

  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);
  return [
    [Math.min(...ys), Math.min(...xs)],
    [Math.max(...ys), Math.max(...xs)],
  ];
}

