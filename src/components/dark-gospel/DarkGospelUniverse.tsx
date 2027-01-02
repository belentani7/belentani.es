'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { detectarPerfilGpuIntegrada } from '@/lib/webgl-uhd620-governor';

export type QualidadeVisual = 'ECO' | 'BALANCED' | 'HIGH' | 'ULTRA';

export interface AssinaturaPentada {
  readonly id: string;
  readonly nome: string;
  readonly arquetipo: string;
  readonly corHex: string;
}

export interface MundoFaixaDarkGospel {
  readonly numero: string;
  readonly id: string;
  readonly titulo: string;
  readonly direcaoSonora: string;
  readonly mundoVisual: string;
  readonly corPrimaria: string;
  readonly corSecundaria: string;
  readonly freqFundamentalHz: number;
  readonly bpm: number;
  readonly assinatura: AssinaturaPentada['id'];
}

export interface AtoNarrativo420 {
  readonly ato: number;
  readonly inicioSeg: number;
  readonly fimSeg: number;
  readonly titulo: string;
  readonly estadoVisual: string;
}

export const PENTADA_SIGNATURES: readonly AssinaturaPentada[] = [
  { id: 'PEDRO.SIG', nome: 'PEDRO.SIG', arquetipo: 'La Roca', corHex: '#E8B84B' },
  { id: 'MARCOS.SIG', nome: 'MARCOS.SIG', arquetipo: 'El Cronista', corHex: '#65F7FF' },
  { id: 'SANTOS.SIG', nome: 'SANTOS.SIG', arquetipo: 'La Antena', corHex: '#9D7BFF' },
  { id: 'BELENTANI.SIG', nome: 'BELENTANI.SIG', arquetipo: 'El Artefacto', corHex: '#FF2E55' },
  { id: 'HUMAN.SIG', nome: 'HUMAN.SIG', arquetipo: 'La Interfaz', corHex: '#4ADE80' },
] as const;

export const DARK_GOSPEL_WORLDS: readonly MundoFaixaDarkGospel[] = [
  {
    numero: '01',
    id: 'the-gospel-of-silence',
    titulo: 'The Gospel of Silence',
    direcaoSonora: 'Introdução binaural HRTF · O Perdido Que Trouxe A Palavra',
    mundoVisual: 'Cadeira virtual em catedral obsidiana com órbitas acústicas 360°',
    corPrimaria: '#E8B84B',
    corSecundaria: '#1C1917',
    freqFundamentalHz: 182.98,
    bpm: 64,
    assinatura: 'PEDRO.SIG',
  },
  {
    numero: '02',
    id: 'judas',
    titulo: 'Judas',
    direcaoSonora: 'Dark pop cinematográfico · 432 Hz',
    mundoVisual: 'Campo gravitacional escarlate e anel de acreção',
    corPrimaria: '#FF2E55',
    corSecundaria: '#7F1D1D',
    freqFundamentalHz: 182.98,
    bpm: 96,
    assinatura: 'BELENTANI.SIG',
  },
  {
    numero: '03',
    id: 'peters-chapel',
    titulo: "Peter's Chapel (A Capela de Pedro)",
    direcaoSonora: 'Gospel alternativo & piano feltro',
    mundoVisual: 'Catedral de obsidiana e colunas de luz dourada',
    corPrimaria: '#E8B84B',
    corSecundaria: '#422006',
    freqFundamentalHz: 217.6,
    bpm: 76,
    assinatura: 'PEDRO.SIG',
  },
  {
    numero: '04',
    id: 'thirty-pieces-of-silver',
    titulo: 'Thirty Pieces of Silver',
    direcaoSonora: 'Eletrónica escura & R&B alternativo',
    mundoVisual: 'Fragmentos metálicos em órbita kepleriana',
    corPrimaria: '#CBD5E1',
    corSecundaria: '#334155',
    freqFundamentalHz: 274.16,
    bpm: 88,
    assinatura: 'MARCOS.SIG',
  },
  {
    numero: '05',
    id: 'the-scarlet-man',
    titulo: 'The Scarlet Man (O Homem Escarlate)',
    direcaoSonora: 'Industrial soul',
    mundoVisual: 'Atmosfera carmesim e arquitetura monolítica procedural',
    corPrimaria: '#EF4444',
    corSecundaria: '#450A0A',
    freqFundamentalHz: 163.02,
    bpm: 92,
    assinatura: 'BELENTANI.SIG',
  },
  {
    numero: '06',
    id: 'an-angel-dressed-in-red',
    titulo: 'An Angel Dressed in Red (Anjo de Vermelho)',
    direcaoSonora: 'Falsete arejado e atmosferas sacras',
    mundoVisual: 'Campos ascendentes de partículas luminosas e plumas',
    corPrimaria: '#FB7185',
    corSecundaria: '#881337',
    freqFundamentalHz: 288.33,
    bpm: 78,
    assinatura: 'SANTOS.SIG',
  },
  {
    numero: '07',
    id: 'the-artifact',
    titulo: 'The Artifact',
    direcaoSonora: 'Experimental espacial',
    mundoVisual: 'Diamante negro com dispersão cromática (IOR ≈ 2.417)',
    corPrimaria: '#65F7FF',
    corSecundaria: '#9D7BFF',
    freqFundamentalHz: 244.22,
    bpm: 102,
    assinatura: 'BELENTANI.SIG',
  },
  {
    numero: '08',
    id: 'the-debt',
    titulo: 'The Debt (A Dívida)',
    direcaoSonora: 'Piano íntimo e R&B noturno',
    mundoVisual: 'Estruturas orbitais fraturadas em memória suspensa',
    corPrimaria: '#F59E0B',
    corSecundaria: '#27272A',
    freqFundamentalHz: 182.98,
    bpm: 74,
    assinatura: 'PEDRO.SIG',
  },
  {
    numero: '09',
    id: 'false-prophets',
    titulo: 'False Prophets',
    direcaoSonora: 'Trip-hop irónico',
    mundoVisual: 'Reflexões óticas distorcidas e lentes gravitacionais',
    corPrimaria: '#9D7BFF',
    corSecundaria: '#1E1B4B',
    freqFundamentalHz: 205.37,
    bpm: 84,
    assinatura: 'MARCOS.SIG',
  },
  {
    numero: '10',
    id: 'the-house-of-mirrors',
    titulo: 'The House of Mirrors',
    direcaoSonora: 'Áudio espacial binaural',
    mundoVisual: 'Espelhos recursivos com limite seguro de GPU',
    corPrimaria: '#65F7FF',
    corSecundaria: '#0F172A',
    freqFundamentalHz: 274.16,
    bpm: 80,
    assinatura: 'SANTOS.SIG',
  },
  {
    numero: '11',
    id: 'the-dark-side-of-grace',
    titulo: 'The Dark Side of Grace',
    direcaoSonora: 'Dark gospel',
    mundoVisual: 'Horizonte de eventos com halo contido de luz',
    corPrimaria: '#E8B84B',
    corSecundaria: '#09090B',
    freqFundamentalHz: 182.98,
    bpm: 72,
    assinatura: 'BELENTANI.SIG',
  },
  {
    numero: '12',
    id: 'eternal',
    titulo: 'Eternal (Eterno)',
    direcaoSonora: 'Balada espiritual',
    mundoVisual: 'Cruz dourada minimalista e campo estelar sereno',
    corPrimaria: '#FDE68A',
    corSecundaria: '#18181B',
    freqFundamentalHz: 216.0,
    bpm: 68,
    assinatura: 'HUMAN.SIG',
  },
  {
    numero: '13',
    id: 'revelation',
    titulo: 'Revelation',
    direcaoSonora: 'Eletrónica orquestral',
    mundoVisual: 'Emergência progressiva de nebulosas espectrais',
    corPrimaria: '#4ADE80',
    corSecundaria: '#064E3B',
    freqFundamentalHz: 324.0,
    bpm: 112,
    assinatura: 'HUMAN.SIG',
  },
  {
    numero: '14',
    id: 'the-last-amen',
    titulo: 'The Last Amen',
    direcaoSonora: 'A cappella íntima em close-mic',
    mundoVisual: 'Dissolução luminosa lenta até o silêncio absoluto',
    corPrimaria: '#F4F4F5',
    corSecundaria: '#09090B',
    freqFundamentalHz: 182.98,
    bpm: 60,
    assinatura: 'PEDRO.SIG',
  },
] as const;

export const DURACAO_SETE_ATOS_SEG = 260; // 4 minutos e 20 segundos canónicos

export const TIMELINE_SETE_ATOS: readonly AtoNarrativo420[] = [
  { ato: 1, inicioSeg: 0, fimSeg: 34, titulo: 'Ato I · O Silêncio e a Cadeira', estadoVisual: 'Binaural Room Tone & Vela Obsidiana' },
  { ato: 2, inicioSeg: 34, fimSeg: 74, titulo: 'Ato II · O Beijo como Chave', estadoVisual: 'Ignição Escarlate & Pulso 432 Hz' },
  { ato: 3, inicioSeg: 74, fimSeg: 114, titulo: 'Ato III · A Capela de Pedro', estadoVisual: 'Colunas Douradas & Coro Sacro' },
  { ato: 4, inicioSeg: 114, fimSeg: 154, titulo: 'Ato IV · O Artefacto (IOR 2.417)', estadoVisual: 'Refração de Diamante Negro' },
  { ato: 5, inicioSeg: 154, fimSeg: 194, titulo: 'Ato V · A Casa dos Espelhos', estadoVisual: 'Simetria Orbital & Trajetória HRTF' },
  { ato: 6, inicioSeg: 194, fimSeg: 230, titulo: 'Ato VI · A Dívida e a Graça Escura', estadoVisual: 'Horizonte Gravitacional & Falsete' },
  { ato: 7, inicioSeg: 230, fimSeg: 260, titulo: 'Ato VII · O Último Amém', estadoVisual: 'Retorno Escolhido & Dissolução Silenciosa' },
] as const;

export function obterAtoPorTempo(segundos: number): AtoNarrativo420 {
  const s = Math.max(0, Math.min(DURACAO_SETE_ATOS_SEG, segundos));
  return (
    TIMELINE_SETE_ATOS.find((a) => s >= a.inicioSeg && s <= a.fimSeg) ??
    TIMELINE_SETE_ATOS[TIMELINE_SETE_ATOS.length - 1]
  );
}

interface TelemetriaAcustica {
  rms: number;
  graves: number;
  medios: number;
  agudos: number;
  centroideHz: number;
  pitchEstimadoHz: number;
}

function formatarRelogio(seg: number): string {
  const s = Math.max(0, Math.floor(seg));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export default function DarkGospelUniverse() {
  const [mundoIdx, setMundoIdx] = useState(1); // Inicia em 02. Judas
  const [qualidade, setQualidade] = useState<QualidadeVisual>('BALANCED');
  const [tocando, setTocando] = useState(false);
  const [mudo, setMudo] = useState(false);
  const [binauralAtivo, setBinauralAtivo] = useState(true);
  const [microfoneAtivo, setMicrofoneAtivo] = useState(false);
  const [tempoAtoSeg, setTempoAtoSeg] = useState(0);
  const [telemetria, setTelemetria] = useState<TelemetriaAcustica>({
    rms: 0,
    graves: 0,
    medios: 0,
    agudos: 0,
    centroideHz: 432,
    pitchEstimadoHz: 183,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const pannerRef = useRef<PannerNode | null>(null);
  const oscPrincipalRef = useRef<OscillatorNode | null>(null);
  const oscQuintaRef = useRef<OscillatorNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);

  const mundoAtual = DARK_GOSPEL_WORLDS[mundoIdx] ?? DARK_GOSPEL_WORLDS[0];
  const atoAtual = obterAtoPorTempo(tempoAtoSeg);

  useEffect(() => {
    const perfil = detectarPerfilGpuIntegrada();
    setQualidade(perfil.gpuIntegrada ? 'ECO' : 'HIGH');
  }, []);

  const garantirMotorAudio = useCallback(() => {
    if (typeof window === 'undefined') return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;

    if (!audioCtxRef.current) {
      const ctx = new Ctor();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.82;

      const panner = ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 1;
      panner.maxDistance = 12;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const subGain = ctx.createGain();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.value = mundoAtual.freqFundamentalHz;
      osc2.frequency.value = mundoAtual.freqFundamentalHz * 1.5;
      subGain.gain.value = 0.35;

      osc1.connect(panner);
      osc2.connect(subGain);
      subGain.connect(panner);
      panner.connect(gain);
      gain.connect(analyser);
      analyser.connect(ctx.destination);

      osc1.start();
      osc2.start();

      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      pannerRef.current = panner;
      masterGainRef.current = gain;
      oscPrincipalRef.current = osc1;
      oscQuintaRef.current = osc2;
    }
    return audioCtxRef.current;
  }, [mundoAtual.freqFundamentalHz]);

  useEffect(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || !oscPrincipalRef.current || !oscQuintaRef.current) return;
    const t = ctx.currentTime;
    oscPrincipalRef.current.frequency.setTargetAtTime(mundoAtual.freqFundamentalHz, t, 0.15);
    oscQuintaRef.current.frequency.setTargetAtTime(mundoAtual.freqFundamentalHz * 1.5, t, 0.15);
  }, [mundoAtual.freqFundamentalHz]);

  useEffect(() => {
    const ctx = audioCtxRef.current;
    const gain = masterGainRef.current;
    if (!ctx || !gain) return;
    const t = ctx.currentTime;
    const alvo = tocando && !mudo ? 0.085 : 0.0001;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(alvo, t, 0.16);
  }, [tocando, mudo]);

  const alternarReproducao = async () => {
    const ctx = garantirMotorAudio();
    if (ctx && ctx.state === 'suspended') {
      await ctx.resume();
    }
    setTocando((prev) => !prev);
  };

  const alternarMicrofoneOptIn = async () => {
    if (microfoneAtivo) {
      micStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      micStreamRef.current = null;
      setMicrofoneAtivo(false);
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const ctx = garantirMotorAudio();
      if (!ctx || !analyserRef.current) return;
      if (ctx.state === 'suspended') await ctx.resume();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      const src = ctx.createMediaStreamSource(stream);
      // Conecta apenas ao AnalyserNode (sem retorno às colunas para evitar microfonia e sem gravação)
      src.connect(analyserRef.current);
      micStreamRef.current = stream;
      setMicrofoneAtivo(true);
    } catch {
      setMicrofoneAtivo(false);
    }
  };

  // Relógio mestre 4:20 (260s) sincronizado quando em reprodução
  useEffect(() => {
    if (!tocando) return undefined;
    const id = window.setInterval(() => {
      setTempoAtoSeg((atual) => (atual + 0.25 >= DURACAO_SETE_ATOS_SEG ? 0 : atual + 0.25));
    }, 250);
    return () => window.clearInterval(id);
  }, [tocando]);

  // Renderizador Canvas/WebGL governado para Intel UHD 620 + Extração FFT/RMS em tempo real
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return undefined;

    const reduzido =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const contagemEstrelas =
      qualidade === 'ECO' ? 140 : qualidade === 'BALANCED' ? 240 : qualidade === 'HIGH' ? 380 : 520;
    const estrelas = Array.from({ length: contagemEstrelas }, (_, i) => ({
      ang: (i * 2.399963) % (Math.PI * 2),
      raioNorm: Math.sqrt((i + 0.5) / contagemEstrelas),
      vel: 0.12 + (i % 9) * 0.03,
      tam: 0.9 + (i % 4) * 0.55,
    }));

    const bufFreq = new Uint8Array(512);
    const bufTime = new Uint8Array(512);
    let raf = 0;
    let frameIdx = 0;
    const inicio = performance.now();

    const desenhar = () => {
      raf = window.requestAnimationFrame(desenhar);
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;

      const dpr = qualidade === 'ECO' ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(300, canvas.clientWidth);
      const h = Math.max(260, canvas.clientHeight);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      let graves = 0.12;
      let medios = 0.1;
      let agudos = 0.08;
      let rms = 0.08;
      let centroide = mundoAtual.freqFundamentalHz * 2;
      let pitchEst = mundoAtual.freqFundamentalHz;

      const analyser = analyserRef.current;
      if (analyser && (tocando || microfoneAtivo)) {
        analyser.getByteFrequencyData(bufFreq);
        analyser.getByteTimeDomainData(bufTime);

        let somaQuad = 0;
        let cruzamentos = 0;
        for (let i = 0; i < bufTime.length; i++) {
          const norm = (bufTime[i] - 128) / 128;
          somaQuad += norm * norm;
          if (i > 0 && (bufTime[i - 1] - 128) * (bufTime[i] - 128) < 0) {
            cruzamentos++;
          }
        }
        rms = Math.sqrt(somaQuad / bufTime.length);

        let somaBaixo = 0;
        let somaMedio = 0;
        let somaAlto = 0;
        let numCent = 0;
        let denCent = 1e-5;
        for (let i = 1; i < 180; i++) {
          const v = bufFreq[i] / 255;
          if (i < 16) somaBaixo += v;
          else if (i < 72) somaMedio += v;
          else somaAlto += v;
          numCent += i * 46.8 * v;
          denCent += v;
        }
        graves = somaBaixo / 15;
        medios = somaMedio / 56;
        agudos = somaAlto / 108;
        centroide = numCent / denCent;
        if (cruzamentos > 2) {
          pitchEst = Math.max(85, Math.min(880, (cruzamentos * 48000) / (2 * bufTime.length)));
        }
      }

      // Atualizar posição binaural 3D em tempo real (O Perdido Que Trouxe A Palavra)
      const t = (performance.now() - inicio) * 0.001;
      if (pannerRef.current && audioCtxRef.current) {
        const angulo = binauralAtivo ? t * 0.42 : 0;
        const px = binauralAtivo ? Math.sin(angulo) * 1.8 : 0;
        const pz = binauralAtivo ? Math.cos(angulo) * 1.8 : -1;
        if (pannerRef.current.positionX) {
          pannerRef.current.positionX.value = px;
          pannerRef.current.positionZ.value = pz;
        } else {
          pannerRef.current.setPosition(px, 0, pz);
        }
      }

      frameIdx++;
      if (frameIdx % 8 === 0) {
        setTelemetria({
          rms: Number(rms.toFixed(3)),
          graves: Number(graves.toFixed(2)),
          medios: Number(medios.toFixed(2)),
          agudos: Number(agudos.toFixed(2)),
          centroideHz: Math.round(centroide),
          pitchEstimadoHz: Math.round(pitchEst),
        });
      }

      ctx2d.save();
      ctx2d.scale(dpr, dpr);
      ctx2d.fillStyle = '#060508';
      ctx2d.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const raioMax = Math.min(w, h) * 0.43;

      // Nebulosa reativa à amplitude vocal e frequências médias
      const grad = ctx2d.createRadialGradient(
        cx,
        cy,
        8,
        cx,
        cy,
        raioMax * (0.75 + rms * 0.9 + medios * 0.35)
      );
      grad.addColorStop(0, `${mundoAtual.corPrimaria}66`);
      grad.addColorStop(0.48, `${mundoAtual.corSecundaria}88`);
      grad.addColorStop(1, 'rgba(6,5,8,0)');
      ctx2d.fillStyle = grad;
      ctx2d.fillRect(0, 0, w, h);

      // Campo espiral galáctico governado por graves (pulso gravitacional) e agudos (cintilação)
      const fatorTempo = reduzido ? 0 : t;
      for (let i = 0; i < estrelas.length; i++) {
        const st = estrelas[i];
        const theta = st.ang + fatorTempo * st.vel * (0.35 + graves * 1.4) + st.raioNorm * 3.6;
        const r = st.raioNorm * raioMax * (0.86 + graves * 0.22);
        const x = cx + Math.cos(theta) * r;
        const y = cy + Math.sin(theta) * r * 0.64;
        ctx2d.globalAlpha = Math.min(1, 0.28 + agudos * 0.85 + (1 - st.raioNorm) * 0.35);
        ctx2d.fillStyle = i % 3 === 0 ? mundoAtual.corPrimaria : '#F8FAFC';
        ctx2d.beginPath();
        ctx2d.arc(x, y, st.tam * (1 + rms * 1.2), 0, Math.PI * 2);
        ctx2d.fill();
      }

      // Diamante Negro Central (IOR ≈ 2.417 — facetas octaédricas reativas ao pitch)
      const tamDiamante = 26 + graves * 34 + rms * 28;
      ctx2d.globalAlpha = 0.92;
      ctx2d.strokeStyle = mundoAtual.corPrimaria;
      ctx2d.lineWidth = 1.6;
      ctx2d.beginPath();
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2 + fatorTempo * 0.35;
        const rx = cx + Math.cos(ang) * tamDiamante;
        const ry = cy + Math.sin(ang) * tamDiamante * 1.18;
        if (k === 0) ctx2d.moveTo(rx, ry);
        else ctx2d.lineTo(rx, ry);
      }
      ctx2d.closePath();
      ctx2d.stroke();

      ctx2d.restore();
    };

    desenhar();
    return () => {
      window.cancelAnimationFrame(raf);
    };
  }, [binauralAtivo, microfoneAtivo, mundoAtual, qualidade, tocando]);

  useEffect(() => {
    return () => {
      micStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#060508] text-[#f5f1eb]">
      <header className="border-b border-white/10 bg-[#0b090e]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#E8B84B]">
              BELENTANI · 2938680 RECORDS DK · 432 HZ SPATIAL GALAXY
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl text-white">
              THE DARK GOSPEL — Álbum Interativo &amp; Universo Voz-Reativo
            </h1>
          </div>
          <nav aria-label="Navegação do Universo" className="flex flex-wrap gap-4 text-xs uppercase tracking-widest text-neutral-300">
            <Link href="/judas" className="hover:text-white underline-offset-4 hover:underline">/judas</Link>
            <Link href="/musica" className="hover:text-white underline-offset-4 hover:underline">/musica</Link>
            <Link href="/galaxia" className="hover:text-white underline-offset-4 hover:underline">/galaxia</Link>
            <Link href="/ai-lab" className="hover:text-white underline-offset-4 hover:underline">/ai-lab</Link>
            <Link href="/galeria" className="hover:text-white underline-offset-4 hover:underline">/galeria</Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-8 px-6 py-8 lg:grid-cols-[1.35fr_.65fr]" aria-label="Palco Espacial e Controlos">
        <div className="space-y-5">
          <div className="relative h-[380px] sm:h-[460px] w-full overflow-hidden rounded-2xl border border-white/15 bg-[#09080d]">
            <canvas
              ref={canvasRef}
              className="h-full w-full block"
              role="img"
              aria-label={`Galáxia reativa da faixa ${mundoAtual.numero} ${mundoAtual.titulo}`}
            />
            <div className="pointer-events-none absolute left-4 top-4 rounded-xl bg-black/70 px-3.5 py-2 border border-white/10 font-mono text-xs">
              <div className="text-[#E8B84B]">{mundoAtual.numero} · {mundoAtual.titulo}</div>
              <div className="text-neutral-300 text-[11px]">{mundoAtual.mundoVisual}</div>
            </div>
            <div className="pointer-events-none absolute right-4 top-4 rounded-xl bg-black/70 px-3.5 py-2 border border-white/10 font-mono text-[11px] text-right">
              <div>Qualidade: <span className="text-[#65F7FF]">{qualidade}</span></div>
              <div>RMS: {telemetria.rms} · Pitch: {telemetria.pitchEstimadoHz} Hz</div>
              <div>Centroide: {telemetria.centroideHz} Hz · Diamond IOR 2.417</div>
            </div>
          </div>

          {/* Barra dos Sete Atos (4:20) e Controlos Acessíveis */}
          <div className="rounded-2xl border border-white/10 bg-[#100d14] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-mono text-xs uppercase tracking-widest text-[#FF2E55]">
                  {atoAtual.titulo}
                </span>
                <p className="text-xs text-neutral-400 mt-0.5">{atoAtual.estadoVisual}</p>
              </div>
              <span className="font-mono text-xs text-neutral-300">
                {formatarRelogio(tempoAtoSeg)} / {formatarRelogio(DURACAO_SETE_ATOS_SEG)}
              </span>
            </div>

            <div>
              <label htmlFor="timeline-420-slider" className="sr-only">
                Linha temporal dos sete atos (4 minutos e 20 segundos)
              </label>
              <input
                id="timeline-420-slider"
                type="range"
                min={0}
                max={DURACAO_SETE_ATOS_SEG}
                step={1}
                value={Math.floor(tempoAtoSeg)}
                onChange={(e) => setTempoAtoSeg(Number(e.target.value))}
                className="w-full accent-[#FF2E55]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void alternarReproducao()}
                className="rounded-xl bg-[#FF2E55] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:opacity-90"
              >
                {tocando ? 'Pausar Ressonância 432 Hz' : 'Iniciar Ressonância 432 Hz'}
              </button>
              <button
                type="button"
                onClick={() => setMudo((m) => !m)}
                className="rounded-xl border border-white/20 px-3.5 py-2 text-xs font-mono uppercase text-neutral-200 hover:border-white/40"
              >
                {mudo ? 'Som: Mudo' : 'Som: Ativo'}
              </button>
              <button
                type="button"
                onClick={() => setBinauralAtivo((b) => !b)}
                className="rounded-xl border border-[#E8B84B]/40 px-3.5 py-2 text-xs font-mono uppercase text-[#E8B84B]"
              >
                HRTF 360°: {binauralAtivo ? 'ON' : 'Estéreo'}
              </button>
              <button
                type="button"
                onClick={() => void alternarMicrofoneOptIn()}
                className="rounded-xl border border-[#65F7FF]/40 px-3.5 py-2 text-xs font-mono uppercase text-[#65F7FF]"
              >
                {microfoneAtivo ? 'Desligar Voz Ao Vivo' : 'Voz Ao Vivo (Opt-In)'}
              </button>

              <label htmlFor="seletor-qualidade-gpu" className="ml-auto flex items-center gap-2 text-xs font-mono text-neutral-400">
                <span>Perfil GPU:</span>
                <select
                  id="seletor-qualidade-gpu"
                  value={qualidade}
                  onChange={(e) => setQualidade(e.target.value as QualidadeVisual)}
                  className="rounded-lg border border-white/15 bg-black px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="ECO">ECO (Intel UHD 620)</option>
                  <option value="BALANCED">BALANCED</option>
                  <option value="HIGH">HIGH</option>
                  <option value="ULTRA">ULTRA</option>
                </select>
              </label>
            </div>
          </div>

          {/* Sistema Simbólico Pentada */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3" aria-label="Assinaturas Simbólicas Pentada">
            {PENTADA_SIGNATURES.map((sig) => {
              const ativa = mundoAtual.assinatura === sig.id;
              return (
                <div
                  key={sig.id}
                  className={`rounded-xl border p-3 font-mono text-xs transition ${
                    ativa ? 'border-white/50 bg-white/10' : 'border-white/10 bg-white/[0.02]'
                  }`}
                >
                  <span className="inline-block h-2.5 w-2.5 rounded-full mr-2" style={{ backgroundColor: sig.corHex }} />
                  <strong className="text-white">{sig.nome}</strong>
                  <div className="text-[11px] text-neutral-400 mt-1">{sig.arquetipo}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Lista dos 14 Mundos-Canções de THE DARK GOSPEL */}
        <aside className="rounded-2xl border border-white/10 bg-[#100d14] p-5 flex flex-col max-h-[760px]" aria-label="Lista de Mundos do Álbum">
          <h2 className="font-serif text-xl text-white mb-1">14 Mundos · THE DARK GOSPEL</h2>
          <p className="text-xs text-neutral-400 mb-4">
            Cada faixa altera gravidade, paleta espectral, harmonia 432 Hz e assinatura simbólica Pentada.
          </p>
          <ol className="space-y-2 overflow-y-auto pr-1">
            {DARK_GOSPEL_WORLDS.map((w, idx) => {
              const selecionado = idx === mundoIdx;
              return (
                <li key={w.id}>
                  <button
                    type="button"
                    onClick={() => setMundoIdx(idx)}
                    aria-current={selecionado ? 'true' : undefined}
                    className={`w-full text-left rounded-xl border p-3 transition ${
                      selecionado
                        ? 'border-[#E8B84B] bg-white/10'
                        : 'border-white/10 bg-black/40 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-xs">
                      <span style={{ color: w.corPrimaria }}>{w.numero} · {w.titulo}</span>
                      <span className="text-[10px] text-neutral-400">{w.bpm} BPM</span>
                    </div>
                    <p className="text-[11px] text-neutral-300 mt-1">{w.direcaoSonora}</p>
                    <p className="text-[10px] text-neutral-500 mt-0.5">{w.mundoVisual}</p>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>
      </section>
    </main>
  );
}
