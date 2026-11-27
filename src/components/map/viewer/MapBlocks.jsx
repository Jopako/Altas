import { Fragment } from 'react';
import { Polygon } from 'react-leaflet';
import L from 'leaflet';
import {
  getRotatedBlockBounds,
  getRotatedBlockCorners,
} from '../../../lib/blockTransform';
import { RotatedImageOverlay } from '../RotatedImageOverlay';

export function MapBlocks({ blockMeta, blocoAtivo, isRoutePanelOpen, onBlocoClick }) {
  return Object.entries(blockMeta).map(([blockId, meta]) => {
    if (!meta?.bounds || !Array.isArray(meta.bounds) || meta.bounds.length !== 2) return null;
    const bounds = meta.bounds;
    if (!Array.isArray(bounds[0]) || !Array.isArray(bounds[1])) return null;

    const leafletBounds = L.latLngBounds(
      getRotatedBlockBounds(bounds, meta.rotation)
    );
    if (!leafletBounds.isValid()) return null;
    const rotatedCorners = getRotatedBlockCorners(bounds, meta.rotation)
      .map(([x, y]) => [y, x]);

    const isAtivo = blocoAtivo === blockId;
    const mostrarImagem = !blocoAtivo || isAtivo;
    const isInteractive = !isRoutePanelOpen && blocoAtivo !== blockId;

    return (
      <Fragment key={`bloco-${blockId}-${meta.name}`}>
        {meta.imageUrl && mostrarImagem && (
          <RotatedImageOverlay
            key={`image-${blockId}-${meta.rotation || 0}`}
            url={meta.imageUrl}
            bounds={L.latLngBounds(bounds)}
            opacity={1}
            rotation={meta.rotation}
          />
        )}

        {isInteractive && (
          <Polygon
            key={`rect-${blockId}-${isRoutePanelOpen}-${blocoAtivo}`} 
            positions={rotatedCorners}
            pathOptions={{
              color: 'transparent',
              fillColor: 'transparent',
              fillOpacity: 0,
              interactive: true,
            }}
            eventHandlers={{
              click: (e) => {
                if (e.originalEvent) {
                  L.DomEvent.stopPropagation(e.originalEvent);
                }
                if (onBlocoClick) onBlocoClick(blockId);
              },
            }}
          />
        )}
      </Fragment>
    );
  });
}