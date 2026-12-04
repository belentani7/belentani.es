'use client';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import {
  criarTexturaRuidoComprimida,
  detectarPerfilGpuIntegrada,
  usePausaCenaInvisivel,
  type OrcamentoWebGlUhd620,
} from '@/lib/webgl-uhd620-governor';

/**
 * Capítulo Génesis / La Invitación: planeta procedural vivo + atmosfera Fresnel + disco de acreção.
 * Otimizado para Intel UHD 620: subdivisão adaptativa, textura de rugosidade comprimida 1-canal e dispose completo.
 */
export function GenesisScene() {
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const visivel = usePausaCenaInvisivel(containerRef);
  const [orcamento] = useState<OrcamentoWebGlUhd620>(() => detectarPerfilGpuIntegrada());

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%' }}>
      <Canvas
        camera={{ position: [0, 8, 36], fov: 42 }}
        dpr={[1, orcamento.dprMaximo]}
        frameloop={!visivel ? 'never' : reduced ? 'demand' : 'always'}
        gl={{
          antialias: orcamento.antialiasAtivo,
          powerPreference: orcamento.gpuIntegrada ? 'default' : 'high-performance',
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
      >
        <color attach="background" args={['#030008']} />
        <Stars
          radius={200}
          depth={100}
          count={reduced ? 900 : orcamento.estrelasFundo}
          factor={3.5}
          saturation={0}
          fade
          speed={reduced ? 0 : 0.2}
        />
        <ambientLight intensity={0.16} />
        <pointLight position={[20, 30, 10]} intensity={90} color="#ff073a" distance={90} />
        <pointLight position={[-15, -5, -20]} intensity={35} color="#d4af37" distance={70} />
        <directionalLight position={[10, 20, 5]} intensity={0.6} color="#ff6b8a" />
        <Planet reduced={reduced} subdivisao={orcamento.subdivisaoPlanetaGenesis} resolucaoTex={orcamento.resolucaoTexturaProcedural} />
        <Atmosphere segmentos={orcamento.segmentosEsfera} />
        <AccretionDisk reduced={reduced} totalParticulas={orcamento.gpuIntegrada ? 1400 : 2200} />
        <OrbitControls enablePan={false} autoRotate={!reduced && visivel} autoRotateSpeed={0.25} minDistance={18} maxDistance={70} />
      </Canvas>
    </div>
  );
}

function Planet({ reduced, subdivisao, resolucaoTex }: { reduced: boolean; subdivisao: number; resolucaoTex: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const { geo, mat, tex } = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(10, subdivisao);
    const pos = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = 0.35 * Math.sin(v.x * 0.45) * Math.cos(v.y * 0.38) * Math.sin(v.z * 0.41);
      v.setLength(10 + n);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    const t = criarTexturaRuidoComprimida(resolucaoTex, 9012026);
    const m = new THREE.MeshStandardMaterial({
      color: '#1a050c',
      roughness: 0.72,
      roughnessMap: t,
      metalness: 0.22,
      flatShading: true,
      emissive: '#3a0210',
      emissiveIntensity: 0.28,
    });
    return { geo: g, mat: m, tex: t };
  }, [subdivisao, resolucaoTex]);

  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
    tex.dispose();
  }, [geo, mat, tex]);

  useFrame((_, d) => {
    if (ref.current && !reduced) ref.current.rotation.y += Math.min(d, 0.05) * 0.08;
  });

  return <mesh ref={ref} geometry={geo} material={mat} />;
}

function Atmosphere({ segmentos }: { segmentos: readonly [number, number] }) {
  const { geo, mat } = useMemo(() => {
    const g = new THREE.SphereGeometry(10, segmentos[0], segmentos[1]);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        c: { value: new THREE.Color('#ff073a') },
        o: { value: 0.85 },
      },
      vertexShader: 'varying vec3 n; varying vec3 v; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); n = normalize(normalMatrix*normal); v = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 c; uniform float o; varying vec3 n; varying vec3 v; void main(){ float f = pow(1. - max(dot(n,v),0.), 3.2); gl_FragColor = vec4(c*f*2.4, f*o); }',
    });
    return { geo: g, mat: m };
  }, [segmentos]);

  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);

  return <mesh scale={1.08} geometry={geo} material={mat} />;
}

function AccretionDisk({ reduced, totalParticulas }: { reduced: boolean; totalParticulas: number }) {
  const ref = useRef<THREE.Points>(null);
  const { geo, mat } = useMemo(() => {
    const pos = new Float32Array(totalParticulas * 3);
    const col = new Float32Array(totalParticulas * 3);
    const red = new THREE.Color('#ff073a');
    const gold = new THREE.Color('#d4af37');
    let semente = 4321988;
    const aleatorio = () => {
      semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
      return semente / 4294967296;
    };
    for (let i = 0; i < totalParticulas; i++) {
      const a = (i / totalParticulas) * Math.PI * 2 + aleatorio() * 0.25;
      const r = 12.5 + aleatorio() * 10;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (aleatorio() - 0.5) * 1.1;
      pos[i * 3 + 2] = Math.sin(a) * r;
      const c = aleatorio() > 0.78 ? gold : red;
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({
      size: 0.2,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    return { geo: g, mat: m };
  }, [totalParticulas]);

  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);

  useFrame((_, d) => {
    if (ref.current && !reduced) ref.current.rotation.y += Math.min(d, 0.05) * 0.12;
  });

  return <points ref={ref} geometry={geo} material={mat} />;
}
