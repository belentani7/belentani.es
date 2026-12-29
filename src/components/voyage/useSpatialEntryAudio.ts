'use client';

import { useEffect, useRef } from 'react';
import { ENTRY_SECONDS } from './entryTimeline';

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
          const elapsed = Math.max(0, (performance.now() - flightStart.current) / 1000);
          const duration = Math.max(0, ENTRY_SECONDS - 0.2 - elapsed);
          if (duration < 0.5) return;
          started.current = true;
          const now = ctx.currentTime;
          const master = ctx.createGain();
          master.gain.setValueAtTime(0.0001, now);
          master.gain.exponentialRampToValueAtTime(0.065, now + 0.35);
          master.gain.exponentialRampToValueAtTime(0.0001, now + duration);
          const compressor=ctx.createDynamicsCompressor();
          compressor.threshold.value=-16;compressor.ratio.value=3;
          master.connect(compressor).connect(ctx.destination);
          // Original, decorrelated stereo room response: moving details only.
          const space=ctx.createConvolver();
          const impulse=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*1.35),ctx.sampleRate);
          for(let channel=0;channel<2;channel++){
            let randomSeed=7919+channel*104729, low=0;
            const samples=impulse.getChannelData(channel);
            for(let i=0;i<samples.length;i++){
              randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0;
              low=.45*low+.55*(randomSeed/2147483648-1);
              const t=i/samples.length;
              samples[i]=low*Math.pow(1-t,3)*Math.min(1,i/Math.max(1,ctx.sampleRate*.018));
            }
          }
          space.buffer=impulse;
          const wet=ctx.createGain();wet.gain.value=.18;
          space.connect(wet).connect(master);
          // A diffuse, filtered original noise bed, kept centered beneath moving details.
          const noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*2),ctx.sampleRate);
          const data=noise.getChannelData(0);let seed=1977,previous=0;
          for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;previous=.92*previous+.08*(seed/2147483648-1);data[i]=previous;}
          const wind=ctx.createBufferSource();wind.buffer=noise;wind.loop=true;
          const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(190,now);
          filter.frequency.exponentialRampToValueAtTime(1100,now+duration*.48);
          filter.frequency.exponentialRampToValueAtTime(140,now+duration);
          const windGain=ctx.createGain();windGain.gain.value=.35;
          wind.connect(filter).connect(windGain).connect(master);wind.start(now);wind.stop(now+duration);
          [55, 82.4, 110, 164.8].forEach((frequency, index) => {
            const voice = ctx.createOscillator();
            const gain = ctx.createGain();
            voice.type = 'sine';
            voice.frequency.setValueAtTime(frequency * (index ? .985 : 1), now);
            if(index) voice.frequency.exponentialRampToValueAtTime(frequency * 1.015, now + duration * .5);
            gain.gain.value = index === 0 ? 0.45 : 0.22;
            voice.connect(gain);
            if (index === 0) gain.connect(master);
            else {
              const panner = ctx.createPanner();
              panner.panningModel = 'HRTF';
              panner.distanceModel = 'inverse';
              panner.refDistance = 1;
              panner.rolloffFactor = .65;
              const x = new Float32Array(96), z = new Float32Array(96), y = new Float32Array(96);
              const level = new Float32Array(96);
              // Stagger independent front-to-back flybys. The bass and wind stay centered.
              const pass = [.0,.30,.51,.72][index];
              for (let i = 0; i < x.length; i++) {
                const p = (elapsed + duration * i / (x.length - 1)) / ENTRY_SECONDS;
                const t = (p-pass)*5.2;
                const sweep = Math.tanh(t);
                const direction = index % 2 ? -1 : 1;
                x[i] = direction * (1.7 * sweep + .4);
                z[i] = 3.2 * sweep;
                y[i] = .25 + .65 * Math.exp(-t*t);
                level[i] = .025 + .24 * Math.exp(-t*t*.8);
              }
              gain.gain.setValueCurveAtTime(level,now,duration);
              panner.positionX.setValueCurveAtTime(x, now, duration);
              panner.positionY.setValueCurveAtTime(y, now, duration);
              panner.positionZ.setValueCurveAtTime(z, now, duration);
              gain.connect(panner);
              panner.connect(master);
              panner.connect(space);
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
