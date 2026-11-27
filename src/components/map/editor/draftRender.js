/**
 * draftRender — Gerencia a renderização de marcadores e pré-visualizações durante o desenho no mapa.
 */
import L from "leaflet";
import { areaShapeOptions, pathShapeOptions } from "./layerStyles";

export function createDraftRenderer(map) {
  let tempPolygon = null;
  let tempPath = null;
  let tempMarkers = [];

  function clearTempDraft() {
    if (tempPolygon) {
      map.removeLayer(tempPolygon);
      tempPolygon = null;
    }
    if (tempPath) {
      map.removeLayer(tempPath);
      tempPath = null;
    }
    tempMarkers.forEach((m) => map.removeLayer(m));
    tempMarkers = [];
  }

  function renderTempMarkers(points) {
    tempMarkers.forEach((m) => map.removeLayer(m));
    tempMarkers = points.map((point, index) =>
      L.marker(point, {
        interactive: false,
        keyboard: false,
        icon: L.divIcon({
          className: '',
          html: `<div style="width:18px;height:18px;border-radius:999px;border:2px solid #fff;background:#0ea5e9;display:grid;place-items:center;color:#fff;font-size:14px;font-weight:700;">${index + 1}</div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        }),
      }).addTo(map)
    );
  }

  function renderTempPolygon(points) {
    clearTempDraft();
    if (points.length < 2) {
      if (points.length === 1) renderTempMarkers(points);
      return;
    }
    renderTempMarkers(points);
    tempPolygon = L.polygon(points, {
      ...areaShapeOptions,
      fillOpacity: 0.12,
      dashArray: '6 8',
      interactive: false,
    }).addTo(map);
  }

  function renderTempPath(points) {
    clearTempDraft();
    if (points.length < 1) return;
    renderTempMarkers(points);
    if (points.length >= 2) {
      tempPath = L.polyline(points, {
        ...pathShapeOptions,
        interactive: false,
      }).addTo(map);
    }
  }

  function cleanup() {
    clearTempDraft();
  }

  return {
    clearTempDraft,
    renderTempMarkers,
    renderTempPolygon,
    renderTempPath,
    cleanup,
  };
}
