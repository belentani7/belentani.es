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
 * Capítulo Traición / El Exceso: Diamante IOR 2.417 sobre vazio cósmico.
 * 100% offline-first (substitui Environment CDN externo por mapa PMREM procedural)
 * e elimina passo FBO de transmissão em Intel UHD 620 mantendo reflexo cristalino.
 */
export function DiamondScene() {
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
        camera={{ position: [0, 1.2, 8], fov: 38 }}
        dpr={[1, orcamento.dprMaximo]}
        frameloop={!visivel ? 'never' : reduced ? 'demand' : 'always'}
        gl={{
          antialias: orcamento.antialiasAtivo,
          powerPreference: orcamento.gpuIntegrada ? 'default' : 'high-performance',
        }}
        onCreated={({ gl, scene }) => {
          rendererRef.current = gl;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.35;
          scene.environment = obterAmbienteProceduralOffline(gl, 'noite');
        }}
      >
        <color attach="background" args={['#030008']} />
        <ambientLight intensity={0.28} />
        <pointLight position={[4, 6, 5]} intensity={62} color="#ff073a" distance={40} />
        <pointLight position={[-5, -2, 3]} intensity={28} color="#d4af37" distance={30} />
        <Diamond reduced={reduced} permitirTransmissao={orcamento.permitirTransmissaoFbo} />
        <OrbitControls enablePan={false} autoRotate={!reduced && visivel} autoRotateSpeed={0.8} minDistance={4} maxDistance={16} />
      </Canvas>
    </div>
  );
}

function Diamond({ reduced, permitirTransmissao }: { reduced: boolean; permitirTransmissao: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const { geo, mat } = useMemo(() => {
    const g = new THREE.OctahedronGeometry(1.6, 0);
    const m = permitirTransmissao
      ? new THREE.MeshPhysicalMaterial({
          color: '#ffffff',
          transmission: 0.92,
          ior: 2.417,
          thickness: 2.2,
          roughness: 0.02,
          metalness: 0.05,
          clearcoat: 1,
          clearcoatRoughness: 0.05,
          envMapIntensity: 1.8,
          transparent: true,
          opacity: 0.95,
        })
      : new THREE.MeshPhysicalMaterial({
          color: '#f8e6ec',
          ior: 2.417,
          roughness: 0.05,
          metalness: 0.38,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
          reflectivity: 1,
          envMapIntensity: 2.1,
          emissive: '#3b0412',
          emissiveIntensity: 0.25,
          transparent: true,
          opacity: 0.92,
        });
    return { geo: g, mat: m };
  }, [permitirTransmissao]);

  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);

  useFrame((_, d) => {
    if (ref.current && !reduced) ref.current.rotation.y += Math.min(d, 0.05) * 0.35;
  });

  return <mesh ref={ref} scale={1.4} geometry={geo} material={mat} />;
}
