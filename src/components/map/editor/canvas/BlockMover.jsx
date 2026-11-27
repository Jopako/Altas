import { useEffect, useRef } from "react";
import { Polygon, useMap } from "react-leaflet";
import L from "leaflet";
import { getRotatedBlockCorners } from "../../../../lib/blockTransform";

/** Contorno arrastável do bloco ativo, incluindo sua rotação. */
export function BlockMover({ blockBounds, rotation = 0, activeBlockId, onBlockMove, setIsMovingBlock }) {
  const map = useMap();
  const rectRef = useRef(null);
  const dragState = useRef(null);

  useEffect(() => {
    if (!blockBounds || !rectRef.current) return;

    const layer = rectRef.current;
    const el = layer.getElement?.() || layer._path;
    if (el) {
      el.style.cursor = "move";
      el.style.pointerEvents = "all";
    }

    const onDown = (e) => {
      L.DomEvent.stopPropagation(e);
      L.DomEvent.preventDefault(e);

      const latlng = e.latlng;
      if (!latlng) return;

      map.dragging.disable();
      if (map.scrollWheelZoom) map.scrollWheelZoom.disable();

      dragState.current = {
        startLat: latlng.lat,
        startLng: latlng.lng,
        initialCorners: getRotatedBlockCorners(blockBounds, rotation),
      };
    };

    const onMove = (e) => {
      if (!dragState.current) return;
      const latlng = e.latlng;
      if (!latlng) return;

      const { startLat, startLng, initialCorners } = dragState.current;
      const dy = latlng.lat - startLat;
      const dx = latlng.lng - startLng;

      layer.setLatLngs([
        initialCorners.map(([x, y]) => L.latLng(y + dy, x + dx)),
      ]);
    };

    const onUp = (e) => {
      if (!dragState.current) return;

      const latlng = e.latlng;
      const { startLat, startLng, initialCorners } = dragState.current;
      dragState.current = null;

      map.dragging.enable();
      if (map.scrollWheelZoom) map.scrollWheelZoom.enable();

      if (!latlng) {
        layer.setLatLngs([initialCorners.map(([x, y]) => L.latLng(y, x))]);
        return;
      }

      const dy = latlng.lat - startLat;
      const dx = latlng.lng - startLng;

      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {
        layer.setLatLngs([initialCorners.map(([x, y]) => L.latLng(y, x))]);
        return;
      }

      const success = onBlockMove?.(activeBlockId, dx, dy);
      if (success) {
        setIsMovingBlock?.(false);
      } else {
        layer.setLatLngs([initialCorners.map(([x, y]) => L.latLng(y, x))]);
      }
    };

    layer.on("mousedown", onDown);
    map.on("mousemove", onMove);
    map.on("mouseup", onUp);

    return () => {
      layer.off("mousedown", onDown);
      map.off("mousemove", onMove);
      map.off("mouseup", onUp);
      map.dragging.enable();
    };
  }, [map, blockBounds, rotation, activeBlockId, onBlockMove, setIsMovingBlock]);

  if (!blockBounds) return null;

  return (
    <Polygon
      ref={rectRef}
      positions={getRotatedBlockCorners(blockBounds, rotation).map(([x, y]) => [y, x])}
      pathOptions={{
        color: "#F59E0B",
        weight: 3,
        dashArray: "10 6",
        fillColor: "#F59E0B",
        fillOpacity: 0.12,
      }}
    />
  );
}
