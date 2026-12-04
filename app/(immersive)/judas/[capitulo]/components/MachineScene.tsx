'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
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
 * Capítulo Redención: engrenagens mecânicas + florescimento orgânico consagrado.
 * 100% offline-first (substitui Environment CDN warehouse por ambiente PMREM forja),
 * geometria compartilhada para os nós orgânicos e descarte determinístico em Intel UHD 620.
 */
export function MachineScene() {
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
        camera={{ position: [0, 3, 12], fov: 45 }}
        dpr={[1, orcamento.dprMaximo]}
        frameloop={!visivel ? 'never' : reduced ? 'demand' : 'always'}
        gl={{
          antialias: orcamento.antialiasAtivo,
          powerPreference: orcamento.gpuIntegrada ? 'default' : 'high-performance',
        }}
        onCreated={({ gl, scene }) => {
          rendererRef.current = gl;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.1;
          scene.environment = obterAmbienteProceduralOffline(gl, 'forja');
        }}
      >
        <color attach="background" args={['#030008']} />
        <ambientLight intensity={0.26} />
        <pointLight position={[4, 6, 5]} intensity={52} color="#ff073a" distance={40} />
        <pointLight position={[-5, 2, -3]} intensity={22} color="#d4af37" distance={30} />
        <Machine reduced={reduced} />
        <OrganicGrowth reduced={reduced} />
        <OrbitControls enablePan={false} autoRotate={!reduced && visivel} autoRotateSpeed={0.3} minDistance={5} maxDistance={30} />
      </Canvas>
    </div>
  );
}

const DADOS_ENGRENAGENS = [
  { r: 2, teeth: 20, pos: [0, 0, 0] as [number, number, number], speed: 0.3 },
  { r: 1.2, teeth: 12, pos: [2.8, 0, 0] as [number, number, number], speed: -0.5 },
  { r: 0.8, teeth: 8, pos: [-2.5, 1.5, 0] as [number, number, number], speed: 0.7 },
  { r: 1.5, teeth: 16, pos: [1.5, -2.5, 0] as [number, number, number], speed: -0.4 },
] as const;

function Machine({ reduced }: { reduced: boolean }) {
  const matCompartilhado = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#2a1a18', metalness: 0.7, roughness: 0.4, flatShading: true }),
    [],
  );

  useEffect(() => () => {
    matCompartilhado.dispose();
  }, [matCompartilhado]);

  return (
    <group>
      {DADOS_ENGRENAGENS.map((g, i) => (
        <Gear
          key={i}
          radius={g.r}
          teeth={g.teeth}
          position={g.pos}
          speed={g.speed}
          reduced={reduced}
          material={matCompartilhado}
        />
      ))}
    </group>
  );
}

function Gear({
  radius,
  teeth,
  position,
  speed,
  reduced,
  material,
}: {
  radius: number;
  teeth: number;
  position: [number, number, number];
  speed: number;
  reduced: boolean;
  material: THREE.MeshStandardMaterial;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => new THREE.CylinderGeometry(radius, radius, 0.3, teeth * 2), [radius, teeth]);

  useEffect(() => () => {
    geometry.dispose();
  }, [geometry]);

  useFrame((_, dt) => {
    if (!reduced && ref.current) ref.current.rotation.z += speed * Math.min(dt, 0.05);
  });

  return <mesh ref={ref} geometry={geometry} material={material} position={position} rotation={[Math.PI / 2, 0, 0]} />;
}

function OrganicGrowth({ reduced }: { reduced: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const { geoUnitaria, matCompartilhado, esferas } = useMemo(() => {
    const geo = new THREE.SphereGeometry(1, 14, 12);
    const mat = new THREE.MeshStandardMaterial({
      color: '#8a0303',
      emissive: '#ff073a',
      emissiveIntensity: 0.35,
      roughness: 0.6,
      metalness: 0.1,
    });
    const lista = Array.from({ length: 20 }, (_, i) => {
      const angle = (i / 20) * Math.PI * 2;
      const r = 3 + ((i * 17) % 10) * 0.2;
      return {
        x: Math.cos(angle) * r,
        y: Math.sin(angle) * r,
        z: ((i % 5) - 2) * 0.35,
        size: 0.3 + (i % 7) * 0.07,
      };
    });
    return { geoUnitaria: geo, matCompartilhado: mat, esferas: lista };
  }, []);

  useEffect(() => () => {
    geoUnitaria.dispose();
    matCompartilhado.dispose();
  }, [geoUnitaria, matCompartilhado]);

  useFrame((_, d) => {
    if (ref.current && !reduced) ref.current.rotation.z += Math.min(d, 0.05) * 0.08;
  });

  return (
    <group ref={ref}>
      {esferas.map((s, i) => (
        <mesh key={i} geometry={geoUnitaria} material={matCompartilhado} position={[s.x, s.y, s.z]} scale={s.size} />
      ))}
    </group>
  );
}
