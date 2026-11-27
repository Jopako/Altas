/**
 * EditorCanvas — orquestra o MapContainer do editor.
 * Modos: Normal (um bloco) | Mover Bloco (todos, arrasta o ativo) | Global (todos esmaecidos).
 */
import { useCallback } from "react";
import { MapContainer, Marker } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-draw/dist/leaflet.draw.css";
import { MapSetup } from "./MapSetup";
import { InvalidateMapSize } from "../InvalidateMapSize";
import { MapImages } from "./canvas/MapImages";
import { MapFeatures } from "./canvas/MapFeatures";
import { MapReferences } from "./canvas/MapReferences";
import { BlockMover } from "./canvas/BlockMover";
import { MapModeOverlays } from "./canvas/MapModeOverlays";
import { FitBoundsOnMode } from "./canvas/FitBoundsOnMode";
import { computeViewBounds, selectFeaturesToRender, buildImageOverlays } from "./canvas/canvasHelpers";
import { getLayerKind } from "./layerStyles";
import { getRotatedBlockBounds } from "../../../lib/blockTransform";

const ENTRY_SNAP_DISTANCE = 50;

function projectToRing(point, ring) {
  let closestPoint = null;
  let minDistance = Infinity;

  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[i + 1];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lengthSquared = dx * dx + dy * dy;
    if (lengthSquared === 0) continue;

    const t = Math.max(
      0,
      Math.min(1, ((point.lng - x1) * dx + (point.lat - y1) * dy) / lengthSquared)
    );
    const candidate = [x1 + t * dx, y1 + t * dy];
    const distance = Math.hypot(point.lng - candidate[0], point.lat - candidate[1]);
    if (distance < minDistance) {
      minDistance = distance;
      closestPoint = candidate;
    }
  }

  return minDistance <= ENTRY_SNAP_DISTANCE ? closestPoint : null;
}

export function EditorCanvas({ theme, mapData, activeBlockId, selectLayer, selectedLayerKind, entryPoints = [], setEntryPoints, isMovingBlock = false, setIsMovingBlock, onBlockMove, ...setupProps }) {
  const { selectedLayerRef, setActiveTool } = setupProps;
  const isDark = theme === "dark";
  const blockMeta = mapData?.blockMeta || {};
  const isGlobalMode = activeBlockId === "global";
  const activeBlock = !isGlobalMode ? blockMeta[activeBlockId] : null;
  const blockBounds = activeBlock?.bounds;
  const blockRotation = activeBlock?.rotation || 0;
  const rotatedBlockBounds = getRotatedBlockBounds(blockBounds, blockRotation);
  const viewBounds = computeViewBounds({
    isMovingBlock,
    isGlobalMode,
    blockMeta,
    blockBounds: rotatedBlockBounds,
  });
  const features = selectFeaturesToRender({ allFeatures: mapData?.features?.features || [], isMovingBlock, isGlobalMode, activeBlockId });
  const imageOverlays = buildImageOverlays({ blockMeta, activeBlockId, isMovingBlock, isGlobalMode, imageUrl: activeBlock?.imageUrl, blockBounds });
  const freeView = isMovingBlock || isGlobalMode;
  const markEntryPoint = useCallback((latlng) => {
    const layer = selectedLayerRef?.current;
    if (!layer || getLayerKind(layer) !== "area") return;

    const geometry = layer.toGeoJSON().geometry;
    const ring = geometry.type === "Polygon" ? geometry.coordinates[0] : [];
    const entry = projectToRing(latlng, ring);
    if (!entry) return;
    setEntryPoints((current) => {
      if (current.some(([x, y]) => Math.hypot(x - entry[0], y - entry[1]) < 2)) {
        return current;
      }
      return [...current, entry];
    });
    setActiveTool("select");
  }, [selectedLayerRef, setEntryPoints, setActiveTool]);

  return (
    <div className={`h-full w-full relative rounded-2xl sm:rounded-[28px] overflow-hidden border ${isDark ? "border-white/10" : "border-[#1B2F55]/15"}`}>
      <MapModeOverlays isMovingBlock={isMovingBlock} isGlobalMode={isGlobalMode} />
      <MapContainer
        key={`map-${activeBlockId || "empty"}`}
        crs={L.CRS.Simple}
        bounds={viewBounds}
        maxBounds={freeView ? undefined : viewBounds}
        maxBoundsViscosity={0.5}
        doubleClickZoom={false}
        minZoom={-8}
        maxZoom={3}
        zoomSnap={0.25}
        zoomDelta={0.5}
        className="h-full w-full"
        style={{ height: "100%", width: "100%", background: isDark ? "#071427" : "#edf3f9" }}
      >
        <InvalidateMapSize />
        <FitBoundsOnMode bounds={viewBounds} trigger={`${isMovingBlock}-${isGlobalMode}-${activeBlockId}`} />
        <MapImages imageOverlays={imageOverlays} />
        <MapFeatures
          features={features}
          featureGroupRef={setupProps.featureGroupRef}
          activeBlockId={activeBlockId}
          onSelectLayer={selectLayer}
          activeTool={setupProps.activeTool}
          isMovingBlock={isMovingBlock}
          isGlobalMode={isGlobalMode}
        />
        {selectedLayerKind === "area" && entryPoints.map(([x, y], index) => (
          <Marker
            key={`entry-${index}-${x}-${y}`}
            position={[y, x]}
            icon={L.divIcon({
              className: "",
              html: `<span style="display:grid;place-items:center;width:24px;height:24px;border:2px solid white;border-radius:50%;background:#D97706;color:white;font-size:14px;font-weight:700;box-shadow:0 1px 5px #0008">${index + 1}</span>`,
              iconSize: [24, 24],
              iconAnchor: [12, 12],
            })}
            interactive={false}
            keyboard={false}
          />
        ))}
        <MapReferences blockMeta={blockMeta} activeBlockId={activeBlockId} isMovingBlock={isMovingBlock} />
        {isMovingBlock && blockBounds && (
          <BlockMover blockBounds={blockBounds} rotation={blockRotation} activeBlockId={activeBlockId} onBlockMove={onBlockMove} setIsMovingBlock={setIsMovingBlock} />
        )}
        {!isMovingBlock && (
          <MapSetup {...setupProps} onEntryPoint={markEntryPoint} mapData={mapData} blockBounds={isGlobalMode ? viewBounds : rotatedBlockBounds} />
        )}
      </MapContainer>
    </div>
  );
}
