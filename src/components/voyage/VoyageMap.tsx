'use client';

import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, Line, OrbitControls, Stars } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from 'react';
import * as THREE from 'three';
import { EntryAtmosphere } from './EntryAtmosphere';
import { ENTRY_SECONDS, entryEnvelope } from './entryTimeline';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { VoyagePlace } from '@/lib/voyage-places';
import {
  criarTexturaRuidoComprimida,
  descartarCacheAmbienteRenderizador,
  detectarPerfilGpuIntegrada,
  usePausaCenaInvisivel,
  type OrcamentoWebGlUhd620,
} from '@/lib/webgl-uhd620-governor';
import {
  atmosphereFragment, celestialVertex, cloudFragment, planetFragment, starFragment, starVertex,
} from './CelestialMaterials';

/**
 * Atlas próprio 'Una galaxia que se recorre': CanonCosmos + Visual Engine + nave orbital.
 * Otimizado para Intel UHD 620: pool único de geometrias unitárias compartilhadas (>95% menos vértices),
 * compressão de textura procedural de canal único, pausa automática fora de foco e descarte de memória.
 */
// Stable portal target outside the R3F canvas tree. Mounting drei's <Html> inside
// the canvas parent makes React 19 try to remove an already-detached node on
// teardown (NotFoundError: removeChild). Keeping the portal at body level avoids it.
let labelPortalElement: HTMLDivElement | null = null;
function getLabelPortal(): HTMLDivElement | null {
  if (typeof document === 'undefined') return null;
  if (!labelPortalElement || !labelPortalElement.isConnected) {
    labelPortalElement = document.createElement('div');
    labelPortalElement.id = 'voyage-label-portal';
    labelPortalElement.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:1';
    document.body.appendChild(labelPortalElement);
  }
  return labelPortalElement;
}

export function placePosition(index: number, total: number): THREE.Vector3 {
  if (index === 0) return new THREE.Vector3();
  const angle = index * 2.399963229728653;
  const ring = index / Math.max(1, total - 1);
  const radius = 6.4 + Math.sqrt(ring) * 23.5 + (index % 3) * 0.45;
  const height = Math.sin(index * 2.3) * (1.4 + ring * 2.2);
  return new THREE.Vector3(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
}

interface PoolGeometriasCompartilhadas {
  esferaSuperficie: THREE.SphereGeometry;
  esferaAtmosfera: THREE.SphereGeometry;
  esferaNuvens: THREE.SphereGeometry;
  aneisOrbitais: readonly [THREE.RingGeometry, THREE.RingGeometry, THREE.RingGeometry];
  anelSelecao: THREE.RingGeometry;
  luaIcosaedro: THREE.IcosahedronGeometry;
  farolOctaedro: THREE.OctahedronGeometry;
  texturaGraoComprimida: THREE.DataTexture;
}

function criarPoolGeometrias(orcamento: OrcamentoWebGlUhd620): PoolGeometriasCompartilhadas {
  const [segW, segH] = orcamento.segmentosEsfera;
  const segAtmW = Math.max(16, Math.floor(segW * 0.75));
  const segAtmH = Math.max(12, Math.floor(segH * 0.75));
  const segNuvW = Math.max(14, Math.floor(segW * 0.6));
  const segNuvH = Math.max(10, Math.floor(segH * 0.6));
  const segAnel = orcamento.gpuIntegrada ? 64 : 112;

  return {
    esferaSuperficie: new THREE.SphereGeometry(1, segW, segH),
    esferaAtmosfera: new THREE.SphereGeometry(1, segAtmW, segAtmH),
    esferaNuvens: new THREE.SphereGeometry(1, segNuvW, segNuvH),
    aneisOrbitais: [
      new THREE.RingGeometry(1.4, 1.455, segAnel),
      new THREE.RingGeometry(1.62, 1.675, segAnel),
      new THREE.RingGeometry(1.83, 1.885, segAnel),
    ],
    anelSelecao: new THREE.RingGeometry(1.7, 1.74, segAnel),
    luaIcosaedro: new THREE.IcosahedronGeometry(0.12, orcamento.gpuIntegrada ? 1 : 2),
    farolOctaedro: new THREE.OctahedronGeometry(1, 0),
    texturaGraoComprimida: criarTexturaRuidoComprimida(orcamento.resolucaoTexturaProcedural, 17091988),
  };
}

function descartarPoolGeometrias(pool: PoolGeometriasCompartilhadas): void {
  pool.esferaSuperficie.dispose();
  pool.esferaAtmosfera.dispose();
  pool.esferaNuvens.dispose();
  for (const anel of pool.aneisOrbitais) anel.dispose();
  pool.anelSelecao.dispose();
  pool.luaIcosaedro.dispose();
  pool.farolOctaedro.dispose();
  pool.texturaGraoComprimida.dispose();
}

export function VoyageMap({
  places, currentId, onSelect, interactive = false, focusId = null, resetToken = 0,
  cinematicEntry = false, onEntryReady, onEntryComplete,
}: {
  places: VoyagePlace[];
  currentId: string;
  onSelect: (id: string) => void;
  interactive?: boolean;
  focusId?: string | null;
  resetToken?: number;
  cinematicEntry?: boolean;
  onEntryReady?: () => void;
  onEntryComplete?: () => void;
}) {
  const reduced = useReducedMotion();
  const entryProgress = useRef(0);
  // FLY (higher) — temporary home-only visual, automatically expires at midnight CET.
  const [flyFeather, setFlyFeather] = useState(false);
  useEffect(() => {
    const end = Date.parse('2026-12-31T23:00:00Z');
    if (window.location.pathname !== '/' || Date.now() >= end) return;
    setFlyFeather(true);
    const timer = window.setTimeout(() => setFlyFeather(false), end - Date.now());
    return () => window.clearTimeout(timer);
  }, []);
  const containerRef = useRef<HTMLDivElement>(null);
  const cenaVisivel = usePausaCenaInvisivel(containerRef);
  const [orcamento, setOrcamento] = useState<OrcamentoWebGlUhd620>(() => detectarPerfilGpuIntegrada());
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const labelPortalRef = useRef<HTMLElement | null>(null);
  if (!labelPortalRef.current && typeof document !== 'undefined') labelPortalRef.current = getLabelPortal();

  const pool = useMemo(() => criarPoolGeometrias(orcamento), [orcamento]);

  useEffect(() => () => {
    document.body.style.cursor = '';
    descartarPoolGeometrias(pool);
  }, [pool]);

  useEffect(() => () => {
    if (rendererRef.current) {
      descartarCacheAmbienteRenderizador(rendererRef.current);
      rendererRef.current = null;
    }
  }, []);

  const modoLoop = !cenaVisivel ? 'never' : reduced && !cinematicEntry ? 'demand' : 'always';
  const limiteDpr = interactive ? orcamento.dprMaximo : Math.min(orcamento.dprMaximo, 1.15);
  const contagemPoeira = reduced
    ? Math.min(4500, orcamento.particulasGalaxia)
    : interactive
      ? orcamento.particulasGalaxia
      : Math.floor(orcamento.particulasGalaxia * 0.6);

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%' }}>
      <Canvas
        camera={{ position: cinematicEntry ? [0, 8, 148] : [0, 31, 48], fov: 48, near: 0.08, far: 520 }}
        dpr={[1, limiteDpr]}
        frameloop={modoLoop}
        gl={{
          antialias: orcamento.antialiasAtivo,
          powerPreference: orcamento.gpuIntegrada ? 'default' : 'high-performance',
          stencil: false,
          depth: true,
        }}
        onCreated={({ gl }) => {
          rendererRef.current = gl;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.18;
          const detectado = detectarPerfilGpuIntegrada(gl.getContext());
          if (detectado.nivel !== orcamento.nivel) {
            setOrcamento(detectado);
          }
          const dom = gl.domElement;
          const aoPerderContexto = (ev: Event) => {
            ev.preventDefault();
          };
          dom.addEventListener('webglcontextlost', aoPerderContexto, { passive: false });
        }}
        style={{ touchAction: interactive ? 'none' : 'auto' }}
      >
        <color attach="background" args={['#030208']} />
        <fog attach="fog" args={['#030208', 90, 280]} />
        <Stars
          radius={240}
          depth={120}
          count={reduced ? 900 : orcamento.estrelasFundo}
          factor={3.4}
          saturation={0.25}
          fade
          speed={reduced ? 0 : 0.12}
        />
        <ambientLight intensity={0.24} />
        <pointLight position={[0, 5, 1]} color="#ff174d" intensity={72} distance={42} />
        <pointLight position={[-11, 6, -10]} color="#d4af37" intensity={20} distance={48} />
        <pointLight position={[18, -5, 16]} color="#4de8e0" intensity={10} distance={58} />
        <GalaxyDust count={contagemPoeira} reduced={reduced} />
        {!cinematicEntry && <GalaxyRoutes places={places} currentId={currentId} />}
        {places.map((place, index) => (
          <PlanetNode
            key={place.id}
            place={place}
            index={index}
            total={places.length}
            active={place.id === currentId}
            reduced={reduced}
            showLabel={interactive}
            pool={pool}
            permitirTransmissaoFbo={orcamento.permitirTransmissaoFbo}
            onSelect={onSelect}
            labelPortal={labelPortalRef as RefObject<HTMLElement>}
          />
        ))}
        <VoyageShip
          places={places}
          currentId={currentId}
          reduced={reduced}
          permitirTransmissaoFbo={orcamento.permitirTransmissaoFbo}
          cinematicProgress={cinematicEntry ? entryProgress : undefined}
        />
        {cinematicEntry && <><EntryFlight progressRef={entryProgress} reduced={reduced} onReady={onEntryReady} onComplete={onEntryComplete} /><EntryAtmosphere progress={entryProgress} lightweight={orcamento.gpuIntegrada} /></>}
        {flyFeather && <FlyWhiteFeather lightweight={orcamento.gpuIntegrada} reduced={reduced} progress={cinematicEntry ? entryProgress : undefined} />}
        {interactive && <CameraFlight places={places} focusId={focusId} resetToken={resetToken} reduced={reduced} />}
      </Canvas>
    </div>
  );
}

/** FLY (higher): sculpted rachis and individual curved, tapered barb ribbons.
 * One indexed mesh for all barbs, one for the quill; no textures or external assets.
 */
function FlyWhiteFeather({ lightweight, reduced, progress }: {
  lightweight: boolean; reduced: boolean; progress?: { current: number };
}) {
  const group = useRef<THREE.Group>(null);
  const sculpture = useRef<THREE.Group>(null);
  const offset = useMemo(() => new THREE.Vector3(), []);
  const geometry = useMemo(() => {
    const positions: number[] = [], colors: number[] = [], indices: number[] = [];
    const count = lightweight ? 150 : 260;
    const steps = lightweight ? 6 : 9;
    const spineX = (t: number) => .14 * Math.sin(t * Math.PI) - .055 * t * t;
    const spineZ = (t: number) => .11 * Math.sin(t * Math.PI * .83);
    for (const side of [-1, 1]) {
      for (let i = 0; i < count; i++) {
        const t = .075 + .90 * i / (count - 1);
        const width = Math.pow(Math.sin(Math.PI * t), .77) * (side === 1 ? .57 : .43);
        const variation = 1 + .024 * Math.sin(i * 2.39996) + .014 * Math.cos(i * .83);
        const split = 1 - .12 * Math.pow(Math.max(0, Math.sin(i * .127 + side)), 22);
        const base = positions.length / 3;
        for (let j = 0; j <= steps; j++) {
          const u = j / steps;
          const x = spineX(t) + side * width * variation * split * Math.pow(u, 1.08);
          const y = -1.32 + t * 2.65 + (.24 + width * .72) * u * (1 - .25 * t);
          const z = spineZ(t) + .19 * Math.sin(Math.PI * u) * width + side * .06 * u * u;
          const thickness = (lightweight ? .008 : .0055) * (1 - .86 * u);
          const shade = .72 + .26 * (1 - u * .38) + .035 * Math.sin(i * 1.7);
          for (const edge of [-1, 1]) {
            positions.push(x, y + edge * thickness, z + edge * thickness * .3);
            colors.push(shade, shade * .993, Math.min(1, shade * 1.015));
          }
          if (j < steps) {
            const k = base + j * 2;
            if (side > 0) indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
            else indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
          }
        }
      }
    }
    const vanes = new THREE.BufferGeometry();
    vanes.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    vanes.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    vanes.setIndex(indices);
    vanes.computeVertexNormals();
    const points = Array.from({ length: 28 }, (_, i) => {
      const t = i / 27;
      return new THREE.Vector3(spineX(t), -1.58 + 2.89 * t, spineZ(t));
    });
    const rachis = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, .016, 8, false);
    return { vanes, rachis };
  }, [lightweight]);
  const material = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexColors: true,
    vertexShader: `
      varying vec3 vNormal; varying vec3 vView; varying vec3 vTint;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        vNormal=normalize(normalMatrix*normal); vView=normalize(-mv.xyz); vTint=color;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec3 vNormal; varying vec3 vView; varying vec3 vTint;
      void main(){
        vec3 n=normalize(vNormal); if(!gl_FrontFacing)n=-n;
        float rim=pow(1.-clamp(abs(dot(n,normalize(vView))),0.,1.),2.);
        float key=max(0.,dot(n,normalize(vec3(-.6,.7,1.))));
        float silk=pow(max(0.,dot(n,normalize(vec3(.4,.1,1.)))),12.);
        vec3 col=vTint*(.52+.42*key)+vec3(.30,.34,.40)*rim+vec3(.12)*silk;
        gl_FragColor=vec4(clamp(col,0.,1.),1.);
        #include <colorspace_fragment>
      }`,
  }), []);
  useEffect(() => () => {
    geometry.vanes.dispose(); geometry.rachis.dispose();
  }, [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ camera, size, clock }) => {
    if (!group.current || !sculpture.current) return;
    const p = progress?.current ?? 1;
    group.current.visible = p >= .83;
    const t = reduced ? 0 : clock.elapsedTime;
    const distance = 8;
    const halfHeight = camera instanceof THREE.PerspectiveCamera
      ? Math.tan(THREE.MathUtils.degToRad(camera.fov * .5)) * distance : 3.5;
    const aspect = size.width / Math.max(1, size.height);
    offset.set(halfHeight * aspect * (aspect < .8 ? .42 : .48),
      halfHeight * (.13 + .045 * Math.sin(t * .7)), -distance);
    group.current.position.copy(offset.applyQuaternion(camera.quaternion).add(camera.position));
    group.current.quaternion.copy(camera.quaternion);
    const scale = halfHeight * Math.min(.38, aspect * .52) * (.65 + .35 * THREE.MathUtils.smoothstep(p,.83,1));
    group.current.scale.setScalar(scale);
    sculpture.current.rotation.set(.16 + Math.sin(t * .43) * .17,
      .26 + Math.sin(t * .51) * .58, -.37 + Math.sin(t * .37) * .13);
  });
  return (
    <group ref={group} visible={false}>
      <group ref={sculpture}>
        <mesh geometry={geometry.vanes} material={material} raycast={() => undefined} />
        <mesh geometry={geometry.rachis} raycast={() => undefined}>
          <meshBasicMaterial color="#f4f2e9" />
        </mesh>
      </group>
    </group>
  );
}

function GalaxyDust({ count, reduced }: { count: number; reduced: boolean }) {
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = ['#ff294f', '#9e183c', '#d7a562', '#faecdf', '#562052', '#4de8e0'].map((c) => new THREE.Color(c));
    let seed = 17091988;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < count; i++) {
      const arm = i % 6;
      const radius = Math.pow(random(), 0.7) * 39 + 0.25;
      const angle = arm * Math.PI * 2 / 6 + radius * 0.34 + (random() - 0.5) * 0.46;
      const spread = (random() - 0.5) * (0.4 + radius * 0.18);
      positions[i * 3] = Math.cos(angle) * radius + Math.cos(angle + Math.PI / 2) * spread;
      positions[i * 3 + 1] = (random() - 0.5) * (0.3 + radius * 0.15);
      positions[i * 3 + 2] = Math.sin(angle) * radius + Math.sin(angle + Math.PI / 2) * spread;
      const pick = random();
      const color = palette[pick > 0.985 ? 5 : pick > 0.96 ? 3 : pick > 0.82 ? 2 : pick > 0.32 ? 0 : pick > 0.08 ? 1 : 4];
      const offset = i * 3;
      colors[offset] = color.r;
      colors[offset + 1] = color.g;
      colors[offset + 2] = color.b;
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    result.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return result;
  }, [count]);
  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: starVertex, fragmentShader: starFragment,
    uniforms: { uSize: { value: 78 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }), []);
  const points = useRef<THREE.Points>(null);
  useEffect(() => () => { geometry.dispose(); }, [geometry]);
  useEffect(() => () => { material.dispose(); }, [material]);
  useFrame((_, delta) => { if (points.current && !reduced) points.current.rotation.y += Math.min(delta, 0.05) * 0.013; });
  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} />;
}

function PlanetNode({
  place, index, total, active, reduced, showLabel, pool, permitirTransmissaoFbo, onSelect, labelPortal,
}: {
  place: VoyagePlace;
  index: number;
  total: number;
  active: boolean;
  reduced: boolean;
  showLabel: boolean;
  pool: PoolGeometriasCompartilhadas;
  permitirTransmissaoFbo: boolean;
  onSelect: (id: string) => void;
  labelPortal: RefObject<HTMLElement>;
}) {
  const position = useMemo(() => placePosition(index, total), [index, total]);
  const radius = index === 0 ? 1.52 : 0.66 + (index % 5) * 0.11;
  const body = useRef<THREE.Group>(null);
  const surface = useRef<THREE.ShaderMaterial>(null);
  const clouds = useRef<THREE.Mesh>(null);
  const beacon = useRef<THREE.Mesh>(null);
  const color = useMemo(() => new THREE.Color(place.accent), [place.accent]);
  const dark = useMemo(() => color.clone().multiplyScalar(index === 0 ? 0.11 : 0.21), [color, index]);
  const surfaceUniforms = useMemo(() => ({
    uColor: { value: color }, uShadow: { value: dark }, uSeed: { value: index * 1.67 },
    uKind: { value: index === 0 ? 2 : index % 4 === 0 ? 1 : index % 3 === 0 ? 2 : 0 },
    uTime: { value: 0 },
  }), [color, dark, index]);
  const airUniforms = useMemo(() => ({ uColor: { value: color } }), [color]);
  const cloudUniforms = useMemo(() => ({ uSeed: { value: index * 1.67 }, uTime: { value: 0 } }), [index]);

  useEffect(() => () => {
    surface.current?.dispose();
  }, []);

  useFrame((state, delta) => {
    if (body.current && !reduced) body.current.rotation.y += Math.min(delta, 0.05) * (active ? 0.18 : 0.06);
    if (surface.current) surface.current.uniforms.uTime.value = state.clock.elapsedTime;
    if (clouds.current && !reduced) clouds.current.rotation.y += Math.min(delta, 0.05) * 0.011;
    if (beacon.current && !reduced) {
      beacon.current.rotation.y -= Math.min(delta, 0.05) * (active ? 0.72 : 0.24);
      beacon.current.position.y = radius * 1.72 + Math.sin(state.clock.elapsedTime * 1.2 + index) * 0.08;
    }
  });

  return (
    <group position={position}>
      <group ref={body} rotation={[0.15 + index * 0.08, index * 0.7, 0.12]}>
        <mesh
          geometry={pool.esferaSuperficie}
          scale={radius}
          onClick={(event: ThreeEvent<MouseEvent>) => { event.stopPropagation(); onSelect(place.id); }}
          onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { document.body.style.cursor = ''; }}
        >
          <shaderMaterial ref={surface} uniforms={surfaceUniforms} vertexShader={celestialVertex} fragmentShader={planetFragment} />
        </mesh>
        <mesh geometry={pool.esferaAtmosfera} scale={radius * 1.105}>
          <shaderMaterial
            uniforms={airUniforms}
            vertexShader={celestialVertex}
            fragmentShader={atmosphereFragment}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.FrontSide}
          />
        </mesh>
        {index % 3 !== 1 && index !== 0 && (
          <mesh ref={clouds} geometry={pool.esferaNuvens} scale={radius * 1.018}>
            <shaderMaterial
              uniforms={cloudUniforms}
              vertexShader={celestialVertex}
              fragmentShader={cloudFragment}
              transparent
              depthWrite={false}
            />
          </mesh>
        )}
        {(index === 0 || index % 4 === 1) && (
          <group rotation={[0.28, 0, 0.38]} scale={radius}>
            {pool.aneisOrbitais.map((geoAnel, i) => (
              <mesh key={i} geometry={geoAnel} rotation={[-Math.PI / 2, 0, 0]}>
                <meshBasicMaterial
                  color={i === 1 ? '#d4af37' : place.accent}
                  side={THREE.DoubleSide}
                  transparent
                  opacity={i === 1 ? 0.48 : 0.24}
                  depthWrite={false}
                />
              </mesh>
            ))}
          </group>
        )}
        {index !== 0 && index % 3 === 0 && (
          <mesh
            geometry={pool.luaIcosaedro}
            scale={radius}
            position={[radius * 1.8, radius * 0.4, -radius * 0.5]}
          >
            <meshStandardMaterial color="#b6a4a4" roughness={0.86} map={pool.texturaGraoComprimida} />
          </mesh>
        )}
      </group>
      <mesh
        ref={beacon}
        geometry={pool.farolOctaedro}
        position={[0, radius * 1.72, 0]}
        scale={active ? 0.28 : 0.18}
      >
        {permitirTransmissaoFbo ? (
          <meshPhysicalMaterial
            color={place.accent}
            transmission={0.72}
            thickness={1.2}
            ior={2.1}
            roughness={0.04}
            metalness={0.02}
            transparent
            opacity={active ? 0.88 : 0.58}
          />
        ) : (
          <meshStandardMaterial
            color={place.accent}
            emissive={place.accent}
            emissiveIntensity={active ? 0.72 : 0.34}
            metalness={0.75}
            roughness={0.14}
            transparent
            opacity={active ? 0.9 : 0.65}
          />
        )}
      </mesh>
      {(active || index === 0) && (
        <pointLight position={[0, radius * 1.7, 0.8]} color={place.accent} intensity={active ? 3.4 : 1.4} distance={5} />
      )}
      {active && (
        <mesh
          geometry={pool.anelSelecao}
          scale={radius}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -radius * 1.55, 0]}
        >
          <meshBasicMaterial color={place.accent} side={THREE.DoubleSide} transparent opacity={0.6} depthWrite={false} />
        </mesh>
      )}
      {showLabel && (
        <Html portal={labelPortal} position={[0, radius * 2.25, 0]} center style={{ pointerEvents: 'none', whiteSpace: 'nowrap' }}>
          <span style={{
            font: '700 10px/1.2 system-ui',
            letterSpacing: '.18em',
            color: '#fff4ee',
            textShadow: '0 2px 10px #000, 0 0 12px #000',
            opacity: active ? 1 : 0.78,
          }}>
            {place.title}
          </span>
        </Html>
      )}
    </group>
  );
}

function GalaxyRoutes({ places, currentId }: { places: VoyagePlace[]; currentId: string }) {
  const positions = useMemo(() => places.map((_, i) => placePosition(i, places.length)), [places]);
  return (
    <group>
      {places.slice(1).map((place, i) => (
        <Line key={place.id} points={[positions[0], positions[i + 1]]}
          color={currentId === place.id ? '#d4af37' : '#74263c'}
          lineWidth={currentId === place.id ? 1.7 : 0.64}
          transparent opacity={currentId === place.id ? 0.58 : 0.22} depthWrite={false} />
      ))}
      {places.slice(3).filter((_, i) => i % 3 === 0).map((place) => {
        const index = places.findIndex((item) => item.id === place.id);
        const previous = Math.max(1, index - 2);
        return (
          <Line key={`cross-${place.id}`} points={[positions[previous], positions[index]]}
            color={currentId === place.id ? '#4de8e0' : '#3a263d'} lineWidth={0.52}
            transparent opacity={currentId === place.id ? 0.45 : 0.14} depthWrite={false} />
        );
      })}
    </group>
  );
}

function VoyageShip({
  places, currentId, reduced, permitirTransmissaoFbo, cinematicProgress,
}: {
  places: VoyagePlace[];
  currentId: string;
  reduced: boolean;
  permitirTransmissaoFbo: boolean;
  cinematicProgress?: { current: number };
}) {
  const group = useRef<THREE.Group>(null);
  const engine = useRef<THREE.Mesh>(null);
  const index = Math.max(0, places.findIndex((place) => place.id === currentId));
  const destination = useMemo(() => placePosition(index, places.length).add(new THREE.Vector3(1.3, 0.65, 1.9)),
    [index, places.length]);
  const alvoOlhar = useMemo(() => destination.clone().add(new THREE.Vector3(0.3, 0.1, -2)), [destination]);

  const chaseOffset = useMemo(() => new THREE.Vector3(), []);
  const chaseRotation = useMemo(() => new THREE.Quaternion(), []);
  const forwardRotation = useMemo(() => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), []);
  useFrame((state, delta) => {
    if (!group.current) return;
    if (cinematicProgress) {
      const p = cinematicProgress.current;
      const env = entryEnvelope(p);
      const reveal = THREE.MathUtils.smoothstep(p, 0.16, 0.27);
      group.current.visible = p >= 0.16;
      chaseOffset.set(Math.sin(p * 18) * 0.22 * env.warp, -1.05 - env.warp * 0.3, -6.5 + env.warp * 1.25);
      chaseOffset.applyQuaternion(state.camera.quaternion).add(state.camera.position);
      group.current.position.copy(chaseOffset).lerp(destination, env.settle);
      group.current.lookAt(alvoOlhar);
      chaseRotation.copy(state.camera.quaternion).multiply(forwardRotation);
      group.current.quaternion.slerp(chaseRotation, 1 - env.settle);
      group.current.scale.setScalar(0.62 * Math.max(0.01, reveal));
    } else {
      group.current.visible = true;
      group.current.scale.setScalar(0.62);
      if (reduced) group.current.position.copy(destination);
      else group.current.position.lerp(destination, 1 - Math.exp(-Math.min(delta, 0.05) * 1.6));
      group.current.lookAt(alvoOlhar);
    }
    if (engine.current && !reduced) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 11) * 0.18;
      engine.current.scale.setScalar(pulse);
    }
  });
  return (
    <group ref={group} position={[2, 1, 6]} scale={0.62}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.37, 2.7, 5]} />
        <meshStandardMaterial color="#b6a19f" metalness={0.83} roughness={0.23} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.8, -0.06, -0.22]} rotation={[0, side * -0.13, side * 0.12]}>
            <boxGeometry args={[1.45, 0.065, 0.7]} />
            <meshStandardMaterial color="#361923" metalness={0.78} roughness={0.29} />
          </mesh>
          <mesh position={[side * 1.48, 0.02, -0.15]}>
            <boxGeometry args={[0.08, 0.16, 0.62]} />
            <meshBasicMaterial color="#ff335a" />
          </mesh>
          <mesh position={[side * 0.35, -0.02, -0.85]}>
            <cylinderGeometry args={[0.12, 0.16, 0.44, 12]} />
            <meshStandardMaterial color="#a18d91" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.23, 0.22]} scale={[0.29, 0.18, 0.65]}>
        <sphereGeometry args={[1, 20, 14]} />
        {permitirTransmissaoFbo ? (
          <meshPhysicalMaterial color="#e8a5a2" transmission={0.4} metalness={0.36} roughness={0.11} />
        ) : (
          <meshStandardMaterial color="#e8a5a2" metalness={0.68} roughness={0.16} />
        )}
      </mesh>
      <mesh ref={engine} position={[0, 0, -1.12]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.18, 0.9, 14]} />
        <meshBasicMaterial color="#ff174d" transparent opacity={0.62} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <pointLight position={[0, 0, -0.9]} color="#ff174d" intensity={3.6} distance={3.4} />
    </group>
  );
}

/** Start only after the renderer has completed a real frame, then fly through the atlas. */
function EntryFlight({ reduced, onReady, onComplete, progressRef }: {
  reduced: boolean; onReady?: () => void; onComplete?: () => void;
  progressRef: { current: number };
}) {
  const frames = useRef(0);
  const elapsed = useRef(0);
  const finished = useRef(false);
  const compiled = useRef(false);
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let cancelled = false;
    compiled.current = false;
    void gl.compileAsync(scene, camera).then(() => { if (!cancelled) compiled.current = true; }).catch(() => {
      // The regular rendering loop provides the fallback shader compilation path.
      if (!cancelled) compiled.current = true;
    });
    return () => { cancelled = true; };
  }, [gl, scene, camera]);
  const path = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 8, 148),
    new THREE.Vector3(0, 7, 105),
    new THREE.Vector3(-9, 5, 43),
    new THREE.Vector3(-18, 3.4, 10),
    new THREE.Vector3(-4, 4.2, -8),
    new THREE.Vector3(19, 5.5, -24),
    new THREE.Vector3(38, 15, 7),
    new THREE.Vector3(0, 31, 48),
  ], false, 'centripetal'), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const ahead = useMemo(() => new THREE.Vector3(), []);
  const origin = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }, delta) => {
    if (finished.current || !compiled.current) return;
    if (++frames.current < 3) {
      camera.position.copy(path.getPoint(0));
      camera.lookAt(0,0,0);
      return;
    }
    if (frames.current === 3) onReady?.();
    elapsed.current = reduced ? ENTRY_SECONDS : Math.min(ENTRY_SECONDS, elapsed.current + Math.min(delta, 0.12));
    const progress = elapsed.current / ENTRY_SECONDS;
    progressRef.current = progress;
    const env = entryEnvelope(progress);
    // Hold on the singularity, then accelerate into the galaxy and brake into the atlas.
    const ease = 0.07 * THREE.MathUtils.smoothstep(progress, 0.035, 0.23)
      + 0.77 * THREE.MathUtils.smoothstep(progress, 0.16, 0.78)
      + 0.16 * THREE.MathUtils.smoothstep(progress, 0.71, 1);
    path.getPointAt(Math.min(1, ease), camera.position);
    path.getPointAt(Math.min(1, ease + 0.045 + env.warp * 0.06), ahead);
    target.copy(ahead).lerp(origin, 0.23 + 0.77 * Math.max(env.settle, 1 - THREE.MathUtils.smoothstep(progress, 0.12, 0.29)));
    camera.lookAt(target);
    camera.rotateZ(Math.sin(progress * Math.PI * 3) * 0.085 * env.warp);
    if (camera instanceof THREE.PerspectiveCamera) {
      // Optical zoom into ignition, wide-angle acceleration and a smooth 48° landing.
      const opticalZoom = THREE.MathUtils.smoothstep(progress, 0.025, 0.15)
        * (1 - THREE.MathUtils.smoothstep(progress, 0.15, 0.32));
      camera.fov = 48 - 24 * opticalZoom + env.warp * 33;
      camera.updateProjectionMatrix();
    }
    if (progress === 1) {
      finished.current = true;
      onComplete?.();
    }
  }, -1);
  return null;
}

function CameraFlight({
  places, focusId, resetToken, reduced,
}: {
  places: VoyagePlace[]; focusId: string | null; resetToken: number; reduced: boolean;
}) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, invalidate } = useThree();
  const flight = useRef<{
    from: THREE.Vector3; to: THREE.Vector3; lookFrom: THREE.Vector3; lookTo: THREE.Vector3; elapsed: number;
  } | null>(null);
  useEffect(() => {
    const index = places.findIndex((place) => place.id === focusId);
    const target = index < 0 ? new THREE.Vector3() : placePosition(index, places.length);
    const offset = index < 0 ? new THREE.Vector3(0, 31, 48)
      : new THREE.Vector3(2.3, 2.5, 5.6).normalize().multiplyScalar(index === 0 ? 9.2 : 6.3);
    if (!controls.current) return;
    if (reduced) {
      camera.position.copy(target.clone().add(offset));
      controls.current.target.copy(target);
      controls.current.update();
      invalidate();
      return;
    }
    flight.current = {
      from: camera.position.clone(), to: target.clone().add(offset),
      lookFrom: controls.current.target.clone(), lookTo: target, elapsed: 0,
    };
  }, [focusId, resetToken, places, camera, reduced, invalidate]);
  useFrame((_, delta) => {
    const state = flight.current;
    if (!state || !controls.current) return;
    state.elapsed = Math.min(1.4, state.elapsed + Math.min(delta, 0.05));
    const t = THREE.MathUtils.smoothstep(state.elapsed / 1.4, 0, 1);
    camera.position.lerpVectors(state.from, state.to, t);
    controls.current.target.lerpVectors(state.lookFrom, state.lookTo, t);
    controls.current.update();
    if (state.elapsed >= 1.4) flight.current = null;
  });
  return (
    <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.08}
      enablePan enableZoom enableRotate minDistance={2.7} maxDistance={128}
      minPolarAngle={0.08} maxPolarAngle={Math.PI - 0.08}
      onChange={() => invalidate()} />
  );
}
