'use client';

import { useEffect, useRef } from 'react';

type Phase = 'loading' | 'flight' | 'done';

/** Original low-level ambient sound; only moving sources are spatialized. */
export function useSpatialEntryAudio(phase: Phase) {
  const context = useRef<AudioContext | null>(null);
  const phaseRef = useRef<Phase>(phase);
  const flightStart = useRef(0);
  const started = useRef(false);
  useEffect(() => {
    phaseRef.current = phase;
    if (phase === 'flight') flightStart.current = performance.now();
    if (phase === 'done') {
      void context.current?.close().catch(() => undefined);
      context.current = null;
      started.current = false;
      return;
    }
    const activate = () => {
      if (typeof AudioContext === 'undefined' || phaseRef.current === 'done') return;
      try {
        const ctx = context.current ?? (context.current = new AudioContext());
        const play = () => {
          if (context.current !== ctx || phaseRef.current !== 'flight' || started.current || ctx.state !== 'running') return;
          const duration = Math.max(0, 7.8 - (performance.now() - flightStart.current) / 1000);
          if (duration < 0.5) return;
          started.current = true;
          const now = ctx.currentTime;
          const master = ctx.createGain();
          master.gain.setValueAtTime(0.0001, now);
          master.gain.exponentialRampToValueAtTime(0.065, now + 0.35);
          master.gain.exponentialRampToValueAtTime(0.0001, now + duration);
          master.connect(ctx.destination);
          [55, 82.4, 164.8].forEach((frequency, index) => {
            const voice = ctx.createOscillator();
            const gain = ctx.createGain();
            voice.type = 'sine';
            voice.frequency.value = frequency;
            gain.gain.value = index === 0 ? 0.45 : 0.22;
            voice.connect(gain);
            if (index === 0) gain.connect(master);
            else {
              const panner = ctx.createPanner();
              panner.panningModel = 'HRTF';
              panner.distanceModel = 'inverse';
              panner.refDistance = 1;
              const x = new Float32Array(64), z = new Float32Array(64), y = new Float32Array(64);
              for (let i = 0; i < x.length; i++) {
                const angle = i / (x.length - 1) * Math.PI * 3 + index * Math.PI;
                x[i] = Math.sin(angle) * 1.4;
                z[i] = Math.cos(angle) * 1.4;
                y[i] = 0.35 * Math.sin(angle * 0.5);
              }
              panner.positionX.setValueCurveAtTime(x, now, duration);
              panner.positionY.setValueCurveAtTime(y, now, duration);
              panner.positionZ.setValueCurveAtTime(z, now, duration);
              gain.connect(panner);
              panner.connect(master);
            }
            voice.start(now);
            voice.stop(now + duration);
          });
        };
        if (ctx.state === 'running') play();
        else void ctx.resume().then(play).catch(() => undefined);
      } catch { /* The visual flight remains available without audio. */ }
    };
    window.addEventListener('pointerdown', activate);
    window.addEventListener('keydown', activate);
    // Browsers with autoplay permission can play without a gesture.
    if (phase === 'flight') activate();
    return () => {
      window.removeEventListener('pointerdown', activate);
      window.removeEventListener('keydown', activate);
    };
  }, [phase]);
  useEffect(() => () => {
    void context.current?.close().catch(() => undefined);
    context.current = null;
  }, []);
}
