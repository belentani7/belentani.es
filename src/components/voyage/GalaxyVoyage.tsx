'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useSpatialEntryAudio } from './useSpatialEntryAudio';
import { VOYAGE_PLACES } from '@/lib/voyage-places';
import { PLATFORM_NAVIGATION, PLATFORM_NAV_UTILITY } from '@/lib/platform-navigation';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { detectarPerfilGpuIntegrada } from '@/lib/webgl-uhd620-governor';
import WebGLMenuField from '@/components/canvas/WebGLMenuField';
import styles from './GalaxyVoyage.module.css';

const VoyageMap = dynamic(() => import('./VoyageMap').then((module) => module.VoyageMap), { ssr: false });
const FEATURED_IDS = ['origen', 'sonic-archive', 'judas-web', 'school'] as const;
const featuredPlaces = FEATURED_IDS.flatMap((id) => VOYAGE_PLACES.filter((place) => place.id === id));
const otherPlaces = VOYAGE_PLACES.filter((place) => !FEATURED_IDS.some((id) => id === place.id));
const HEADER_LINKS = PLATFORM_NAVIGATION.filter((item) => ['/artista', '/musica', '/judas'].includes(item.href));

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!context) return false;
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

type EntryPhase = 'loading' | 'flight' | 'done';

class AtlasBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Navegación libre y rutas publicables; cada planeta es un destino interno. */
export default function GalaxyVoyage({ embedded = false, cinematicEntry = false }: { embedded?: boolean; cinematicEntry?: boolean } = {}) {
  const Landmark = embedded ? 'section' : 'main';
  // The home entry waits for actual rendered frames; other atlases remain opt-in.
  const [webgl, setWebgl] = useState(false);
  const [entry, setEntry] = useState<EntryPhase>(cinematicEntry ? 'loading' : 'done');
  const entering = entry !== 'done';
  useSpatialEntryAudio(entry);
  const ready = useCallback(() => setEntry((phase) => phase === 'loading' ? 'flight' : phase), []);
  const finish = useCallback(() => setEntry('done'), []);
  const fail = useCallback(() => {
    setWebgl(false);
    setWebglError('El mapa 3D no está disponible. Puedes recorrer todos los destinos.');
    setEntry('done');
  }, []);
  useEffect(() => {
    if (!cinematicEntry) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    if (supportsWebGL()) setWebgl(true);
    else fail();
  }, [cinematicEntry, fail, finish]);
  useEffect(() => {
    if (entry === 'done') return;
    // Failure escape hatch, never a timer-based start.
    const timer = window.setTimeout(fail, entry === 'loading' ? 30000 : 45000);
    return () => window.clearTimeout(timer);
  }, [entry, fail]);
  useEffect(() => {
    if (!entering) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (entry === 'loading') setWebgl(false);
        finish();
      }
    };
    window.addEventListener('keydown', escape);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', escape);
    };
  }, [entering, entry, finish]);
  const [webglError, setWebglError] = useState('');
  const [selectedId, setSelectedId] = useState('origen');
  const [focusId, setFocusId] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState(0);
  const selected = VOYAGE_PLACES.find((place) => place.id === selectedId) ?? VOYAGE_PLACES[0];

  const toggleMap = () => {
    if (webgl) {
      setWebgl(false);
      setWebglError('');
    } else if (supportsWebGL()) {
      setWebglError('');
      setWebgl(true);
    } else {
      setWebglError('Este navegador no ofrece WebGL. Puedes recorrer todos los destinos usando la lista.');
    }
  };

  const select = useCallback((id: string) => {
    setSelectedId(id);
    setFocusId(id);
  }, []);
  const overview = () => {
    setFocusId(null);
    setResetToken((value) => value + 1);
  };

  return (
    <Landmark className={styles.voyage} data-entry={entering ? entry : undefined} aria-labelledby="voyage-title">
      <a className={styles.skip} href="#destinos">Saltar a la lista de destinos</a>
      <div id="galaxy-cosmos-map" data-testid="galaxy-3d-scene" className={styles.scene} aria-hidden="true">
        {webgl
          ? <AtlasBoundary onFailure={fail}><VoyageMap places={VOYAGE_PLACES} currentId={selectedId} onSelect={select}
              interactive={!entering} focusId={focusId} resetToken={resetToken}
              cinematicEntry={entering} onEntryReady={ready} onEntryComplete={finish} /></AtlasBoundary>
          : <div className={styles.fallback} />}
      </div>
      {entry === 'loading' && <div className={styles.entryVoid} role="status" aria-label="Preparando la galaxia">
        <button type="button" className={styles.entrySignal} aria-label="Activar sonido espacial" />
      </div>}
      {entering && <button className={styles.entrySkip} type="button" onClick={() => {
        if (entry === 'loading') setWebgl(false);
        finish();
      }}>Saltar introducción</button>}
      {entry === 'flight' && <div className={styles.cinematicVeil} aria-hidden="true" />}
      {!entering && <ShipTrailCanvas />}
      <div className={styles.vignette} aria-hidden="true" />
      <header className={styles.header}>
        <Link href="/artista" className={styles.brand} aria-label="B7 · Página del artista">B<span>7</span>.</Link>
        <span className={styles.headerName}>BELENTANI OS / WEBGL ATLAS</span>
        <nav className={styles.headerLinks} aria-label="Accesos principales">
          {HEADER_LINKS.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label.toUpperCase()}
            </Link>
          ))}
        </nav>
        <details className={styles.mobileMenu} onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.currentTarget.open = false;
            event.currentTarget.querySelector('summary')?.focus();
            event.preventDefault();
            event.stopPropagation();
          }
        }}>
          <summary aria-label="Abrir menú">MENÚ <span aria-hidden="true">＋</span></summary>
          <nav className="webgl-menu-surface webgl-menu-open webgl-menu-nodes" aria-label="Navegación móvil" onClick={(event) => {
            if (event.target instanceof Element && event.target.closest('a')) {
              const menu = event.currentTarget.closest('details');
              if (menu) menu.open = false;
            }
          }}>
            <WebGLMenuField tint="#ff315b" variant={1} /><Link className="webgl-menu-node" data-webgl-node href="#destinos">PLANETAS</Link>
            {PLATFORM_NAVIGATION.map((item) => (
              <Link key={item.href} className="webgl-menu-node" data-webgl-node href={item.href}>{item.label.toUpperCase()}</Link>
            ))}
            {PLATFORM_NAV_UTILITY.map((item) => (
              <Link key={item.href} className="webgl-menu-node" data-webgl-node href={item.href}>{item.label.toUpperCase()}</Link>
            ))}
          </nav>
        </details>
      </header>
      <div className={styles.intro}>
        <p className={styles.kicker}>BELENTANI OS / WEBGL · MÚSICA · EDUCACIÓN</p>
        <h1 id="voyage-title">UNA VOZ.<br /><em>MUCHOS MUNDOS.</em></h1>
        <p>De São Paulo a Barcelona. Entra por la música de Belentani y recorre los mundos que nacen de ella: JUDAS, la galaxia y sus proyectos creativos.</p>
        <div className={styles.actions}>
          <button type="button" onClick={toggleMap} aria-controls="galaxy-cosmos-map" aria-pressed={webgl}>
            {webgl ? 'VOLVER A MODO LIGERO' : 'EXPLORAR EN 3D'} <span aria-hidden="true">{webgl ? '◌' : '✦'}</span>
          </button>
          {webgl && <button type="button" onClick={overview}>VISTA GENERAL <span aria-hidden="true">◎</span></button>}
          <span>{webgl ? 'ARRASTRA · ACERCA · SELECCIONA · VIAJA' : 'ELIGE UN DESTINO O ACTIVA EL MAPA INMERSIVO'}</span>
        </div>
        {webglError && <p className={styles.mapStatus} role="status">{webglError}</p>}
        <div className={styles.portalActions}>
          <Link href="/musica">ESCUCHAR LA MÚSICA <span aria-hidden="true">↗</span></Link>
          <Link href="/artista">CONOCER AL ARTISTA <span aria-hidden="true">↗</span></Link>
          <Link href="/judas">EXPLORAR JUDAS <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
      <aside className={`${styles.active} webgl-menu-surface webgl-menu-open`} aria-live="polite" style={{ ['--system-color' as string]: selected.accent }}>
        <WebGLMenuField tint={selected.accent} variant={2} /><Image className={styles.artistPortrait} src="/media/artist/pedro-2024-portrait.jpg" alt="" width={64} height={64} sizes="64px" />
        <span className={styles.activeLabel}>TRANSMISIÓN / {String(VOYAGE_PLACES.indexOf(selected) + 1).padStart(2, '0')}</span>
        <strong>{selected.title}</strong>
        <p>{selected.tagline}</p>
        <Link href={selected.url ?? "/"} className="webgl-menu-node" data-webgl-node data-webgl-accent={selected.accent}>ENTRAR EN ESTE MUNDO <span aria-hidden="true">↗</span></Link>
      </aside>
      <nav id="destinos" tabIndex={-1} className={`${styles.destinations} webgl-menu-surface webgl-menu-open`} aria-label="Sistemas de la galaxia" onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key === 'Escape' && webgl) { overview(); return; }
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        if (!(event.target instanceof HTMLButtonElement)) return;
        const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
          .filter((button) => !button.closest('details:not([open])'));
        const index = buttons.indexOf(event.target);
        if (index < 0 || buttons.length === 0) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
          : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
        buttons[next].focus();
        buttons[next].click();
      }}>
        <WebGLMenuField tint="#ff315b" variant={3} /><span className={styles.destinationsHeading}>EMPIEZA AQUÍ / SELECCIONA UN MUNDO</span>
        <div className={`${styles.destinationList} webgl-menu-nodes`}>
          {featuredPlaces.map((place) => (
            <button key={place.id} type="button" className="webgl-menu-node" data-webgl-node data-webgl-accent={place.accent} aria-pressed={selectedId === place.id}
              onClick={() => select(place.id)} style={{ ['--system-color' as string]: place.accent }}>
              <i aria-hidden="true" />{place.title}
            </button>
          ))}
        </div>
        <details className={styles.moreDestinations}>
          <summary>EXPLORAR LOS OTROS {otherPlaces.length} MUNDOS <span aria-hidden="true">＋</span></summary>
          <div className={`${styles.destinationList} webgl-menu-nodes`}>
            {otherPlaces.map((place) => (
              <button key={place.id} type="button" className="webgl-menu-node" data-webgl-node data-webgl-accent={place.accent} aria-pressed={selectedId === place.id}
                onClick={() => select(place.id)} style={{ ['--system-color' as string]: place.accent }}>
                <i aria-hidden="true" />{place.title}
              </button>
            ))}
          </div>
        </details>
      </nav>
      <div className={styles.coordinates} aria-hidden="true">B7 // SÃO PAULO ↔ BARCELONA <span>✦</span> LA VOZ ES EL ORIGEN</div>
      <div className={styles.reactiveStatus} role="status" aria-live="polite"><span aria-hidden="true">◉</span> {focusId ? "MUNDO SELECCIONADO" : "EXPLORA EL UNIVERSO"} · {selected.title}</div>
    </Landmark>
  );
}

interface Trail {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

const TRAIL_COLORS = ['#ff073a', '#d4af37', '#4de8e0', '#b9a4ff', '#f4f0f2'];

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function ShipTrailCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reduced) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const perfilGpu = detectarPerfilGpuIntegrada();
    const limiteTrilhas = perfilGpu.gpuIntegrada ? 16 : 28;
    const dprMaximoCanvas = perfilGpu.gpuIntegrada ? 1.15 : 1.5;

    let viewportWidth = 0;
    let viewportHeight = 0;
    let previousPixelRatio = 0;
    const resize = () => {
      viewportWidth = window.innerWidth;
      viewportHeight = window.innerHeight;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, dprMaximoCanvas);
      const width = Math.floor(viewportWidth * pixelRatio);
      const height = Math.floor(viewportHeight * pixelRatio);
      if (canvas.width === width && canvas.height === height && previousPixelRatio === pixelRatio) return;
      canvas.width = width;
      canvas.height = height;
      previousPixelRatio = pixelRatio;
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };
    resize();

    const trails: Trail[] = [];
    let seed = 24102026;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // 25 fps is sufficient for subtle light trails; avoid CPU shadowBlur on Intel UHD 620.
    let previousFrame = -Infinity;
    let inViewport = true;
    let disposed = false;
    const draw = (now: number) => {
      animationRef.current = null;
      if (disposed || document.hidden || !inViewport) return;
      if (now - previousFrame < 40) {
        animationRef.current = requestAnimationFrame(draw);
        return;
      }
      previousFrame = now;
      ctx.fillStyle = 'rgba(3, 2, 8, 0.035)';
      ctx.fillRect(0, 0, viewportWidth, viewportHeight);

      if (random() < 0.045 && trails.length < limiteTrilhas) {
        const angle = -0.35 + random() * 0.95;
        const speed = random() * 2.6 + 1.4;
        trails.push({
          x: -60 + random() * viewportWidth * 0.18,
          y: random() * viewportHeight,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: random() * 110 + 70,
          color: TRAIL_COLORS[Math.floor(random() * TRAIL_COLORS.length)],
        });
      }

      for (let i = trails.length - 1; i >= 0; i--) {
        const trail = trails[i];
        const alpha = 1 - trail.life / trail.maxLife;
        const gradient = ctx.createLinearGradient(
          trail.x,
          trail.y,
          trail.x - trail.vx * 38,
          trail.y - trail.vy * 38
        );
        gradient.addColorStop(0, hexToRgba(trail.color, alpha * 0.82));
        gradient.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.4 + alpha * 1.7;
        ctx.lineCap = 'round';
        if (perfilGpu.permitirSombraCanvas2d) {
          ctx.shadowBlur = 18;
          ctx.shadowColor = trail.color;
        }
        ctx.beginPath();
        ctx.moveTo(trail.x, trail.y);
        ctx.lineTo(trail.x - trail.vx * 42, trail.y - trail.vy * 42);
        ctx.stroke();
        if (perfilGpu.permitirSombraCanvas2d) {
          ctx.shadowBlur = 0;
        }

        trail.x += trail.vx;
        trail.y += trail.vy;
        trail.life += 1;

        if (trail.life >= trail.maxLife || trail.x > viewportWidth + 120 || trail.y < -120 || trail.y > viewportHeight + 120) {
          trails.splice(i, 1);
        }
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    const syncAnimation = () => {
      const shouldRun = !disposed && !document.hidden && inViewport;
      if (!shouldRun && animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      } else if (shouldRun && animationRef.current === null) {
        previousFrame = -Infinity;
        animationRef.current = requestAnimationFrame(draw);
      }
    };
    const observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => {
          inViewport = entry.isIntersecting;
          syncAnimation();
        })
      : null;
    observer?.observe(canvas);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', syncAnimation);
    syncAnimation();

    return () => {
      disposed = true;
      observer?.disconnect();
      if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', syncAnimation);
    };
  }, [reduced]);

  return <canvas ref={canvasRef} className={styles.trails} aria-hidden="true" />;
}
