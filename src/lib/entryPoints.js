export function normalizeEntryPoints(properties) {
  const points = (Array.isArray(properties?.entryPoints) ? properties.entryPoints : [])
    .filter(
      (point) =>
        Array.isArray(point) &&
        point.length >= 2 &&
        Number.isFinite(point[0]) &&
        Number.isFinite(point[1])
    )
    .map(([x, y]) => [x, y]);

  if (points.length > 0) return points;

  const legacyPoint = properties?.entryPoint;
  return Array.isArray(legacyPoint) &&
    legacyPoint.length >= 2 &&
    Number.isFinite(legacyPoint[0]) &&
    Number.isFinite(legacyPoint[1])
    ? [[legacyPoint[0], legacyPoint[1]]]
    : [];
}
