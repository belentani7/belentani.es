/**
 * BELENTANI · GALÁCTICA — world/sectors.js
 * Registro canónico de los 12 sectores del universo.
 * Ningún sector es bíblico: JUDAS se reinterpreta como parábola cósmica
 * (la estrella traidora, la economía de la inocencia, el tiempo recuperado),
 * conforme al protocolo del CONTEXTO MESTRE: no usar metáforas religiosas
 * como afirmaciones sobrenaturales literales.
 */

import { armPosition } from './galaxy.js';
import { PALETTE } from '../config.js';

const mk = (key, num, kicker, title, color, vignette, pattern, arm, t, opts = {}) => ({
  key,
  num,
  kicker,
  title,
  color,
  vignette,
  pattern,
  position: armPosition(arm % 3, t, parseInt(num, 36) || 1),
  studio: !!opts.studio,
  studioRoute: opts.studioRoute || null,
  zion: !!opts.zion,
  zionRoute: opts.zionRoute || null,
});

export const SECTORS = [
  mk('mediodia', '00', 'PRÓLOGO', 'El mediodía del desierto', PALETTE.desert, 'mediodia', 0, 0, 0.06),
  mk('santo', '01', 'CAPÍTULO I', 'La fabricación del santo', PALETTE.gold, 'santo', 1, 1, 0.14),
  mk('excepcion', '02', 'CAPÍTULO II', 'El hombre convertido en excepción', PALETTE.violet, 'excepcion', 2, 2, 0.22),
  mk('moneda', '03', 'CAPÍTULO III', 'La economía de la inocencia', PALETTE.gold, 'moneda', 3, 0, 0.32),
  mk('espectaculo', '04', 'CAPÍTULO IV', 'El espectáculo del sufrimiento', PALETTE.judasRed, 'espectaculo', 4, 1, 0.42),
  mk('evidencia', '05', 'CAPÍTULO V', 'Cuando la evidencia deja de ser suficiente', [0.45, 0.85, 0.95], 'evidencia', 5, 2, 0.52),
  mk('estrella', '06', 'CAPÍTULO VI', 'La estrella sin remordimiento', PALETTE.judasRed, 'estrella', 6, 0, 0.62),
  mk('espejo', '07', 'CAPÍTULO VII', 'La tentación del espejo', [0.72, 0.74, 0.85], 'espejo', 7, 1, 0.72),
  mk('ultima', '08', 'CAPÍTULO VIII', 'La última propiedad', PALETTE.gold, 'ultima', 8, 2, 0.82),
  mk('epilogo', '09', 'EPÍLOGO', 'Después del juicio', [1.0, 0.88, 0.7], 'epilogo', 9, 0, 0.93),
  mk('estudio', 'ES', 'LABORATORIO', 'Estudio Alien — sin clave API', PALETTE.alien, 'estudio', 10, 1, 0.55, {
    studio: true,
    studioRoute: '/estudio-alien',
  }),
  mk('zion', 'ZΩ', 'PROTOCOLO OMEGA', 'ZION — planeta bioeléctrico 432 Hz', [0.45, 1.0, 0.78], 'zion', 11, 2, 0.4, {
    zion: true,
    zionRoute: '/zion/',
  }),
];

export function sectorIndex(key) {
  return SECTORS.findIndex((s) => s.key === key);
}

/** Construye la lista de marcadores para Galaxy.setMarkers(). */
export function markerList() {
  return SECTORS.map((s) => ({
    position: s.position,
    color: s.color,
    sector: s,
  }));
}
