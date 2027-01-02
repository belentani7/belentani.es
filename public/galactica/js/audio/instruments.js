/**
 * BELENTANI · GALÁCTICA — audio/instruments.js
 * Síntesis Web Audio sin muestras ni claves: cada voz se construye
 * nodo a nodo. Buses compartidos: dry, delaySend, reverbSend, master.
 * Todas las funciones son puras respecto al contexto recibido, de modo
 * que el mismo arreglo puede programarse en vivo o renderizarse offline.
 */

/** Curva de saturación tanh para el drive del bajo. */
function driveCurve(amount = 3) {
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
  }
  return curve;
}

/** Impulso de reverb generado (ruido estéreo con decaimiento). */
export function makeImpulse(ctx, seconds = 2.6, decay = 3.2) {
  const rate = ctx.sampleRate;
  const len = Math.max(1, Math.floor(rate * seconds));
  const buf = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * (1 - t * 0.2);
    }
  }
  return buf;
}

/** Ruido blanco reutilizable por contexto. */
export function makeNoise(ctx, seconds = 2) {
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * seconds);
  const buf = ctx.createBuffer(1, len, rate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

/**
 * Crea la cadena maestra. Devuelve buses + nodos de control.
 * master → compresor → destino; envíos a delay y reverb.
 */
export function createBuses(ctx, { volumeDb = -9 } = {}) {
  const master = ctx.createGain();
  master.gain.value = dBToLin(volumeDb);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 24;
  comp.ratio.value = 3.2;
  comp.attack.value = 0.006;
  comp.release.value = 0.22;
  master.connect(comp);
  comp.connect(ctx.destination);

  const dry = ctx.createGain();
  dry.connect(master);

  // delay con realimentación filtrada
  const delaySend = ctx.createGain();
  const delay = ctx.createDelay(1.2);
  delay.delayTime.value = 0.395; // corchea punteada aprox a 76 BPM
  const fb = ctx.createGain();
  fb.gain.value = 0.42;
  const delayTone = ctx.createBiquadFilter();
  delayTone.type = 'lowpass';
  delayTone.frequency.value = 2600;
  delaySend.connect(delay);
  delay.connect(delayTone);
  delayTone.connect(fb);
  fb.connect(delay);
  delayTone.connect(master);

  // reverb por convolución generada
  const reverbSend = ctx.createGain();
  const reverb = ctx.createConvolver();
  reverb.buffer = makeImpulse(ctx);
  reverbSend.connect(reverb);
  reverb.connect(master);

  return { ctx, master, comp, dry, delaySend, reverbSend, delay, reverb };
}

export function dBToLin(db) {
  return Math.pow(10, db / 20);
}

/* ============ VOCES ============ */

/** Bombo sintetizado: seno con caída de tono + click. */
export function kick(b, t, { vel = 1 } = {}) {
  const { ctx } = b;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(155, t);
  osc.frequency.exponentialRampToValueAtTime(44, t + 0.13);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.9 * vel, t + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  osc.connect(gain);
  gain.connect(b.dry);
  osc.start(t);
  osc.stop(t + 0.34);
}

/** Caja: ruido filtrado + tono corto. */
export function snare(b, t, { vel = 0.8, noiseBuf } = {}) {
  const { ctx } = b;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf || makeNoise(ctx, 0.4);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1900;
  bp.Q.value = 0.9;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.5 * vel, t + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
  src.connect(bp);
  bp.connect(gain);
  gain.connect(b.dry);
  gain.connect(b.reverbSend);
  src.start(t);
  src.stop(t + 0.22);

  const tone = ctx.createOscillator();
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(196, t);
  const tg = ctx.createGain();
  tg.gain.setValueAtTime(0.0001, t);
  tg.gain.exponentialRampToValueAtTime(0.22 * vel, t + 0.002);
  tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  tone.connect(tg);
  tg.connect(b.dry);
  tone.start(t);
  tone.stop(t + 0.1);
}

/** Hi-hat sintetizado (cerrado/abierto). */
export function hat(b, t, { open = false, vel = 0.5, noiseBuf } = {}) {
  const { ctx } = b;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf || makeNoise(ctx, 0.5);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 7200;
  const gain = ctx.createGain();
  const dur = open ? 0.26 : 0.055;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.32 * vel, t + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(hp);
  hp.connect(gain);
  gain.connect(b.dry);
  src.start(t);
  src.stop(t + dur + 0.02);
}

/** Bajo sub con drive: el corazón trap-soul del cánon. */
export function bass(b, t, dur, hz, { vel = 0.9, drive = 2.2 } = {}) {
  const { ctx } = b;
  const sine = ctx.createOscillator();
  sine.type = 'sine';
  sine.frequency.value = hz;
  const saw = ctx.createOscillator();
  saw.type = 'sawtooth';
  saw.frequency.value = hz;
  const sawGain = ctx.createGain();
  sawGain.gain.value = 0.24;

  const shaper = ctx.createWaveShaper();
  shaper.curve = driveCurve(drive);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(560, t);
  lp.frequency.exponentialRampToValueAtTime(210, t + Math.min(dur, 0.6));
  lp.Q.value = 2.2;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.62 * vel, t + 0.012);
  gain.gain.setValueAtTime(0.62 * vel, t + dur * 0.7);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

  sine.connect(shaper);
  saw.connect(sawGain);
  sawGain.connect(shaper);
  shaper.connect(lp);
  lp.connect(gain);
  gain.connect(b.dry);
  sine.start(t);
  saw.start(t);
  sine.stop(t + dur + 0.05);
  saw.stop(t + dur + 0.05);
}

/** Pad: sierras desafinadas con ataque lento y filtro respirando. */
export function pad(b, t, dur, hzList, { vel = 0.5 } = {}) {
  const { ctx } = b;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(500, t);
  lp.frequency.linearRampToValueAtTime(1500 + 700 * Math.min(vel, 1), t + dur * 0.5);
  lp.frequency.linearRampToValueAtTime(420, t + dur);
  lp.Q.value = 1.1;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.16 * vel, t + Math.min(1.4, dur * 0.35));
  gain.gain.setValueAtTime(0.16 * vel, t + dur * 0.75);
  gain.gain.linearRampToValueAtTime(0.0001, t + dur);
  lp.connect(gain);
  gain.connect(b.dry);
  gain.connect(b.reverbSend);

  hzList.forEach((hz, i) => {
    [-6, 5].forEach((detune) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.value = hz;
      osc.detune.value = detune;
      osc.connect(lp);
      osc.start(t);
      osc.stop(t + dur + 0.1);
    });
  });
}

/** Pluck: púa suave para arpegios. */
export function pluck(b, t, dur, hz, { vel = 0.45 } = {}) {
  const { ctx } = b;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.value = hz;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(hz * 2.4, t);
  bp.frequency.exponentialRampToValueAtTime(hz * 1.1, t + dur * 0.6);
  bp.Q.value = 2.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.4 * vel, t + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(bp);
  bp.connect(gain);
  gain.connect(b.dry);
  gain.connect(b.delaySend);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

/** Lead FM: portadora + moduladora con vibrato, para frases del coro. */
export function fmLead(b, t, dur, hz, { vel = 0.4, ratio = 2.01, index = 3.2 } = {}) {
  const { ctx } = b;
  const carrier = ctx.createOscillator();
  carrier.type = 'sine';
  carrier.frequency.value = hz;
  const mod = ctx.createOscillator();
  mod.type = 'sine';
  mod.frequency.value = hz * ratio;
  const modGain = ctx.createGain();
  modGain.gain.setValueAtTime(hz * index, t);
  modGain.gain.exponentialRampToValueAtTime(hz * 0.4, t + dur * 0.8);
  mod.connect(modGain);
  modGain.connect(carrier.frequency);

  const vib = ctx.createOscillator();
  vib.type = 'sine';
  vib.frequency.value = 5.4;
  const vibGain = ctx.createGain();
  vibGain.gain.value = hz * 0.006;
  vib.connect(vibGain);
  vibGain.connect(carrier.frequency);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.3 * vel, t + 0.02);
  gain.gain.setValueAtTime(0.3 * vel, t + dur * 0.6);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  carrier.connect(gain);
  gain.connect(b.dry);
  gain.connect(b.delaySend);
  gain.connect(b.reverbSend);
  carrier.start(t);
  mod.start(t);
  vib.start(t);
  carrier.stop(t + dur + 0.05);
  mod.stop(t + dur + 0.05);
  vib.stop(t + dur + 0.05);
}

/**
 * Voz alien: sierra → tres formantes paralelados que barren (vocale
 * no humano). Sílabas cortas con glissando: el idioma del enjambre.
 */
export function alienVox(b, t, dur, hz, { vel = 0.5, formantScale = 1 } = {}) {
  const { ctx } = b;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(hz * 0.92, t);
  osc.frequency.exponentialRampToValueAtTime(hz, t + dur * 0.3);
  osc.frequency.exponentialRampToValueAtTime(hz * 0.88, t + dur);

  const vib = ctx.createOscillator();
  vib.frequency.value = 6.3;
  const vibGain = ctx.createGain();
  vibGain.gain.value = hz * 0.012;
  vib.connect(vibGain);
  vibGain.connect(osc.frequency);

  const formants = [
    { f: 780 * formantScale, q: 9, g: 1.0 },
    { f: 1240 * formantScale, q: 11, g: 0.62 },
    { f: 2680 * formantScale, q: 13, g: 0.4 },
  ];
  const out = ctx.createGain();
  formants.forEach(({ f, q, g }) => {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(f * 0.8, t);
    bp.frequency.linearRampToValueAtTime(f * 1.22, t + dur * 0.55);
    bp.frequency.linearRampToValueAtTime(f, t + dur);
    bp.Q.value = q;
    const fg = ctx.createGain();
    fg.gain.value = g;
    osc.connect(bp);
    bp.connect(fg);
    fg.connect(out);
  });

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.34 * vel, t + 0.03);
  gain.gain.setValueAtTime(0.34 * vel, t + dur * 0.7);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  out.connect(gain);
  gain.connect(b.dry);
  gain.connect(b.reverbSend);
  gain.connect(b.delaySend);
  osc.start(t);
  vib.start(t);
  osc.stop(t + dur + 0.05);
  vib.stop(t + dur + 0.05);
}

/** Riser de ruido: transición entre secciones. */
export function riser(b, t, dur, { vel = 0.5 } = {}) {
  const { ctx } = b;
  const src = ctx.createBufferSource();
  src.buffer = makeNoise(ctx, Math.max(2, dur));
  src.loop = true;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(300, t);
  bp.frequency.exponentialRampToValueAtTime(5800, t + dur);
  bp.Q.value = 1.6;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.2 * vel, t + dur * 0.85);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
  src.connect(bp);
  bp.connect(gain);
  gain.connect(b.dry);
  gain.connect(b.reverbSend);
  src.start(t);
  src.stop(t + dur + 0.12);
}

/** Drone ambiental del mapa: Fa# sub + quinta flotante. */
export function drone(b, t, rootHz, { vel = 0.16 } = {}) {
  const { ctx } = b;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(vel, t + 4);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 320;
  lp.connect(gain);
  gain.connect(b.dry);
  gain.connect(b.reverbSend);

  [1, 1.5, 2.02].forEach((mult, i) => {
    const osc = ctx.createOscillator();
    osc.type = i === 2 ? 'triangle' : 'sine';
    osc.frequency.value = rootHz * mult;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07 + i * 0.04;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.6 + i;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.detune);
    lfo.start(t);
    osc.connect(lp);
    osc.start(t);
    // no se detiene: es un drone; se corta al parar el bus
    osc._galacticaPersistent = true;
    lfo._galacticaPersistent = true;
  });
  return { gain, stop: (when) => gain.gain.linearRampToValueAtTime(0.0001, when) };
}
