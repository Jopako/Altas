import { useEffect } from "react";
import { useMap } from "react-leaflet";

/** Ajusta a view do mapa quando muda de modo ou de bloco. */
export function FitBoundsOnMode({ bounds, trigger }) {
  const map = useMap();
  useEffect(() => {
    if (!bounds) return;
    const t = setTimeout(() => {
      map.fitBounds(bounds, { padding: [40, 40], animate: false });
    }, 50);
    return () => clearTimeout(t);
  }, [map, bounds, trigger]);
  return null;
}
