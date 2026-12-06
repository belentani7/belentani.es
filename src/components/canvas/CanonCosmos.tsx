'use client';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { detectarPerfilGpuIntegrada, usePausaCenaInvisivel } from '@/lib/webgl-uhd620-governor';

/**
 * Galáxia canônica: vermelho sangue + ouro antigo.
 * Otimizada para Intel UHD 620: sem preserveDrawingBuffer, antialias adaptativo e descarte completo de buffers GPU.
 */
function Galaxy({ calm, chapter, contagemParticulas }: { calm: boolean; chapter: number; contagemParticulas: number }) {
  const group = useRef<THREE.Group>(null);
  const { geometriaPontos, materialPontos, geometriaEsfera, materialEsfera, geometriaToro, materialToro } = useMemo(() => {
    const positions = new Float32Array(contagemParticulas * 3);
    const colors = new Float32Array(contagemParticulas * 3);
    let seed = 1979;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const red = new THREE.Color('#ff073a');
    const blood = new THREE.Color('#8a0303');
    const gold = new THREE.Color('#d4af37');
    const ink = new THREE.Color('#f2e8ef');
    for (let i = 0; i < contagemParticulas; i++) {
      const arm = i % 4;
      const radius = 0.4 + random() * 12;
      const angle = (arm * Math.PI * 2) / 4 + radius * 0.55 + (random() - 0.5) * 0.35;
      const spread = (random() - 0.5) * (0.15 + radius * 0.08);
      positions.set(
        [
          Math.cos(angle) * radius + spread,
          (random() - 0.5) * (0.15 + radius * 0.07),
          Math.sin(angle) * radius + spread * 0.8,
        ],
        i * 3,
      );
      const pick = random();
      const color = pick > 0.92 ? gold : pick > 0.55 ? red : pick > 0.12 ? blood : ink;
      colors.set([color.r, color.g, color.b], i * 3);
    }

    const geoPts = new THREE.BufferGeometry();
    geoPts.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geoPts.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const matPts = new THREE.PointsMaterial({
      size: 0.055,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    const geoEsf = new THREE.SphereGeometry(0.35, 16, 16);
    const matEsf = new THREE.MeshBasicMaterial({ color: '#ff073a' });
    const geoTor = new THREE.TorusGeometry(2.2, 0.012, 8, 96);
    const matTor = new THREE.MeshBasicMaterial({ color: '#d4af37', transparent: true, opacity: 0.7 });

    return {
      geometriaPontos: geoPts,
      materialPontos: matPts,
      geometriaEsfera: geoEsf,
      materialEsfera: matEsf,
      geometriaToro: geoTor,
      materialToro: matTor,
    };
  }, [contagemParticulas]);

  useEffect(() => () => {
    geometriaPontos.dispose();
    materialPontos.dispose();
    geometriaEsfera.dispose();
    materialEsfera.dispose();
    geometriaToro.dispose();
    materialToro.dispose();
  }, [geometriaPontos, materialPontos, geometriaEsfera, materialEsfera, geometriaToro, materialToro]);

  useFrame((_, delta) => {
    if (group.current && !calm) group.current.rotation.y += Math.min(delta, 0.05) * 0.038;
  });

  return (
    <group ref={group} rotation={[0.35, chapter * 0.15, 0.12]} scale={1.15}>
      <points geometry={geometriaPontos} material={materialPontos} />
      <mesh geometry={geometriaEsfera} material={materialEsfera} />
      <mesh geometry={geometriaToro} material={materialToro} rotation={[Math.PI / 2, 0, 0]} />
    </group>
  );
}

export default function CanonCosmos({ calm, chapter }: { calm: boolean; chapter: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const visivel = usePausaCenaInvisivel(containerRef);
  const [orcamento] = useState(() => detectarPerfilGpuIntegrada());

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%' }}>
      <Canvas
        camera={{ position: [0, 6.5, 11], fov: 52 }}
        dpr={[1, orcamento.dprMaximo]}
        gl={{
          antialias: orcamento.antialiasAtivo,
          alpha: true,
          powerPreference: orcamento.gpuIntegrada ? 'default' : 'high-performance',
        }}
        frameloop={!visivel ? 'never' : calm ? 'demand' : 'always'}
        style={{ background: 'transparent' }}
      >
        <color attach="background" args={['#030008']} />
        <ambientLight intensity={0.4} />
        <pointLight position={[2, 3, 4]} intensity={35} color="#ff073a" distance={40} />
        <pointLight position={[-5, 1, -2]} intensity={12} color="#d4af37" distance={30} />
        <Galaxy calm={calm} chapter={chapter} contagemParticulas={orcamento.particulasCosmos} />
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          autoRotate={!calm && visivel}
          autoRotateSpeed={0.35}
          minPolarAngle={0.4}
          maxPolarAngle={1.35}
        />
      </Canvas>
    </div>
  );
}
