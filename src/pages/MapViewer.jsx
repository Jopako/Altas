import { useEffect, useRef, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import L from "leaflet";
import { useTheme } from "../hooks/useTheme";
import { loadPublicWorkspace, loadMyWorkspace } from "../lib/workspacesStorage";
import { getFeatureCenter } from "../lib/geo";
import { ORIGEM_STYLE, DESTINO_STYLE, DEFAULT_AREA_STYLE, DEFAULT_POINT_STYLE } from "../lib/mapConstants";
import { useIndoorRoute } from "../hooks/useIndoorRoute";
import { playTextToSpeech } from '../lib/tts'
import { PageLayout, PageHeader } from "../components/PageLayout";
import { MapSplitLayout } from "../components/ui/MapSplitLayout";
import { GhostButton } from "../components/ui/GhostButton";
import { ViewerMap } from "../components/map/ViewerMap";
import { PoiCardList } from "../components/map/PoiCardList";
import { RoutePanel } from "../components/map/RoutePanel";
import { BackIcon } from "../components/icons/Icons";
import { PoiExpandedModal } from "../components/map/PoiExpandedModal";

export default function MapViewer() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [theme, setTheme] = useTheme();

  const blocoUrl = searchParams.get("bloco");
  const [blocoAtivo, setBlocoAtivo] = useState(blocoUrl || null);

  const [workspace, setWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [poiSelecionado, setPoiSelecionado] = useState(null);
  const [navOrigem, setNavOrigem] = useState(null);
  const [navDestino, setNavDestino] = useState(() => {
    try {
      const saved = localStorage.getItem('altas_nav_destino');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [alvoAtivo, setAlvoAtivo] = useState("origem");
  const [isRoutePanelOpen, setIsRoutePanelOpen] = useState(false);

  // Sincroniza navDestino com localStorage para preservar entre abas, recarregamento e scans de câmera
  useEffect(() => {
    try {
      if (navDestino) {
        localStorage.setItem('altas_nav_destino', JSON.stringify(navDestino));
      } else {
        localStorage.removeItem('altas_nav_destino');
      }
    } catch (e) {
      console.warn("Erro ao sincronizar destino com localStorage:", e);
    }
  }, [navDestino]);

  const alvoAtivoRef = useRef("origem");
  const handlePoiClickRef = useRef(null);
  const poiLayersRef = useRef(new Map());
  const processedPoiRef = useRef(null);

  const [poiExpandido, setPoiExpandido] = useState(null);

  const {
    rotaPontos,
    rotaSegmentos,
    transicoesVerticais,
    rotaTexto,
    rotaErro,
    limparRota,
    distanciaMetros,
  } = useIndoorRoute(
    workspace,
    navOrigem,
    navDestino
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError(null);
        const hasToken = !!localStorage.getItem("jwt_token");
        const ws = hasToken ? await loadMyWorkspace() : await loadPublicWorkspace();
        if (!cancelled) setWorkspace(ws);
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.error || "Erro ao carregar o workspace.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    setBlocoAtivo(blocoUrl || null);
  }, [blocoUrl]);

  // Ao carregar workspace com parâmetro ?poi={poiId} na URL (via QR Code / checkpoints)
  useEffect(() => {
    const poiIdUrl = searchParams.get("poi");
    if (!poiIdUrl) {
      processedPoiRef.current = null;
      return;
    }
    if (!workspace) return;
    if (processedPoiRef.current === poiIdUrl) return;

    // 1. Encontra o POI escaneado
    const allFeatures = workspace.features?.features || (Array.isArray(workspace.features) ? workspace.features : []);
    const poiEscaneado = allFeatures.find((f) => {
      const id = f.properties?.id || f.id;
      return String(id) === String(poiIdUrl);
    });
    if (!poiEscaneado) return;

    processedPoiRef.current = poiIdUrl;

    // 2. Abre as informações do ponto escaneado
    setPoiSelecionado(poiEscaneado);
    setPoiExpandido(poiEscaneado);

    // 3. Recupera o destino salvo (se existir)
    const savedDestino = (() => {
      try {
        const savedDestinoStr = localStorage.getItem('altas_nav_destino');
        return savedDestinoStr ? JSON.parse(savedDestinoStr) : null;
      } catch {
        return null;
      }
    })();

    // Suporte a transição multi-piso na escada/elevador (Etapa 8):
    // Se escanear escada/elevador com conectaPara e o destino salvo estiver no piso conectado,
    // transiciona a origem e o bloco ativo diretamente para o andar conectado.
    let pontoOrigemFinal = poiEscaneado;
    let blocoFinal = poiEscaneado.properties?.blockId || blocoUrl;

    if (
      savedDestino &&
      poiEscaneado.properties?.conectaPara &&
      (poiEscaneado.properties?.tipo === 'escada' || poiEscaneado.properties?.tipo === 'elevador')
    ) {
      const pontoConectado = allFeatures.find(
        (f) =>
          f.properties?.id === poiEscaneado.properties?.conectaPara ||
          f.properties?.name === poiEscaneado.properties?.conectaPara
      );
      const destinoBlockId = savedDestino.feature?.properties?.blockId;

      if (pontoConectado && destinoBlockId === pontoConectado.properties?.blockId) {
        pontoOrigemFinal = pontoConectado;
        blocoFinal = pontoConectado.properties?.blockId;
      }
    }

    if (blocoFinal) {
      setBlocoAtivo(blocoFinal);
    }

    const center = getFeatureCenter(pontoOrigemFinal);
    const navOrigemObj = {
      id: pontoOrigemFinal.properties?.id,
      name: pontoOrigemFinal.properties?.name || "Local atual",
      lng: center?.lng,
      lat: center?.lat,
      feature: pontoOrigemFinal,
    };

    if (!savedDestino) {
      // CENÁRIO A: Primeiro scan. Define como Origem e abre rota para escolher destino.
      setNavOrigem(navOrigemObj);
      setAlvoAtivo("destino");
      setIsRoutePanelOpen(true);
    } else {
      // CENÁRIO B: Já tem um destino, escaneou um QR intermediário, escada ou final.
      if (String(savedDestino.id) === String(poiEscaneado.properties?.id)) {
        // ELE CHEGOU!
        alert(`Você chegou ao seu destino: ${poiEscaneado.properties?.name || "Destino"}!`);
        setNavDestino(null);
        setNavOrigem(null);
        localStorage.removeItem('altas_nav_destino');
        limparRota();
      } else {
        // Checkpoint no meio do caminho / escada. Atualiza a origem e mantém o destino.
        setNavDestino(savedDestino);
        setNavOrigem(navOrigemObj);
        setAlvoAtivo("destino");
        setIsRoutePanelOpen(true);
      }
    }
  }, [workspace, searchParams, blocoUrl, limparRota]);

  useEffect(() => {
    alvoAtivoRef.current = alvoAtivo;
  }, [alvoAtivo]);

  useEffect(() => {
    handlePoiClickRef.current = (poi) => {
      if (!isRoutePanelOpen) {
        setPoiSelecionado(poi.feature || null);
        // CORREÇÃO: Abre o modal de forma síncrona sem setTimeout para evitar desincronização de estado
        setPoiExpandido(poi.feature || null);
        return;
      }
      if (alvoAtivoRef.current === "origem") {
        if (navDestino?.id === poi.id) setNavDestino(null);
        setNavOrigem(poi);
      } else {
        if (navOrigem?.id === poi.id) return;
        setNavDestino(poi);
      }
      setPoiSelecionado(poi.feature || null);
    };
  }, [navOrigem, navDestino, isRoutePanelOpen]);

  useEffect(() => {
    poiLayersRef.current.forEach((layer, key) => {
      const isOrigem = navOrigem?.id === key;
      const isDestino = navDestino?.id === key;
      if (isOrigem || isDestino) {
        const style = isOrigem ? ORIGEM_STYLE : DESTINO_STYLE;
        if (layer.setStyle) layer.setStyle(style);
        if (layer.setRadius) layer.setStyle({ ...style, radius: 9 });
        layer.setZIndexOffset?.(1000);
      } else {
        if (layer.setStyle) {
          layer.setStyle(layer instanceof L.CircleMarker ? DEFAULT_POINT_STYLE : DEFAULT_AREA_STYLE);
        }
        layer.setZIndexOffset?.(0);
      }
    });
  }, [navOrigem, navDestino]);

  function handleBlocoClick(blockId) {
    setBlocoAtivo(blockId);
    if (blockId) {
      navigate(`/map-viewer?bloco=${blockId}`, { replace: true });
    } else {
      navigate("/map-viewer", { replace: true });
    }
  }

  function handleCardClick(poiFeature) {
    const center = getFeatureCenter(poiFeature);
    handlePoiClickRef.current?.({
      id: poiFeature.properties?.id,
      name: poiFeature.properties?.name,
      lng: center?.lng,
      lat: center?.lat,
      feature: poiFeature,
    });
    if (!isRoutePanelOpen) setPoiExpandido(poiFeature);
  }

  function handleResetRoute() {
    setNavOrigem(null);
    setNavDestino(null);
    try {
      localStorage.removeItem('altas_nav_destino');
    } catch (err) {
      console.warn("Erro ao limpar destino salvo:", err);
    }
    limparRota();
    setAlvoAtivo("origem");
    setPoiSelecionado(null);
    setPoiExpandido(null);
  }

  if (loading) return <div className="p-10 text-center text-white">Carregando workspace...</div>;
  if (error) return <div className="p-10 text-center text-red-500">{error}</div>;
  if (!workspace) return null;

  const allFeatures = workspace.features?.features || [];
  
  const uniqueFeaturesMap = new Map();
  allFeatures.forEach((f, index) => {
    const id = f.properties?.id || `no-id-${index}`;
    uniqueFeaturesMap.set(id, f); 
  });
  const featuresUnicas = Array.from(uniqueFeaturesMap.values());

  const featuresAtivas = blocoAtivo
    ? featuresUnicas.filter((f) => f.properties?.blockId === blocoAtivo)
    : featuresUnicas;

  const areas = featuresAtivas.filter(
    (f) => f.geometry?.type === "Polygon" && !(f.properties?.kind === "edge" || f.properties?.tipo === "corredor")
  );
  const pontos = featuresAtivas.filter((f) => f.geometry?.type === "Point");
  const corredores = featuresAtivas.filter(
    (f) => f.properties?.kind === "edge" || f.properties?.tipo === "corredor"
  );
  const listaPois = [...areas, ...pontos].filter((f) => f.properties?.name);

  const todasAreas = featuresUnicas.filter(
    (f) => f.geometry?.type === "Polygon" && !(f.properties?.kind === "edge" || f.properties?.tipo === "corredor")
  );
  const todosPontos = featuresUnicas.filter((f) => f.geometry?.type === "Point");
  const todosPoisParaRota = [...todasAreas, ...todosPontos].filter((f) => f.properties?.name);

  return (
    <PageLayout theme={theme} fullBleed>
      <PageHeader theme={theme} setTheme={setTheme} />
      <div className="relative z-10 px-4 sm:px-10 pt-3 pb-5">
        <GhostButton theme={theme} variant="overlay" size="sm" onClick={() => navigate("/map-gallery")}>
          <BackIcon className="h-4 w-4 shrink-0" /> Voltar aos Blocos
        </GhostButton>
      </div>

      <MapSplitLayout
        theme={theme}
        panelPosition="right"
        panelWidth="viewer"
        map={
          <ViewerMap
            key={theme}
            theme={theme}
            workspace={workspace}
            blocoAtivo={blocoAtivo}
            onBlocoClick={handleBlocoClick}
            corredores={corredores}
            areas={areas}
            pontos={pontos}
            navOrigem={navOrigem}
            navDestino={navDestino}
            rotaPontos={rotaPontos}
            rotaSegmentos={rotaSegmentos}
            transicoesVerticais={transicoesVerticais}
            poiLayersRef={poiLayersRef}
            handlePoiClickRef={handlePoiClickRef}
            poiSelecionado={poiSelecionado}
            isRoutePanelOpen={isRoutePanelOpen}
          />
        }
        panel={
          <div className="flex flex-col gap-4">
            {blocoAtivo && (
              <div className={`p-3 rounded-xl flex items-center justify-between text-sm font-bold shadow-sm ${
                theme === "dark" ? "bg-[#4A7FD4]/20 text-white border border-[#4A7FD4]/30" : "bg-[#3F64A6]/10 text-[#1B2F55] border border-[#3F64A6]/20"
              }`}>
                <span className="truncate pr-2">{workspace.blockMeta?.[blocoAtivo]?.name || blocoAtivo}</span>
                <button
                  onClick={() => handleBlocoClick(null)}
                  className="text-[11px] underline opacity-70 hover:opacity-100 cursor-pointer whitespace-nowrap"
                >
                  Ver todos
                </button>
              </div>
            )}

            <PoiCardList
              theme={theme}
              pois={listaPois}
              poiSelecionado={poiSelecionado}
              onSelectPoi={handleCardClick}
              onOuvir={async (poi) => {
                // Monta o texto juntando o nome e a descrição
                const nome = poi.properties?.name || 'Local sem nome';
                const descricao = poi.properties?.gallery?.[0]?.description || poi.properties?.description || '';
                
                // Se tiver descrição, fala "Nome. Descrição". Se não, fala só o nome.
                const textoParaFalar = descricao 
                  ? `${nome}. ${descricao}` 
                  : `${nome}. Sem descrição cadastrada.`;

                try {
                  // Chama a API de TTS (lembre-se de importar playTextToSpeech no topo do MapViewer)
                  await playTextToSpeech(textoParaFalar);
                } catch {
                  alert("Erro ao reproduzir o áudio.");
                }
              }}
            />

            {todosPoisParaRota.length >= 1 && (
              <RoutePanel
                theme={theme}
                listaPois={todosPoisParaRota}
                alvoAtivo={alvoAtivo}
                setAlvoAtivo={setAlvoAtivo}
                navOrigem={navOrigem}
                navDestino={navDestino}
                setNavOrigem={setNavOrigem}
                setNavDestino={setNavDestino}
                setPoiSelecionado={setPoiSelecionado}
                rotaPontos={rotaPontos}
                rotaSegmentos={rotaSegmentos}
                transicoesVerticais={transicoesVerticais}
                rotaErro={rotaErro}
                rotaTexto={rotaTexto}
                distanciaMetros={distanciaMetros}
                onOuvirRota={async () => {
                  try {
                    await playTextToSpeech(rotaTexto);
                  } catch {
                    alert("Audiodescrição da rota: " + (rotaTexto || ""));
                  }
                }}
                onLimpar={handleResetRoute}
                isOpen={isRoutePanelOpen}
                setIsOpen={setIsRoutePanelOpen}
              />
            )}
          </div>
        }
      />
      
      {poiExpandido && (
        <PoiExpandedModal
          theme={theme}
          poi={poiExpandido}
          onClose={() => setPoiExpandido(null)}
        />
      )}
    </PageLayout>
  );
}