import { FeatureGroup, GeoJSON } from "react-leaflet";
import L from "leaflet";
import { useRef } from "react";
import { applyDefaultLayerStyle } from "../layerStyles";

/** Renderiza as features (GeoJSON) e aplica as regras de clique por modo. */
export function MapFeatures({
  features,
  featureGroupRef,
  activeBlockId,
  onSelectLayer,
  activeTool,
  isMovingBlock,
  isGlobalMode,
}) {
  const featureCollection = { type: "FeatureCollection", features };
  const interactionRef = useRef({});
  interactionRef.current = {
    activeBlockId,
    activeTool,
    isGlobalMode,
    isMovingBlock,
    onSelectLayer,
  };

  return (
    <FeatureGroup ref={featureGroupRef}>
      <GeoJSON
        key={`geojson-${isMovingBlock ? "all" : activeBlockId}-${features.length}`}
        data={featureCollection}
        onEachFeature={(feature, layer) => {
          applyDefaultLayerStyle(layer);
          layer.on("click", (e) => {
            if (e.originalEvent) L.DomEvent.stopPropagation(e.originalEvent);

            const current = interactionRef.current;
            if (current.isMovingBlock) return;
            if (current.activeTool === "entry") return;

            const featureBlockId = layer.feature?.properties?.blockId;

            // Modo global: só edita features globais
            if (current.isGlobalMode && featureBlockId !== "global") return;
            // Modo normal: só edita features do bloco ativo
            if (!current.isGlobalMode && featureBlockId !== current.activeBlockId) return;

            current.onSelectLayer(layer);
          });
        }}
      />
    </FeatureGroup>
  );
}
