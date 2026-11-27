import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';

const RotatedImageOverlayLayer = L.ImageOverlay.extend({
  initialize(url, bounds, options = {}) {
    this._rotation = options.rotation || 0;
    L.ImageOverlay.prototype.initialize.call(this, url, bounds, options);
  },

  onAdd(map) {
    L.ImageOverlay.prototype.onAdd.call(this, map);
    this.on('load', this._applyRotation, this);
    this._applyRotation();
  },

  onRemove(map) {
    this.off('load', this._applyRotation, this);
    L.ImageOverlay.prototype.onRemove.call(this, map);
  },

  _reset() {
    L.ImageOverlay.prototype._reset.call(this);
    this._applyRotation();
  },

  _animateZoom(event) {
    L.ImageOverlay.prototype._animateZoom.call(this, event);
    this._applyRotation();
  },

  setRotation(rotation) {
    this._rotation = rotation || 0;
    this._reset();
    return this;
  },

  _applyRotation() {
    const image = this.getElement();
    if (!image) return;

    const transform = image.style.transform.replace(/\srotate\([^)]*\)$/, '');
    image.style.transformOrigin = 'center center';
    image.style.transform = this._rotation
      ? `${transform} rotate(${this._rotation}deg)`
      : transform;
  },
});

export function RotatedImageOverlay({ url, bounds, rotation = 0, opacity = 1, zIndex }) {
  const map = useMap();
  const layerRef = useRef(null);
  const propsRef = useRef({ url, bounds, rotation, opacity, zIndex });
  const boundsRef = useRef(bounds);
  propsRef.current = { url, bounds, rotation, opacity, zIndex };
  boundsRef.current = bounds;
  const boundsKey = Array.isArray(bounds)
    ? `${bounds[0][0]},${bounds[0][1]},${bounds[1][0]},${bounds[1][1]}`
    : (() => {
        const southWest = bounds.getSouthWest();
        const northEast = bounds.getNorthEast();
        return `${southWest.lat},${southWest.lng},${northEast.lat},${northEast.lng}`;
      })();

  useEffect(() => {
    const currentProps = propsRef.current;
    const layer = new RotatedImageOverlayLayer(currentProps.url, currentProps.bounds, {
      rotation: currentProps.rotation,
      opacity: currentProps.opacity,
      zIndex: currentProps.zIndex,
    });
    layer.addTo(map);
    layerRef.current = layer;

    return () => {
      layer.remove();
      layerRef.current = null;
    };
  }, [map, url]);

  useEffect(() => {
    layerRef.current?.setBounds(boundsRef.current);
  }, [boundsKey]);

  useEffect(() => {
    layerRef.current?.setRotation(rotation);
  }, [rotation]);

  useEffect(() => {
    layerRef.current?.setOpacity(opacity);
  }, [opacity]);

  useEffect(() => {
    if (zIndex != null) layerRef.current?.setZIndex(zIndex);
  }, [zIndex]);

  return null;
}
