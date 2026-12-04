'use client';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { detectarPerfilGpuIntegrada, usePausaCenaInvisivel } from '@/lib/webgl-uhd620-governor';

/**
 * Anexo Biblia Música: visualização determinística 432 Hz / motivo F#m com geometrias compartilhadas.
 */
export function BibliaScene() {
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const visivel = usePausaCenaInvisivel(containerRef);
  const [orcamento] = useState(() => detectarPerfilGpuIntegrada());

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%' }}>
      <Canvas
        camera={{ position: [0, 0, 30], fov: 50 }}
        dpr={[1, orcamento.dprMaximo]}
        frameloop={!visivel ? 'never' : 'demand'}
        gl={{ antialias: orcamento.antialiasAtivo }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1;
        }}
      >
        <color attach="background" args={['#030008']} />
        <ambientLight intensity={0.45} />
        <pointLight position={[6, 10, 14]} intensity={40} color="#ff073a" />
        <FrequencyViz reduced={reduced} />
        <NoteLattice />
        <OrbitControls enablePan={false} minDistance={10} maxDistance={60} />
      </Canvas>
    </div>
  );
}

function FrequencyViz({ reduced }: { reduced: boolean }) {
  const { geoCaixa, matBarra, barras } = useMemo(() => {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({
      color: '#ff073a',
      emissive: '#ff073a',
      emissiveIntensity: reduced ? 0.35 : 0.5,
      metalness: 0.2,
      roughness: 0.6,
    });
    let semente = 432000;
    const aleatorio = () => {
      semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
      return semente / 4294967296;
    };
    const lista = Array.from({ length: 64 }, (_, i) => ({
      x: (i - 32) * 0.5,
      h: 0.4 + aleatorio() * 4.6,
    }));
    return { geoCaixa: geo, matBarra: mat, barras: lista };
  }, [reduced]);

  useEffect(() => () => {
    geoCaixa.dispose();
    matBarra.dispose();
  }, [geoCaixa, matBarra]);

  return (
    <group>
      {barras.map((b, i) => (
        <mesh key={i} geometry={geoCaixa} material={matBarra} position={[b.x, b.h / 2, 0]} scale={[0.3, b.h, 0.3]} />
      ))}
    </group>
  );
}

function NoteLattice() {
  const { geoToro, matToro, posicoes } = useMemo(() => {
    const geo = new THREE.TorusGeometry(0.5, 0.1, 8, 16);
    const mat = new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.8, roughness: 0.2 });
    const lista = Array.from({ length: 8 }, (_, i) => (i - 3.5) * 1.5);
    return { geoToro: geo, matToro: mat, posicoes: lista };
  }, []);

  useEffect(() => () => {
    geoToro.dispose();
    matToro.dispose();
  }, [geoToro, matToro]);

  return (
    <group position={[0, -8, 0]}>
      {posicoes.map((x, i) => (
        <mesh key={i} geometry={geoToro} material={matToro} position={[x, 0, 0]} />
      ))}
    </group>
  );
}
