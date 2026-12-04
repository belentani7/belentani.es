import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import {
  classificarRenderizadorGpu,
  criarTexturaRuidoComprimida,
  descartarObjeto3D,
} from '../lib/webgl-uhd620-governor';
import { judasChapters } from '../lib/judas-data';

describe('Governador WebGL Intel UHD 620 e integridade dos capítulos JUDAS', () => {
  it('detecta Intel UHD 620 como GPU integrada e desativa antialias, FBO de transmissão e excesso de partículas', () => {
    const perfilUhd = classificarRenderizadorGpu(
      'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)',
      8,
      16,
      false,
    );
    expect(perfilUhd.gpuIntegrada).toBe(true);
    expect(perfilUhd.nivel).toBe('uhd620_eco');
    expect(perfilUhd.antialiasAtivo).toBe(false);
    expect(perfilUhd.permitirTransmissaoFbo).toBe(false);
    expect(perfilUhd.dprMaximo).toBeLessThanOrEqual(1.15);
    expect(perfilUhd.particulasGalaxia).toBeLessThanOrEqual(8000);

    const perfilDedicado = classificarRenderizadorGpu(
      'ANGLE (NVIDIA, NVIDIA GeForce RTX 4080 Direct3D11 vs_5_0 ps_5_0)',
      16,
      32,
      false,
    );
    expect(perfilDedicado.gpuIntegrada).toBe(false);
    expect(perfilDedicado.nivel).toBe('dedicado');
    expect(perfilDedicado.permitirTransmissaoFbo).toBe(true);
  });

  it('gera texturas procedurais comprimidas de canal único (75% de economia frente a RGBA8) e descarta memória', () => {
    const tex = criarTexturaRuidoComprimida(128, 42);
    const bytesEsperadosCanalUnico = 128 * 128;
    const bytesRgbaEquivalente = 128 * 128 * 4;
    const bufferTex = tex.image.data;
    expect(bufferTex).not.toBeNull();
    expect(bufferTex?.byteLength).toBe(bytesEsperadosCanalUnico);
    expect(bufferTex?.byteLength).toBeLessThan(bytesRgbaEquivalente);
    expect(tex.generateMipmaps).toBe(true);

    const grupo = new THREE.Group();
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ map: tex });
    let geoDescartada = false;
    let matDescartado = false;
    let texDescartada = false;
    geo.addEventListener('dispose', () => { geoDescartada = true; });
    mat.addEventListener('dispose', () => { matDescartado = true; });
    tex.addEventListener('dispose', () => { texDescartada = true; });
    grupo.add(new THREE.Mesh(geo, mat));

    descartarObjeto3D(grupo);
    expect(geoDescartada).toBe(true);
    expect(matDescartado).toBe(true);
    expect(texDescartada).toBe(true);
  });

  it('assegura que todos os capítulos canônicos (Génesis, Traición, Deuda, Redención e pares) são offline-first sem CDN', () => {
    const conteudoCapitulo = readFileSync(
      resolve(process.cwd(), 'app/(immersive)/judas/[capitulo]/ChapterContent.tsx'),
      'utf8',
    );
    for (const capitulo of judasChapters) {
      const chave = capitulo.id.includes('-') ? `'${capitulo.id}'` : `${capitulo.id}:`;
      expect(conteudoCapitulo).toContain(chave);
    }
    expect(conteudoCapitulo).toContain('FronteiraCenaCapitulo');

    const arquivosCena = [
      'GenesisScene.tsx',
      'DiamondScene.tsx',
      'KeyScene.tsx',
      'MachineScene.tsx',
      'BibliaScene.tsx',
      'CognitionScene.tsx',
    ];
    for (const nome of arquivosCena) {
      const codigo = readFileSync(
        resolve(process.cwd(), 'app/(immersive)/judas/[capitulo]/components', nome),
        'utf8',
      );
      expect(codigo).not.toMatch(/<Environment\s+[^>]*preset=/);
      expect(codigo).not.toMatch(/https?:\/\/(?:raw\.githack\.com|cdn\.jsdelivr\.net|unpkg\.com)/i);
      expect(codigo).toContain('.dispose()');
    }
  });
});
