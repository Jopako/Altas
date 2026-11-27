import { Fragment } from 'react';
import { Polygon, Polyline } from 'react-leaflet';
import { AUTO_CORRIDOR_HALF_WIDTH, lineStringToPolygon } from '../../../lib/graph/geoMath';
import {
  AUTO_CORRIDOR_STYLE,
  DEFAULT_CORRIDOR_LINE_STYLE,
  DEFAULT_CORRIDOR_STYLE,
} from '../../../lib/mapConstants';

/** Gera a borda visual dos eixos; polígonos explícitos continuam sendo áreas visuais. */
export function MapCorridors({ corredores }) {
  return corredores.map((f, i) => {
    if (f.geometry?.type === 'Polygon') {
      return (
        <Polygon
          key={`corr-area-${f.properties?.id || i}-${f.properties?.blockId}`}
          positions={f.geometry.coordinates.map((ring) => ring.map(([x, y]) => [y, x]))}
          pathOptions={DEFAULT_CORRIDOR_STYLE}
        />
      );
    }

    if (f.geometry?.type !== 'LineString' || f.geometry.coordinates.length < 2) return null;

    return (
      <Fragment
        key={`corr-axis-${f.properties?.id || i}-${f.properties?.blockId}`}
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
  });
}
