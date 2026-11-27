import { RotatedImageOverlay } from "../../RotatedImageOverlay";

/** Renderiza as imagens de fundo dos blocos (opacidade definida pelo modo). */
export function MapImages({ imageOverlays }) {
  return imageOverlays.map((img) => (
    <RotatedImageOverlay
      key={`img-${img.id}-${img.rotation || 0}`}
      url={img.url}
      bounds={img.bounds}
      opacity={img.opacity}
      zIndex={img.zIndex}
      rotation={img.rotation}
    />
  ));
}
