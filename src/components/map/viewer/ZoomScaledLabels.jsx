import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

export function ZoomScaledLabels() {
  const map = useMap();
  useEffect(() => {
    const update = () => {
      const z = map.getZoom();
      const scale = Math.min(1.25, Math.max(0.9, Math.pow(1.2, z)));
      const container = map.getContainer();
      container.style.setProperty('--label-scale', scale);
      container.classList.toggle('map-labels-hidden', z < -2.5);
    };
    update();
    map.on('zoomend', update);
    return () => {
      map.off('zoomend', update);
      map.getContainer().classList.remove('map-labels-hidden');
    };
  }, [map]);
  return null;
}
