import { Fragment, useEffect } from "react";
import { MapContainer, GeoJSON, Polygon, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  AUTO_CORRIDOR_HALF_WIDTH,
  lineStringToPolygon,
} from "../../lib/graph/geoMath";
import {
  AUTO_CORRIDOR_STYLE,
  DEFAULT_AREA_STYLE,
  DEFAULT_CORRIDOR_LINE_STYLE,
  DEFAULT_CORRIDOR_STYLE,
  DEFAULT_POINT_STYLE,
} from "../../lib/mapConstants";
import {
  getRotatedBlockBounds,
} from "../../lib/blockTransform";
import { RotatedImageOverlay } from "./RotatedImageOverlay";

const coordsToLatLng = ([x, y]) => L.latLng(y, x);

function computeBounds(features) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const visit = (coords) => {
    if (!Array.isArray(coords)) return;
    if (typeof coords[0] === "number" && typeof coords[1] === "number") {
      const [x, y] = coords;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    } else coords.forEach(visit);
  };
  (features?.features || []).forEach((f) => {
    if (f?.geometry?.coordinates) visit(f.geometry.coordinates);
  });
  if (!isFinite(minX)) return null;
  return L.latLngBounds([minY, minX], [maxY, maxX]);
}

function AutoFit({ bounds }) {
  const map = useMap();
  useEffect(() => {
    if (!bounds) return;
    const doFit = () => {
      map.invalidateSize();
      const size = map.getSize();
      if (size.x > 30 && size.y > 30) {
        map.fitBounds(bounds, { padding: [8, 8], animate: false, maxZoom: 1 });
      }
    };
    doFit();
    const t1 = setTimeout(doFit, 100);
    const t2 = setTimeout(doFit, 500);
    const observer = new ResizeObserver(doFit);
    observer.observe(map.getContainer());
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      observer.disconnect();
    };
  }, [map, bounds]);
  return null;
}

export function MapThumbPreview({ map, theme }) {
  const isDark = theme === "dark";
  
  // 1. Filtra features do bloco específico
  const rawFeatures = (map?.features?.features || []).filter(
    (f) => !map.blockId || f.properties?.blockId === map.blockId
  );

  // 2. Remove features duplicadas por ID
  const featuresList = Array.from(
    new Map(rawFeatures.map(f => [f.properties?.id || JSON.stringify(f.geometry), f])).values()
  );
  
  const areas = featuresList.filter(
    (f) => f.geometry?.type === "Polygon" && !(f.properties?.kind === "edge" || f.properties?.tipo === "corredor")
  );
  const corredores = featuresList.filter(
    (f) => f.properties?.kind === "edge" || f.properties?.tipo === "corredor"
  );
  const pontos = featuresList.filter((f) => f.geometry?.type === "Point");

  const savedBounds = Array.isArray(map?.bounds) && map.bounds.length === 2
    ? L.latLngBounds(getRotatedBlockBounds(map.bounds, map.rotation))
    : null;
  const bounds = savedBounds?.isValid()
    ? savedBounds
    : computeBounds({ features: featuresList });
  const imageBounds = Array.isArray(map?.bounds) && map.bounds.length === 2
    ? L.latLngBounds(map.bounds)
    : bounds;

  if (!featuresList.length && !map?.imageUrl) return null;

  return (
    <MapContainer
      key={theme}
      crs={L.CRS.Simple}
      center={[0, 0]} 
      zoom={0}
      minZoom={-4}
      maxZoom={4}
      zoomSnap={0.1}
      zoomControl={false}
      attributionControl={false}
      dragging={false}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      touchZoom={false}
      keyboard={false}
      boxZoom={false}
      className="h-full w-full pointer-events-none"
      style={{ background: isDark ? "#071427" : "#edf3f9" }} 
    >
      <AutoFit bounds={bounds} />

      {/* Usa os limites originais do bloco para manter a planta alinhada às feições. */}
      {map?.imageUrl && bounds && bounds.isValid() && (
        <RotatedImageOverlay
          key={`thumb-${map.rotation || 0}`}
          url={map.imageUrl}
          bounds={imageBounds}
          opacity={1}
          rotation={map.rotation}
        />
      )}

      {corredores.map((f, i) => {
        if (f.geometry?.type === "Polygon") {
          return (
            <Polygon
              key={`corr-area-${f.properties?.id || i}`}
              positions={f.geometry.coordinates.map((ring) => ring.map(([x, y]) => [y, x]))}
              pathOptions={DEFAULT_CORRIDOR_STYLE}
            />
          );
        }

        if (f.geometry?.type !== "LineString" || f.geometry.coordinates.length < 2) return null;

        return (
          <Fragment
            key={`corr-axis-${f.properties?.id || i}`}
          >
            <Polygon
              positions={lineStringToPolygon(
                f.geometry.coordinates,
                AUTO_CORRIDOR_HALF_WIDTH
              ).coordinates[0].map(([x, y]) => [y, x])}
              pathOptions={AUTO_CORRIDOR_STYLE}
            />
            <Polyline
              positions={f.geometry.coordinates.map(([x, y]) => [y, x])}
              pathOptions={DEFAULT_CORRIDOR_LINE_STYLE}
            />
          </Fragment>
        );
      })}

      {areas.map((f, i) => (
        <Polygon
          key={`area-${f.properties?.id || i}`}
          positions={f.geometry.coordinates[0].map(([x, y]) => [y, x])}
          pathOptions={DEFAULT_AREA_STYLE}
        />
      ))}

      {pontos.length > 0 && (
        <GeoJSON
          data={{ type: "FeatureCollection", features: pontos }}
          coordsToLatLng={coordsToLatLng}
          pointToLayer={(_f, latlng) =>
            L.circleMarker(latlng, {
              ...DEFAULT_POINT_STYLE,
              radius: 4,
            })
          }
        />
      )}
    </MapContainer>
  );
}