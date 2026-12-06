'use client';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import {
  descartarCacheAmbienteRenderizador,
  detectarPerfilGpuIntegrada,
  obterAmbienteProceduralOffline,
  usePausaCenaInvisivel,
  type OrcamentoWebGlUhd620,
} from '@/lib/webgl-uhd620-governor';

/**
 * Capítulo La Deuda: chave de ouro antigo + corrente compartilhada + cadeado entreaberto.
 * 100% offline-first (zero CDN), geometria única compartilhada nos 14 elos e descarte determinístico.
 */
export function KeyScene() {
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const visivel = usePausaCenaInvisivel(containerRef);
  const [orcamento] = useState<OrcamentoWebGlUhd620>(() => detectarPerfilGpuIntegrada());
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  useEffect(() => () => {
    descartarCacheAmbienteRenderizador(rendererRef.current);
    rendererRef.current = null;
  }, []);

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%' }}>
      <Canvas
        camera={{ position: [0, 1.5, 9], fov: 40 }}
        dpr={[1, orcamento.dprMaximo]}
        frameloop={!visivel ? 'never' : reduced ? 'demand' : 'always'}
        gl={{
          antialias: orcamento.antialiasAtivo,
          powerPreference: orcamento.gpuIntegrada ? 'default' : 'high-performance',
        }}
        onCreated={({ gl, scene }) => {
          rendererRef.current = gl;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.15;
          scene.environment = obterAmbienteProceduralOffline(gl, 'ouro');
        }}
      >
        <color attach="background" args={['#030008']} />
        <ambientLight intensity={0.22} />
        <pointLight position={[3, 5, 4]} intensity={42} color="#d4af37" distance={35} />
        <pointLight position={[-4, -1, 2]} intensity={18} color="#ff073a" distance={28} />
        <KeyBody reduced={reduced} gpuIntegrada={orcamento.gpuIntegrada} />
        <Chain />
        <LockHalfOpen />
        <DustParticles reduced={reduced} />
        <OrbitControls enablePan={false} autoRotate={!reduced && visivel} autoRotateSpeed={0.45} minDistance={4} maxDistance={18} />
      </Canvas>
    </div>
  );
}

function KeyBody({ reduced, gpuIntegrada }: { reduced: boolean; gpuIntegrada: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const { bow, shaft, bit, mat } = useMemo(() => {
    const segTubo = gpuIntegrada ? 16 : 24;
    const segRadial = gpuIntegrada ? 32 : 48;
    const bowGeo = new THREE.TorusGeometry(0.85, 0.22, segTubo, segRadial);
    const shaftGeo = new THREE.CylinderGeometry(0.16, 0.16, 2.8, segTubo);
    const bitShape = new THREE.Shape();
    bitShape.moveTo(0, 0);
    bitShape.lineTo(0.55, 0);
    bitShape.lineTo(0.55, 0.35);
    bitShape.lineTo(0.28, 0.35);
    bitShape.lineTo(0.28, 0.55);
    bitShape.lineTo(0.55, 0.55);
    bitShape.lineTo(0.55, 0.9);
    bitShape.lineTo(0, 0.9);
    bitShape.closePath();
    const bitGeo = new THREE.ExtrudeGeometry(bitShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelSegments: gpuIntegrada ? 2 : 3,
      bevelSize: 0.03,
      bevelThickness: 0.03,
    });
    bitGeo.center();

    const materialOuro = new THREE.MeshPhysicalMaterial({
      color: 0xd4af37,
      metalness: 0.92,
      roughness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.4,
    });

    return { bow: bowGeo, shaft: shaftGeo, bit: bitGeo, mat: materialOuro };
  }, [gpuIntegrada]);

  useEffect(() => () => {
    bow.dispose();
    shaft.dispose();
    bit.dispose();
    mat.dispose();
  }, [bow, shaft, bit, mat]);

  useFrame((_, d) => {
    if (ref.current && !reduced) ref.current.rotation.y += Math.min(d, 0.05) * 0.25;
  });

  return (
    <group ref={ref} position={[0, 0.4, 0]} rotation={[0.15, 0.4, 0.1]}>
      <mesh geometry={bow} material={mat} position={[0, 1.55, 0]} />
      <mesh geometry={shaft} material={mat} position={[0, 0.05, 0]} />
      <mesh geometry={bit} material={mat} position={[0.35, -1.25, 0]} rotation={[0, 0, -Math.PI / 2]} />
    </group>
  );
}

function Chain() {
  const { geoCompartilhada, matCompartilhado, posicoes } = useMemo(() => {
    const geo = new THREE.TorusGeometry(0.18, 0.045, 8, 18);
    const mat = new THREE.MeshStandardMaterial({ color: 0x8a6d1f, metalness: 0.85, roughness: 0.28 });
    const lista = Array.from({ length: 14 }, (_, i) => ({
      y: -2.1 - i * 0.38,
      rot: i % 2 === 0 ? Math.PI / 2 : 0,
    }));
    return { geoCompartilhada: geo, matCompartilhado: mat, posicoes: lista };
  }, []);

  useEffect(() => () => {
    geoCompartilhada.dispose();
    matCompartilhado.dispose();
  }, [geoCompartilhada, matCompartilhado]);

  return (
    <group>
      {posicoes.map((l, i) => (
        <mesh key={i} geometry={geoCompartilhada} material={matCompartilhado} position={[0, l.y, 0]} rotation={[l.rot, 0, 0]} />
      ))}
    </group>
  );
}

function LockHalfOpen() {
  const { body, shackle, mat } = useMemo(() => {
    const bodyGeo = new THREE.BoxGeometry(0.9, 0.7, 0.35);
    const shackleGeo = new THREE.TorusGeometry(0.32, 0.07, 10, 24, Math.PI);
    const m = new THREE.MeshStandardMaterial({
      color: 0x6a5218,
      metalness: 0.9,
      roughness: 0.35,
    });
    return { body: bodyGeo, shackle: shackleGeo, mat: m };
  }, []);

  useEffect(() => () => {
    body.dispose();
    shackle.dispose();
    mat.dispose();
  }, [body, shackle, mat]);

  return (
    <group position={[1.8, -3.6, 0.3]} rotation={[0.2, -0.5, 0.15]}>
      <mesh geometry={body} material={mat} />
      <mesh geometry={shackle} material={mat} position={[0.12, 0.45, 0]} rotation={[0, 0, 0.55]} />
    </group>
  );
}

function DustParticles({ reduced }: { reduced: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const { geo, mat } = useMemo(() => {
    const n = 220;
    const pos = new Float32Array(n * 3);
    let semente = 7772026;
    const aleatorio = () => {
      semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
      return semente / 4294967296;
    };
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (aleatorio() - 0.5) * 18;
      pos[i * 3 + 1] = (aleatorio() - 0.5) * 12 - 2;
      pos[i * 3 + 2] = (aleatorio() - 0.5) * 18;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({
      color: '#d4af37',
      size: 0.045,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      sizeAttenuation: true,
    });
    return { geo: g, mat: m };
  }, []);

  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);

  useFrame((_, d) => {
    if (ref.current && !reduced) ref.current.rotation.y += Math.min(d, 0.05) * 0.04;
  });

  return <points ref={ref} geometry={geo} material={mat} />;
}
