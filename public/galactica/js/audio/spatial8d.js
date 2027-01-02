/**
 * BELENTANI · GALÁCTICA — audio/spatial8d.js
 * Sonido 8D real con Web Audio: bus HRTF que orbita alrededor del oyente.
 * Sin muestras, sin API: un PannerNode en modo HRTF cuyo azimuth recorre
 * un LFO lento (órbita completa ~9 s por defecto), con altura y distancia
 * fijas para una órbita horizontal envolvente.
 */

/**
 * Crea el bus 8D. Se inserta entre la salida del compresor y el destino:
 * comp → panner(HRTF, órbita) → destination.
 * @param {AudioContext} ctx
 * @param {{speedHz?: number, radius?: number, height?: number}} opts
 */
export function create8DBus(ctx, { speedHz = 0.11, radius = 2.4, height = 0.6 } = {}) {
  const panner = ctx.createPanner();
  panner.panningModel = 'HRTF';
  panner.distanceModel = 'inverse';
  panner.refDistance = 1;
  panner.maxDistance = 12;
  panner.rolloffFactor = 0.4;
  panner.coneInnerAngle = 360;

  // oyente en el origen mirando a -Z (config por defecto del contexto)
  const l = ctx.listener;
  if (l.positionX) {
    l.positionX.value = 0;
    l.positionY.value = 0;
    l.positionZ.value = 0;
    l.forwardX.value = 0;
    l.forwardY.value = 0;
    l.forwardZ.value = -1;
    l.upX.value = 0;
    l.upY.value = 1;
    l.upZ.value = 0;
  } else if (l.setPosition) {
    l.setPosition(0, 0, 0);
    l.setOrientation(0, 0, -1, 0, 1, 0);
  }

  // órbita: dos LFO en cuadratura mueven la fuente por una circunferencia
  const oscA = ctx.createOscillator();
  const oscB = ctx.createOscillator();
  oscA.type = 'sine';
  oscB.type = 'sine';
  oscA.frequency.value = speedHz;
  oscB.frequency.value = speedHz;

  const gainA = ctx.createGain();
  gainA.gain.value = radius;
  const gainB = ctx.createGain();
  gainB.gain.value = radius;

  const offsetA = ctx.createConstantSourceNode ? ctx.createConstantSourceNode() : null;
  if (offsetA) offsetA.offset.value = 0;

  oscA.connect(gainA);
  oscB.connect(gainB);

  // cuadratura: oscB se retrasa un cuarto de periodo con un DelayNode
  const quarter = 1 / (4 * speedHz);
  const delay = ctx.createDelay(2);
  delay.delayTime.value = quarter;
  oscB.disconnect();
  oscB.connect(delay);
  delay.connect(gainB);

  if (panner.positionX) {
    gainA.connect(panner.positionX);
    gainB.connect(panner.positionZ);
    panner.positionY.value = height;
    oscA.start();
    oscB.start();
    if (offsetA) offsetA.start();
  } else {
    // fallback antiguo: órbita por intervalos con setPosition
    oscA.start();
    oscB.start();
    const t0 = ctx.currentTime;
    const iv = setInterval(() => {
      const t = ctx.currentTime - t0;
      const a = t * speedHz * Math.PI * 2;
      try {
        panner.setPosition(Math.cos(a) * radius, height, Math.sin(a) * radius);
      } catch {
        /* noop */
      }
    }, 60);
    panner._galacticaInterval = iv;
  }

  return {
    node: panner,
    setSpeed(hz) {
      const now = ctx.currentTime;
      oscA.frequency.linearRampToValueAtTime(hz, now + 0.4);
      oscB.frequency.linearRampToValueAtTime(hz, now + 0.4);
      delay.delayTime.linearRampToValueAtTime(1 / (4 * hz), now + 0.4);
    },
    dispose() {
      try {
        oscA.stop();
        oscB.stop();
      } catch {
        /* noop */
      }
      if (panner._galacticaInterval) clearInterval(panner._galacticaInterval);
      panner.disconnect();
    },
  };
}
