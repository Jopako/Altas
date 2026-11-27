/**
 * layerStyles — Configurações de estilo e identificação de tipo das camadas Leaflet no editor.
 */
import L from "leaflet";

export const areaShapeOptions = {
  color: '#2563eb',
  weight: 2,
  opacity: 0.95,
  fillColor: '#60a5fa',
  fillOpacity: 0.16,
};

export const selectedShapeOptions = {
  color: '#d97706',
  weight: 3,
  opacity: 1,
  fillColor: '#fbbf24',
  fillOpacity: 0.24,
};

export const pathShapeOptions = {
  color: '#1d4ed8',
  weight: 3,
  opacity: 0.9,
  dashArray: '5 7',
};

export const selectedPathShapeOptions = {
  color: '#d97706',
  weight: 4,
  opacity: 1,
  dashArray: '6 8',
};

export function getLayerKind(layer) {
  if (layer instanceof L.Marker) return 'point';
  if (layer instanceof L.Polyline && !(layer instanceof L.Polygon)) return 'edge';
  return 'area';
}

export function applyDefaultLayerStyle(layer) {
  if (typeof layer.setStyle !== 'function') return;
  layer.setStyle(getLayerKind(layer) === 'edge' ? pathShapeOptions : areaShapeOptions);
}

export function applySelectedLayerStyle(layer) {
  if (typeof layer.setStyle !== 'function') return;
  layer.setStyle(getLayerKind(layer) === 'edge' ? selectedPathShapeOptions : selectedShapeOptions);
}
