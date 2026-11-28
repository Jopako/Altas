import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { getRotatedBlockBounds } from '../../../lib/blockTransform';

export function MapCameraController({ blocoAtivo, blockMeta, workspaceBounds, hasRoute }) {
  const map = useMap();
  const lastAction = useRef("");

  useEffect(() => {
    let timer;
    let cancelled = false;

    const executarAcao = () => {
      map.invalidateSize();
      if (cancelled || hasRoute || map.getSize().x < 40) return;

      if (blocoAtivo) {
        const meta = blockMeta?.[blocoAtivo];
        if (meta && meta.bounds) {
          const b = getRotatedBlockBounds(meta.bounds, meta.rotation);
          if (Array.isArray(b) && b.length === 2) {
            const lat1 = Number(b[0][0]), lng1 = Number(b[0][1]);
            const lat2 = Number(b[1][0]), lng2 = Number(b[1][1]);
            
            if ([lat1, lng1, lat2, lng2].every(Number.isFinite)) {
              const bounds = L.latLngBounds([lat1, lng1], [lat2, lng2]);
              if (bounds.isValid()) {
                const actionKey = `bloco-${blocoAtivo}`;
                if (lastAction.current !== actionKey) {
                  lastAction.current = actionKey;
                  map.flyToBounds(bounds, { padding: [20, 20], duration: 0.8 });
                }
              }
            }
          }
        }
        return;
      }

      if (!blocoAtivo && workspaceBounds && workspaceBounds.isValid()) {
        const actionKey = "workspace-overview";
        if (lastAction.current !== actionKey) {
          lastAction.current = actionKey;
          timer = window.setTimeout(() => {
            if (cancelled || hasRoute) return;
            map.fitBounds(workspaceBounds, { padding: [40, 40], animate: false });
          }, 100);
        }
      }
    };

    map.whenReady(() => {
      timer = window.setTimeout(executarAcao, 150);
    });

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [map, blocoAtivo, blockMeta, workspaceBounds, hasRoute]);

  return null;
}
