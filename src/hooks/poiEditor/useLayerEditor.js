import { useState, useRef, useEffect } from "react";
import { getLayerKind, applyDefaultLayerStyle, applySelectedLayerStyle } from "../../components/map/editor/layerStyles";
import { normalizeEntryPoints } from "../../lib/entryPoints";

export function useLayerEditor(selectedBlockId) {
  const [selectedLayerKey, setSelectedLayerKey] = useState(null);
  const [selectedLayerKind, setSelectedLayerKind] = useState(null);
  
  const [poiName, setPoiName] = useState("");
  const [poiTipo, setPoiTipo] = useState("sala");
  const [poiConectaPara, setPoiConectaPara] = useState("");
  const [poiGallery, setPoiGallery] = useState([]);
  const [poiAcessivel, setPoiAcessivel] = useState(true);
  const [entryPoints, setEntryPoints] = useState([]);

  const selectedLayerRef = useRef(null);
  const selectLayerHandlerRef = useRef(() => {});

  function selectLayer(layer) {
    if (selectedLayerRef.current && selectedLayerRef.current !== layer) {
      applyDefaultLayerStyle(selectedLayerRef.current);
    }
    selectedLayerRef.current = layer;
    applySelectedLayerStyle(layer);

    if (!layer.feature) {
      layer.feature = { type: 'Feature', properties: {} };
    }
    if (!layer.feature.properties) {
      layer.feature.properties = {};
    }
    if (!layer.feature.properties.id) {
      layer.feature.properties.id = `f-${Date.now()}`;
    }

    const currentId = layer.feature.properties.id;
    setSelectedLayerKey(currentId);
    setSelectedLayerKind(getLayerKind(layer));
    
    const props = layer.feature?.properties || {};
    setPoiName(props.name || '');
    setPoiTipo(props.tipo || 'sala');
    setPoiConectaPara(props.conectaPara || '');
    setPoiGallery(props.gallery || (props.photoUrl ? [{ photo: props.photoUrl, description: props.description || '' }] : []));
    setPoiAcessivel(props.acessivel !== false);
    setEntryPoints(normalizeEntryPoints(props));
  }

  useEffect(() => {
    selectLayerHandlerRef.current = selectLayer;
  });

  function clearPoiForm() {
    if (selectedLayerRef.current) applyDefaultLayerStyle(selectedLayerRef.current);
    selectedLayerRef.current = null;
    setSelectedLayerKey(null);
    setSelectedLayerKind(null);
    setPoiName('');
    setPoiTipo('sala');
    setPoiConectaPara('');
    setPoiGallery([]);
    setPoiAcessivel(true);
    setEntryPoints([]);
  }

  function applyPoiChanges() {
    const layer = selectedLayerRef.current;
    if (!layer) return;
    const kind = getLayerKind(layer);
    const poiId = layer.feature?.properties?.id || `f-${Date.now()}`;
    
    if (kind === 'edge') {
      layer.feature = {
        type: 'Feature',
        geometry: layer.feature?.geometry || {
          type: 'LineString',
          coordinates: layer.getLatLngs().map((p) => [p.lng, p.lat]),
        },
        properties: { id: poiId, kind: 'edge', blockId: selectedBlockId, acessivel: poiAcessivel },
      };
    } else {
      const isVertical = poiTipo === 'escada' || poiTipo === 'elevador';
      layer.feature = {
        type: 'Feature',
        properties: {
          ...(layer.feature?.properties || {}),
          id: poiId,
          kind,
          blockId: selectedBlockId,
          tipo: poiTipo,
          conectaPara: isVertical && poiConectaPara ? poiConectaPara.trim() : undefined,
          name: poiName,
          gallery: poiGallery,
          description: poiGallery[0]?.description || '',
          photoUrl: poiGallery[0]?.photo || '',
          acessivel: poiAcessivel,
          entryPoint: undefined,
          entryPoints: entryPoints.length ? entryPoints : undefined,
        },
      };
    }
    applyDefaultLayerStyle(layer);
    clearPoiForm();
  }

  return {
    selectedLayerKey, selectedLayerKind,
    poiName, setPoiName, poiTipo, setPoiTipo,
    poiConectaPara, setPoiConectaPara,
    poiGallery, setPoiGallery, poiAcessivel, setPoiAcessivel,
    entryPoints, setEntryPoints,
    selectedLayerRef, selectLayerHandlerRef, selectLayer, clearPoiForm, applyPoiChanges
  };
}