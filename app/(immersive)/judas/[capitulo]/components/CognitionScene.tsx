'use client';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { detectarPerfilGpuIntegrada, usePausaCenaInvisivel } from '@/lib/webgl-uhd620-governor';

const CONCEITOS = [
  { id: 'pedro', pos: [0, 0, 0] as [number, number, number], color: 0xff073a, size: 1.2 },
  { id: 'judas', pos: [3, 2, 0] as [number, number, number], color: 0xd4af37, size: 1 },
  { id: 'deuda', pos: [-3, 1, -2] as [number, number, number], color: 0x8a0303, size: 0.9 },
  { id: 'traicion', pos: [2, -2, 1] as [number, number, number], color: 0xff073a, size: 0.9 },
  { id: 'redencion', pos: [-2, -2, -1] as [number, number, number], color: 0x4de8e0, size: 0.9 },
  { id: 'espanol', pos: [0, 3, 2] as [number, number, number], color: 0x4de8e0, size: 0.8 },
  { id: 'rey', pos: [4, 0, -1] as [number, number, number], color: 0xd4af37, size: 0.7 },
  { id: 'guerrero', pos: [-4, 0, 1] as [number, number, number], color: 0xff073a, size: 0.7 },
  { id: 'mago', pos: [0, -3, 2] as [number, number, number], color: 0x8a0303, size: 0.7 },
  { id: 'amante', pos: [1, -3, -2] as [number, number, number], color: 0x4de8e0, size: 0.7 },
] as const;

const CONEXOES = [
  ['pedro', 'judas'], ['pedro', 'deuda'], ['pedro', 'traicion'],
  ['pedro', 'redencion'], ['pedro', 'espanol'],
  ['judas', 'rey'], ['deuda', 'guerrero'], ['traicion', 'mago'],
  ['redencion', 'amante'], ['espanol', 'rey'], ['espanol', 'guerrero'],
] as const;

/**
 * Anexo Cognición: grafo neural sem alocações na fase de renderização nem passes FBO de transmissão.
 */
export function CognitionScene() {
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const visivel = usePausaCenaInvisivel(containerRef);
  const [orcamento] = useState(() => detectarPerfilGpuIntegrada());

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%' }}>
      <Canvas
        camera={{ position: [0, 0, 25], fov: 50 }}
        dpr={[1, orcamento.dprMaximo]}
        frameloop={!visivel ? 'never' : 'demand'}
        gl={{ antialias: orcamento.antialiasAtivo }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1;
        }}
      >
        <color attach="background" args={['#030008']} />
        <ambientLight intensity={0.4} />
        <pointLight position={[5, 8, 10]} intensity={35} color="#ff073a" />
        <Connections />
        <ConceptNodes />
        <ThoughtParticles reduced={reduced} />
        <OrbitControls enablePan={false} minDistance={8} maxDistance={50} />
      </Canvas>
    </div>
  );
}

function Connections() {
  const { linha, geometry, material } = useMemo(() => {
    const positions: number[] = [];
    const mapa = Object.fromEntries(CONCEITOS.map(c => [c.id, c.pos]));
    for (const [a, b] of CONEXOES) {
      const pa = mapa[a];
      const pb = mapa[b];
      if (pa && pb) {
        positions.push(pa[0], pa[1], pa[2], pb[0], pb[1], pb[2]);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const m = new THREE.LineBasicMaterial({ color: 0xff073a, transparent: true, opacity: 0.36 });
    return { linha: new THREE.LineSegments(g, m), geometry: g, material: m };
  }, []);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  return <primitive object={linha} />;
}

function ConceptNodes() {
  const geoEsfera = useMemo(() => new THREE.SphereGeometry(1, 20, 16), []);

  useEffect(() => () => {
    geoEsfera.dispose();
  }, [geoEsfera]);

  return (
    <group>
      {CONCEITOS.map(c => (
        <mesh key={c.id} geometry={geoEsfera} position={c.pos} scale={c.size}>
          <meshStandardMaterial
            color={c.color}
            emissive={c.color}
            emissiveIntensity={0.28}
            roughness={0.22}
            metalness={0.45}
          />
        </mesh>
      ))}
    </group>
  );
}

function ThoughtParticles({ reduced }: { reduced: boolean }) {
  const { geometry, material } = useMemo(() => {
    const count = reduced ? 100 : 200;
    const positions = new Float32Array(count * 3);
    let semente = 202607;
    const aleatorio = () => {
      semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
      return semente / 4294967296;
    };
    for (let i = 0; i < count; i++) {
      const origem = CONCEITOS[Math.floor(aleatorio() * CONCEITOS.length)].pos;
      const destino = CONCEITOS[Math.floor(aleatorio() * CONCEITOS.length)].pos;
      const t = aleatorio();
      positions[i * 3] = origem[0] + (destino[0] - origem[0]) * t;
      positions[i * 3 + 1] = origem[1] + (destino[1] - origem[1]) * t;
      positions[i * 3 + 2] = origem[2] + (destino[2] - origem[2]) * t;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const m = new THREE.PointsMaterial({
      color: 0x4de8e0,
      size: 0.06,
      transparent: true,
      opacity: 0.65,
      sizeAttenuation: true,
    });
    return { geometry: g, material: m };
  }, [reduced]);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  return <points geometry={geometry} material={material} />;
}
