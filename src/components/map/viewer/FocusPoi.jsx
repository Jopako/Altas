import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { getFeatureCenter } from '../../../lib/geo';

export function FocusPoi({ poi }) {
  const map = useMap();
  useEffect(() => {
    if (!poi) return;
    const center = getFeatureCenter(poi);
    if (!center) return;
    const lat = Number(center.lat);
    const lng = Number(center.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    map.panTo([lat, lng], { animate: true, duration: 0.5 });
  }, [poi, map]);
  return null;
}
