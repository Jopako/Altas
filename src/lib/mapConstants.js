export const MAP_BOUNDS = [
  [0, 0],
  [1000, 800] 
]; 

// Leve preenchimento para manter a planta visível sob as áreas mapeadas.
export const DEFAULT_AREA_STYLE = {
  color: '#64748B',
  weight: 1.25,
  fillColor: '#DBEAFE',
  fillOpacity: 0.16,
};

export const ORIGEM_AREA_STYLE = {
  ...DEFAULT_AREA_STYLE,
  color: '#15803D',
  weight: 3,
  fillColor: '#86EFAC',
  fillOpacity: 0.36,
};

export const DESTINO_AREA_STYLE = {
  ...DEFAULT_AREA_STYLE,
  color: '#1D4ED8',
  weight: 3,
  fillColor: '#93C5FD',
  fillOpacity: 0.4,
};

export const DEFAULT_CORRIDOR_STYLE = {
  color: '#64748B',
  weight: 1.25,
  opacity: 0.78,
  fillColor: '#CBD5E1',
  fillOpacity: 0.62,
  lineCap: 'round',
  lineJoin: 'round',
};

export const AUTO_CORRIDOR_STYLE = {
  color: '#94A3B8',
  weight: 1.25,
  opacity: 0.4,
  fillColor: '#94A3B8',
  fillOpacity: 0.08,
  lineCap: 'round',
  lineJoin: 'round',
};

export const DEFAULT_CORRIDOR_LINE_STYLE = {
  color: '#A8BED8',
  weight: 3,
  opacity: 0.78,
  lineCap: 'round',
  lineJoin: 'round',
};

export const DEFAULT_POINT_STYLE = {
  radius: 7,
  color: '#FFFFFF',
  weight: 2,
  fillColor: '#1D4ED8',
  fillOpacity: 1,
};

export const ORIGEM_STYLE = {
  radius: 9,
  color: '#FFFFFF',
  weight: 3,
  fillColor: '#15803D',
  fillOpacity: 1,
};

export const DESTINO_STYLE = {
  radius: 9,
  color: '#FFFFFF',
  weight: 3,
  fillColor: '#1D4ED8',
  fillOpacity: 1,
};