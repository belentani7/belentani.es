'use client';

import { useEffect, useState, type RefObject } from 'react';
import * as THREE from 'three';

/**
 * Governador de hardware WebGL/WebGPU e gestor de memória para GPUs integradas (Intel UHD 620).
 * Arquitetura 100% offline-first (zero CDN): compressão de texturas procedurais em canal único,
 * mapas de ambiente PMREM sintetizados em memória e descarte determinístico de buffers GPU.
 * Suporte avançado: WebGPU, GPGPU particles, post-processing pipeline, materiais PBR físicos.
 *
 * Hierarquia de idiomas: Português > Español > English (+ Català).
 */

// ============================================================================
// TYPES
// ============================================================================

export type NivelHardwareGpu = 'uhd620_eco' | 'equilibrado' | 'dedicado' | 'webgpu';
export type QualityTier = 'low' | 'medium' | 'high' | 'ultra';

export interface OrcamentoWebGlUhd620 {
  nivel: NivelHardwareGpu;
  renderizadorDetectado: string;
  gpuIntegrada: boolean;
  webgpuDisponivel: boolean;
  dprMaximo: number;
  antialiasAtivo: boolean;
  particulasGalaxia: number;
  particulasCosmos: number;
  estrelasFundo: number;
  segmentosEsfera: readonly [number, number];
  subdivisaoPlanetaGenesis: number;
  permitirTransmissaoFbo: boolean;
  resolucaoTexturaProcedural: number;
  permitirSombraCanvas2d: boolean;
  // Advanced features
  qualityTier: QualityTier;
  enablePostProcessing: boolean;
  enableGPGPUParticles: boolean;
  enableAdvancedMaterials: boolean;
  maxGPUParticles: number;
  bloomIntensity: number;
  chromaticAberration: boolean;
}

const PADRAO_GPU_INTEGRADA = /(?:intel|uhd\s*graphics|hd\s*graphics|iris|mesa|llvmpipe|swiftshader|microsoft\s*basic|mali-g[35]|adreno\s*[56]\d\d)/i;

const ORCAMENTOS_POR_NIVEL: Record<NivelHardwareGpu, Omit<OrcamentoWebGlUhd620, 'renderizadorDetectado' | 'gpuIntegrada' | 'webgpuDisponivel'>> = {
  uhd620_eco: {
    nivel: 'uhd620_eco',
    dprMaximo: 1.15,
    antialiasAtivo: false,
    particulasGalaxia: 7500,
    particulasCosmos: 6800,
    estrelasFundo: 1400,
    segmentosEsfera: [28, 20],
    subdivisaoPlanetaGenesis: 3,
    permitirTransmissaoFbo: false,
    resolucaoTexturaProcedural: 128,
    permitirSombraCanvas2d: false,
    qualityTier: 'low',
    enablePostProcessing: false,
    enableGPGPUParticles: false,
    enableAdvancedMaterials: false,
    maxGPUParticles: 8000,
    bloomIntensity: 0.0,
    chromaticAberration: false,
  },
  equilibrado: {
    nivel: 'equilibrado',
    dprMaximo: 1.35,
    antialiasAtivo: false,
    particulasGalaxia: 13500,
    particulasCosmos: 10500,
    estrelasFundo: 2600,
    segmentosEsfera: [40, 28],
    subdivisaoPlanetaGenesis: 3,
    permitirTransmissaoFbo: false,
    resolucaoTexturaProcedural: 192,
    permitirSombraCanvas2d: false,
    qualityTier: 'medium',
    enablePostProcessing: true,
    enableGPGPUParticles: true,
    enableAdvancedMaterials: true,
    maxGPUParticles: 20000,
    bloomIntensity: 0.5,
    chromaticAberration: true,
  },
  dedicado: {
    nivel: 'dedicado',
    dprMaximo: 1.55,
    antialiasAtivo: true,
    particulasGalaxia: 22000,
    particulasCosmos: 14000,
    estrelasFundo: 4200,
    segmentosEsfera: [56, 40],
    subdivisaoPlanetaGenesis: 4,
    permitirTransmissaoFbo: true,
    resolucaoTexturaProcedural: 256,
    permitirSombraCanvas2d: true,
    qualityTier: 'high',
    enablePostProcessing: true,
    enableGPGPUParticles: true,
    enableAdvancedMaterials: true,
    maxGPUParticles: 50000,
    bloomIntensity: 1.0,
    chromaticAberration: true,
  },
  webgpu: {
    nivel: 'webgpu',
    dprMaximo: 2.0,
    antialiasAtivo: true,
    particulasGalaxia: 50000,
    particulasCosmos: 30000,
    estrelasFundo: 8000,
    segmentosEsfera: [64, 48],
    subdivisaoPlanetaGenesis: 5,
    permitirTransmissaoFbo: true,
    resolucaoTexturaProcedural: 512,
    permitirSombraCanvas2d: true,
    qualityTier: 'ultra',
    enablePostProcessing: true,
    enableGPGPUParticles: true,
    enableAdvancedMaterials: true,
    maxGPUParticles: 100000,
    bloomIntensity: 1.5,
    chromaticAberration: true,
  },
};

export function classificarRenderizadorGpu(
  nomeRenderizador: string,
  nucleosCpu = 8,
  memoriaDispositivoGb = 8,
  economiaDados = false,
  webgpuDisponivel = false
): OrcamentoWebGlUhd620 {
  const texto = (nomeRenderizador || '').trim();
  const ehIntegrada =
    PADRAO_GPU_INTEGRADA.test(texto) ||
    economiaDados ||
    nucleosCpu <= 4 ||
    memoriaDispositivoGb <= 4;

  // WebGPU tier takes precedence if available
  if (webgpuDisponivel && !ehIntegrada) {
    return {
      ...ORCAMENTOS_POR_NIVEL.webgpu,
      renderizadorDetectado: texto || 'webgpu-discreto',
      gpuIntegrada: false,
      webgpuDisponivel: true,
    };
  }

  if (ehIntegrada) {
    return {
      ...ORCAMENTOS_POR_NIVEL.uhd620_eco,
      renderizadorDetectado: texto || 'integrada-padrao-uhd620',
      gpuIntegrada: true,
      webgpuDisponivel: false,
    };
  }

  if (!texto || nucleosCpu <= 6 || memoriaDispositivoGb <= 8) {
    return {
      ...ORCAMENTOS_POR_NIVEL.equilibrado,
      renderizadorDetectado: texto || 'desconhecido-equilibrado',
      gpuIntegrada: false,
      webgpuDisponivel: false,
    };
  }

  return {
    ...ORCAMENTOS_POR_NIVEL.dedicado,
    renderizadorDetectado: texto,
    gpuIntegrada: false,
    webgpuDisponivel: false,
  };
}

let orcamentoCacheado: OrcamentoWebGlUhd620 | null = null;
let webgpuCache: boolean | null = null;

async function checkWebGPUSupport(): Promise<boolean> {
  if (webgpuCache !== null) return webgpuCache;
  if (typeof navigator === 'undefined' || !('gpu' in navigator)) {
    webgpuCache = false;
    return false;
  }
  try {
    const gpu = (navigator as Navigator & {
      gpu: {
        requestAdapter(options?: { powerPreference?: 'high-performance' | 'low-power' }): Promise<unknown | null>;
      };
    }).gpu;
    const adapter = await gpu.requestAdapter({
      powerPreference: 'high-performance'
    });
    webgpuCache = !!adapter;
    return webgpuCache;
  } catch {
    webgpuCache = false;
    return false;
  }
}

export async function detectarPerfilGpuIntegradaAsync(gl?: WebGLRenderingContext | WebGL2RenderingContext | null): Promise<OrcamentoWebGlUhd620> {
  if (typeof window === 'undefined') {
    return {
      ...ORCAMENTOS_POR_NIVEL.uhd620_eco,
      renderizadorDetectado: 'ssr-conservador',
      gpuIntegrada: true,
      webgpuDisponivel: false,
    };
  }

  if (orcamentoCacheado && !gl) {
    return orcamentoCacheado;
  }

  const nav = window.navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const nucleos = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 4;
  const memoriaGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 8;
  const economiaDados = Boolean(nav.connection?.saveData);

  let nomeRenderizador = '';
  let contextoTemporario: WebGLRenderingContext | WebGL2RenderingContext | null = null;

  try {
    const ctx = gl ?? (() => {
      const canvas = document.createElement('canvas');
      contextoTemporario = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as
        | WebGLRenderingContext
        | WebGL2RenderingContext
        | null;
      return contextoTemporario;
    })();

    if (ctx && typeof ctx.getExtension === 'function') {
      const infoDebug = ctx.getExtension('WEBGL_debug_renderer_info');
      if (infoDebug && typeof ctx.getParameter === 'function') {
        const valor = ctx.getParameter(infoDebug.UNMASKED_RENDERER_WEBGL);
        if (typeof valor === 'string') nomeRenderizador = valor;
      }
      if (!nomeRenderizador && typeof ctx.getParameter === 'function') {
        const basico = ctx.getParameter(ctx.RENDERER);
        if (typeof basico === 'string') nomeRenderizador = basico;
      }
    }
  } catch {
    nomeRenderizador = '';
  } finally {
    if (contextoTemporario && typeof contextoTemporario.getExtension === 'function') {
      contextoTemporario.getExtension('WEBGL_lose_context')?.loseContext();
    }
  }

  const webgpuDisponivel = await checkWebGPUSupport();
  const perfil = classificarRenderizadorGpu(nomeRenderizador, nucleos, memoriaGb, economiaDados, webgpuDisponivel);
  orcamentoCacheado = perfil;
  return perfil;
}

export function detectarPerfilGpuIntegrada(gl?: WebGLRenderingContext | WebGL2RenderingContext | null): OrcamentoWebGlUhd620 {
  if (typeof window === 'undefined') {
    return {
      ...ORCAMENTOS_POR_NIVEL.uhd620_eco,
      renderizadorDetectado: 'ssr-conservador',
      gpuIntegrada: true,
      webgpuDisponivel: false,
    };
  }

  if (orcamentoCacheado && !gl) {
    return orcamentoCacheado;
  }

  const nav = window.navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const nucleos = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 4;
  const memoriaGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 8;
  const economiaDados = Boolean(nav.connection?.saveData);

  let nomeRenderizador = '';
  let contextoTemporario: WebGLRenderingContext | WebGL2RenderingContext | null = null;

  try {
    const ctx = gl ?? (() => {
      const canvas = document.createElement('canvas');
      contextoTemporario = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as
        | WebGLRenderingContext
        | WebGL2RenderingContext
        | null;
      return contextoTemporario;
    })();

    if (ctx && typeof ctx.getExtension === 'function') {
      const infoDebug = ctx.getExtension('WEBGL_debug_renderer_info');
      if (infoDebug && typeof ctx.getParameter === 'function') {
        const valor = ctx.getParameter(infoDebug.UNMASKED_RENDERER_WEBGL);
        if (typeof valor === 'string') nomeRenderizador = valor;
      }
      if (!nomeRenderizador && typeof ctx.getParameter === 'function') {
        const basico = ctx.getParameter(ctx.RENDERER);
        if (typeof basico === 'string') nomeRenderizador = basico;
      }
    }
  } catch {
    nomeRenderizador = '';
  } finally {
    if (contextoTemporario && typeof contextoTemporario.getExtension === 'function') {
      contextoTemporario.getExtension('WEBGL_lose_context')?.loseContext();
    }
  }

  // Synchronous check - assumes WebGPU not available for immediate render
  const perfil = classificarRenderizadorGpu(nomeRenderizador, nucleos, memoriaGb, economiaDados, false);
  orcamentoCacheado = perfil;
  return perfil;
}

/**
 * Gera textura procedural comprimida de canal único (1 byte por texel em vez de 4 bytes RGBA8),
 * reduzindo o consumo de VRAM em 75% com mipmaps lineares pré-configurados.
 */
export function criarTexturaRuidoComprimida(resolucao = 128, semente = 20261204): THREE.DataTexture {
  const lado = Math.max(16, Math.min(512, Math.floor(resolucao)));
  const totalTexels = lado * lado;
  const dados = new Uint8Array(totalTexels);

  let estado = semente >>> 0;
  const proximo = () => {
    estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0;
    return estado / 4294967296;
  };

  for (let i = 0; i < totalTexels; i++) {
    const base = proximo();
    const harmonico = proximo() * 0.35;
    dados[i] = Math.min(255, Math.max(0, Math.floor((base * 0.65 + harmonico) * 255)));
  }

  const formatoUnicoCanal = typeof THREE.RedFormat === 'number' ? THREE.RedFormat : THREE.RGBAFormat;
  const bufferFinal =
    formatoUnicoCanal === THREE.RedFormat
      ? dados
      : (() => {
          const rgba = new Uint8Array(totalTexels * 4);
          for (let i = 0; i < totalTexels; i++) {
            const v = dados[i];
            rgba[i * 4] = v;
            rgba[i * 4 + 1] = v;
            rgba[i * 4 + 2] = v;
            rgba[i * 4 + 3] = 255;
          }
          return rgba;
        })();

  const textura = new THREE.DataTexture(bufferFinal, lado, lado, formatoUnicoCanal, THREE.UnsignedByteType);
  textura.wrapS = THREE.RepeatWrapping;
  textura.wrapT = THREE.RepeatWrapping;
  textura.generateMipmaps = true;
  textura.minFilter = THREE.LinearMipmapLinearFilter;
  textura.magFilter = THREE.LinearFilter;
  textura.needsUpdate = true;
  return textura;
}

export type VarianteAmbienteProcedural = 'noite' | 'ouro' | 'forja';

const PALETAS_AMBIENTE: Record<VarianteAmbienteProcedural, { topo: number; horizonte: number; chao: number; pulso: number }> = {
  noite: { topo: 0x160312, horizonte: 0xff073a, chao: 0x050109, pulso: 0xd4af37 },
  ouro: { topo: 0x1c1204, horizonte: 0xd4af37, chao: 0x060208, pulso: 0xff073a },
  forja: { topo: 0x1a0808, horizonte: 0xc81e38, chao: 0x080406, pulso: 0x4de8e0 },
};

const cacheAmbientesPorRenderizador = new WeakMap<THREE.WebGLRenderer, Map<VarianteAmbienteProcedural, THREE.WebGLRenderTarget>>();

/**
 * Sintetiza um mapa de ambiente PMREM 100% offline (sem requisições a CDN `raw.githack.com`),
 * eliminando falhas de carregamento em capítulos como Traición, La Deuda e Redención.
 */
export function obterAmbienteProceduralOffline(
  gl: THREE.WebGLRenderer,
  variante: VarianteAmbienteProcedural,
): THREE.Texture {
  let mapaPorVariante = cacheAmbientesPorRenderizador.get(gl);
  if (!mapaPorVariante) {
    mapaPorVariante = new Map();
    cacheAmbientesPorRenderizador.set(gl, mapaPorVariante);
  }

  const existente = mapaPorVariante.get(variante);
  if (existente) {
    return existente.texture;
  }

  const cores = PALETAS_AMBIENTE[variante];
  const cenaSintetica = new THREE.Scene();
  cenaSintetica.background = new THREE.Color(cores.chao);

  const geometriaDomo = new THREE.SphereGeometry(12, 16, 12);
  const materialDomo = new THREE.MeshBasicMaterial({ color: cores.topo, side: THREE.BackSide });
  const domo = new THREE.Mesh(geometriaDomo, materialDomo);
  cenaSintetica.add(domo);

  const geometriaAnel = new THREE.TorusGeometry(6.5, 0.45, 8, 24);
  const materialAnel = new THREE.MeshBasicMaterial({ color: cores.horizonte });
  const anel = new THREE.Mesh(geometriaAnel, materialAnel);
  anel.rotation.x = Math.PI / 2.2;
  cenaSintetica.add(anel);

  const geometriaFoco = new THREE.SphereGeometry(1.1, 10, 8);
  const materialFoco = new THREE.MeshBasicMaterial({ color: cores.pulso });
  const foco = new THREE.Mesh(geometriaFoco, materialFoco);
  foco.position.set(4.5, 5.2, 3.8);
  cenaSintetica.add(foco);

  const geradorPmrem = new THREE.PMREMGenerator(gl);
  geradorPmrem.compileEquirectangularShader();
  const alvo = geradorPmrem.fromScene(cenaSintetica, 0.04);

  geradorPmrem.dispose();
  geometriaDomo.dispose();
  materialDomo.dispose();
  geometriaAnel.dispose();
  materialAnel.dispose();
  geometriaFoco.dispose();
  materialFoco.dispose();

  mapaPorVariante.set(variante, alvo);
  return alvo.texture;
}

export function descartarCacheAmbienteRenderizador(gl: THREE.WebGLRenderer | null | undefined): void {
  if (!gl) return;
  const mapa = cacheAmbientesPorRenderizador.get(gl);
  if (!mapa) return;
  for (const alvo of mapa.values()) {
    alvo.dispose();
  }
  mapa.clear();
  cacheAmbientesPorRenderizador.delete(gl);
}

/**
 * Percorre recursivamente uma subárvore Three.js e libera geometrias, materiais e texturas.
 */
export function descartarObjeto3D(raiz: THREE.Object3D | null | undefined): void {
  if (!raiz) return;
  const chavesTextura = ['map', 'alphaMap', 'aoMap', 'bumpMap', 'displacementMap', 'emissiveMap', 'lightMap', 'metalnessMap', 'normalMap', 'roughnessMap'] as const;

  raiz.traverse((objeto) => {
    const malha = objeto as THREE.Mesh;
    if (malha.geometry && typeof malha.geometry.dispose === 'function') {
      malha.geometry.dispose();
    }
    const materiais = Array.isArray(malha.material)
      ? malha.material
      : malha.material
        ? [malha.material]
        : [];

    for (const mat of materiais) {
      const registro = mat as unknown as Record<string, unknown>;
      for (const chave of chavesTextura) {
        const tex = registro[chave] as THREE.Texture | undefined;
        if (tex && typeof tex.dispose === 'function') {
          tex.dispose();
        }
      }
      if (typeof mat.dispose === 'function') {
        mat.dispose();
      }
    }
  });
}

/**
 * Hook SSR-safe que suspende loops WebGL quando a aba está oculta ou fora da viewport.
 */
export function usePausaCenaInvisivel(referenciaContainer?: RefObject<HTMLElement | null>): boolean {
  const [visivel, setVisivel] = useState<boolean>(true);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    let abaVisivel = !document.hidden;
    let naViewport = true;

    const atualizar = () => setVisivel(abaVisivel && naViewport);
    const aoMudarVisibilidade = () => {
      abaVisivel = !document.hidden;
      atualizar();
    };

    document.addEventListener('visibilitychange', aoMudarVisibilidade);

    let observador: IntersectionObserver | null = null;
    const elemento = referenciaContainer?.current;
    if (elemento && typeof IntersectionObserver === 'function') {
      observador = new IntersectionObserver(
        (entradas) => {
          if (entradas[0]) {
            naViewport = entradas[0].isIntersecting;
            atualizar();
          }
        },
        { threshold: 0.01 },
      );
      observador.observe(elemento);
    }

    atualizar();
    return () => {
      document.removeEventListener('visibilitychange', aoMudarVisibilidade);
      observador?.disconnect();
    };
  }, [referenciaContainer]);

  return visivel;
}
