import L from "leaflet";
import {
  getBlockCenter,
  getRotatedBlockBounds,
  normalizeBlockRotation,
  rotateBlockPoint,
} from "./blockTransform";

export function translateFeatureCoords(coords, dx, dy) {
  if (typeof coords[0] === "number") {
    return [coords[0] + dx, coords[1] + dy];
  }
  return coords.map((c) => translateFeatureCoords(c, dx, dy));
}

export function checkBlockCollision(
  workspace,
  blockId,
  dx,
  dy,
  { rotation, minDistance = 150 } = {}
) {
  const currentMeta = workspace.blockMeta?.[blockId];
  if (!currentMeta || !currentMeta.bounds) return true;
  
  const currentBounds = getRotatedBlockBounds(
    currentMeta.bounds,
    rotation ?? currentMeta.rotation
  );
  const newBounds = [
    [currentBounds[0][0] + dy, currentBounds[0][1] + dx],
    [currentBounds[1][0] + dy, currentBounds[1][1] + dx],
  ];

  return Object.entries(workspace.blockMeta || {}).some(([otherId, meta]) => {
    if (otherId === blockId || !meta.bounds) return false;
    const other = getRotatedBlockBounds(meta.bounds, meta.rotation);
    return (
      newBounds[0][0] < other[1][0] + minDistance &&
      newBounds[1][0] > other[0][0] - minDistance &&
      newBounds[0][1] < other[1][1] + minDistance &&
      newBounds[1][1] > other[0][1] - minDistance
    );
  });
}

function transformFeatureProperties(properties, transformPoint) {
  const transformIfValid = (point) =>
    Array.isArray(point) &&
    point.length >= 2 &&
    Number.isFinite(point[0]) &&
    Number.isFinite(point[1])
      ? transformPoint(point)
      : point;
  const updated = { ...properties };
  if (Array.isArray(properties?.entryPoint)) {
    updated.entryPoint = transformIfValid(properties.entryPoint);
  }
  if (Array.isArray(properties?.entryPoints)) {
    updated.entryPoints = properties.entryPoints.map(transformIfValid);
  }
  return updated;
}

function mapLatLngs(latlngs, transformPoint) {
  return latlngs.map((point) => {
    if (point && Number.isFinite(point.lat) && Number.isFinite(point.lng)) {
      const [x, y] = transformPoint([point.lng, point.lat]);
      return L.latLng(y, x);
    }
    return mapLatLngs(point, transformPoint);
  });
}

function transformLeafletBlockLayers(featureGroupRef, blockId, transformPoint) {
  if (!featureGroupRef.current) return;

  featureGroupRef.current.eachLayer((layer) => {
    if (layer.feature?.properties?.blockId !== blockId) return;

    if (layer.setLatLngs) {
      layer.setLatLngs(mapLatLngs(layer.getLatLngs(), transformPoint));
    }
    if (layer.setLatLng) {
      const point = layer.getLatLng();
      const [x, y] = transformPoint([point.lng, point.lat]);
      layer.setLatLng(L.latLng(y, x));
    }
    if (layer.feature?.properties) {
      layer.feature.properties = transformFeatureProperties(
        layer.feature.properties,
        transformPoint
      );
    }
  });
}

export function getMovedWorkspace(workspace, blockId, dx, dy) {
  const currentMeta = workspace.blockMeta[blockId];
  const currentBounds = currentMeta.bounds;
  const newBounds = [
    [currentBounds[0][0] + dy, currentBounds[0][1] + dx],
    [currentBounds[1][0] + dy, currentBounds[1][1] + dx],
  ];

  const translatePoint = ([x, y, ...extra]) => [x + dx, y + dy, ...extra];
  const updatedFeatures = (workspace.features?.features || []).map((f) => {
    if (f.properties?.blockId !== blockId) return f;
    return {
      ...f,
      properties: transformFeatureProperties(f.properties, translatePoint),
      geometry: {
        ...f.geometry,
        coordinates: transformCoordinates(f.geometry.coordinates, translatePoint),
      },
    };
  });

  return {
    ...workspace,
    blockMeta: {
      ...workspace.blockMeta,
      [blockId]: { ...currentMeta, bounds: newBounds },
    },
    features: { type: "FeatureCollection", features: updatedFeatures },
  };
}

function transformCoordinates(coords, transformPoint) {
  if (typeof coords[0] === "number") return transformPoint(coords);
  return coords.map((coordinate) => transformCoordinates(coordinate, transformPoint));
}

export function updateLeafletBlockLayers(featureGroupRef, blockId, dx, dy) {
  const translatePoint = ([x, y, ...extra]) => [x + dx, y + dy, ...extra];
  transformLeafletBlockLayers(featureGroupRef, blockId, translatePoint);
}

export function getRotatedWorkspace(workspace, blockId, rotationDelta) {
  const currentMeta = workspace?.blockMeta?.[blockId];
  if (!currentMeta?.bounds) return null;

  const rotation = normalizeBlockRotation((currentMeta.rotation || 0) + rotationDelta);
  const rotatePoint = (point) => rotateBlockPoint(point, currentMeta.bounds, rotationDelta);
  const updatedFeatures = (workspace.features?.features || []).map((feature) => {
    if (feature.properties?.blockId !== blockId) return feature;
    return {
      ...feature,
      properties: transformFeatureProperties(feature.properties, rotatePoint),
      geometry: {
        ...feature.geometry,
        coordinates: transformCoordinates(feature.geometry.coordinates, rotatePoint),
      },
    };
  });

  return {
    ...workspace,
    blockMeta: {
      ...workspace.blockMeta,
      [blockId]: { ...currentMeta, rotation },
    },
    features: { type: "FeatureCollection", features: updatedFeatures },
  };
}

export function updateLeafletBlockRotation(featureGroupRef, blockId, bounds, rotationDelta) {
  if (!getBlockCenter(bounds)) return;
  const rotatePoint = (point) => rotateBlockPoint(point, bounds, rotationDelta);
  transformLeafletBlockLayers(featureGroupRef, blockId, rotatePoint);
}