import { Fragment } from 'react';
import { CircleMarker, Polygon, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import {
  DEFAULT_AREA_STYLE,
  DESTINO_AREA_STYLE,
  ORIGEM_AREA_STYLE,
} from '../../../lib/mapConstants';
import { getFeatureCenter } from '../../../lib/geo';
import { normalizeEntryPoints } from '../../../lib/entryPoints';

export function MapAreas({ areas, navOrigem, navDestino, handlePoiClickRef, poiLayersRef }) {
  return areas.map((f, i) => {
    const poiId = f.properties?.id;
    const isVertical = f.properties?.tipo === 'escada' || f.properties?.tipo === 'elevador';
    const entryPoints = normalizeEntryPoints(f.properties);
    return (
      <Fragment key={`area-${poiId || i}-${f.properties?.blockId}`}>
        <Polygon
          positions={f.geometry.coordinates[0].map(([x, y]) => [y, x])}
          pathOptions={
            isVertical
              ? DEFAULT_AREA_STYLE
              : navOrigem?.id === poiId
                ? ORIGEM_AREA_STYLE
                : navDestino?.id === poiId
                  ? DESTINO_AREA_STYLE
                  : DEFAULT_AREA_STYLE
          }
          eventHandlers={{
            click: (e) => {
              if (e.originalEvent) {
                L.DomEvent.stopPropagation(e.originalEvent);
                L.DomEvent.preventDefault(e.originalEvent);
              }

              const center = getFeatureCenter(f);
              handlePoiClickRef.current?.({ id: poiId, name: f.properties?.name, lng: center?.lng, lat: center?.lat, feature: f });
            },
            add: (e) => {
              poiLayersRef.current.set(poiId, e.target);
            },
          }}
        >
          {f.properties?.name && (
            <Tooltip permanent direction="center" className="poi-label pointer-events-none">
              {f.properties.name}
            </Tooltip>
          )}
        </Polygon>
        {entryPoints.map(([x, y], entryIndex) => (
          <CircleMarker
            key={`access-${poiId || i}-${entryIndex}`}
            center={[y, x]}
            radius={isVertical ? 6 : 5}
            pathOptions={{
              color: '#FFFFFF',
              weight: 2,
              fillColor: isVertical ? '#D97706' : '#1D4ED8',
              fillOpacity: 1,
            }}
            interactive={false}
          />
        ))}
      </Fragment>
    );
  });
}