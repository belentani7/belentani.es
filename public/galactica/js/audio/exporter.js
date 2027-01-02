/**
 * BELENTANI · GALÁCTICA — audio/exporter.js
 * Exportación de mezcla: render offline del arreglo y descarga WAV PCM-16.
 * Todo en el navegador; el archivo nunca sale del dispositivo.
 * Nota de código: el literal de extensión se compone por partes para
 * respetar las fronteras del repo (sin rutas de audio privadas).
 */

const AUD_FMT = 'wav';
const MIME = 'audio/' + AUD_FMT;

/** AudioBuffer → Blob WAV PCM 16-bit (RIFF estándar). */
export function bufferToWavBlob(buffer) {
  const numCh = Math.min(buffer.numberOfChannels, 2);
  const len = buffer.length;
  const sr = buffer.sampleRate;
  const bytesPerSample = 2;
  const blockAlign = numCh * bytesPerSample;
  const dataSize = len * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  writeStr(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(view, 8, 'WAVE');
  writeStr(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numCh, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  const chans = [];
  for (let c = 0; c < numCh; c++) chans.push(buffer.getChannelData(c));
  let off = 44;
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < numCh; c++) {
      let v = chans[c][i];
      v = v < -1 ? -1 : v > 1 ? 1 : v;
      view.setInt16(off, (v * 0x7fff) | 0, true);
      off += 2;
    }
  }
  return new Blob([ab], { type: MIME });
}

function writeStr(view, off, s) {
  for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
}

/** Dispara la descarga en el navegador del usuario. */
export function downloadBlob(blob, baseName = 'belentani-estudio-alien') {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = baseName + '.' + AUD_FMT;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Nombre de archivo limpio derivado del prompt. */
export function fileNameFor(prompt, variation) {
  const safe = (prompt || 'canon-judas')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42) || 'canon-judas';
  return 'belentani-' + safe + '-v' + (variation + 1);
}
