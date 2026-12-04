'use client';
import { Component, Suspense, useCallback, useEffect, type ErrorInfo, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { judasChapters } from '@/lib/judas-data';
import { ScrollSection, Button } from '@/design-system';

/**
 * Mapa completo e lazy-loaded dos 6 capítulos e 2 anexos de JUDAS.
 * Garante integridade artística e carregamento sem erros em Génesis, La Invitación,
 * El Exceso, Traición, Deuda, Redención, Biblia Música e Cognición.
 */
export const sceneMap = {
  genesis: dynamic(() => import('./components/GenesisScene').then(m => m.GenesisScene), { ssr: false }),
  invitacion: dynamic(() => import('./components/GenesisScene').then(m => m.GenesisScene), { ssr: false }),
  exceso: dynamic(() => import('./components/DiamondScene').then(m => m.DiamondScene), { ssr: false }),
  traicion: dynamic(() => import('./components/DiamondScene').then(m => m.DiamondScene), { ssr: false }),
  deuda: dynamic(() => import('./components/KeyScene').then(m => m.KeyScene), { ssr: false }),
  redencion: dynamic(() => import('./components/MachineScene').then(m => m.MachineScene), { ssr: false }),
  'biblia-musica': dynamic(() => import('./components/BibliaScene').then(m => m.BibliaScene), { ssr: false }),
  cognicion: dynamic(() => import('./components/CognitionScene').then(m => m.CognitionScene), { ssr: false }),
} as const;

const CrystalSky = () => (
  <div
    aria-hidden
    data-testid="capitulo-fallback-estatico"
    style={{
      position: 'absolute',
      inset: 0,
      background: 'radial-gradient(ellipse at 55% 40%, #4a0818 0%, #120008 40%, #020006 75%)',
      zIndex: 0,
    }}
  />
);

interface EstadoFronteiraErro {
  falhouWebGl: boolean;
}

class FronteiraCenaCapitulo extends Component<{ children: ReactNode; chaveCapitulo: string }, EstadoFronteiraErro> {
  state: EstadoFronteiraErro = { falhouWebGl: false };

  static getDerivedStateFromError(): EstadoFronteiraErro {
    return { falhouWebGl: true };
  }

  componentDidUpdate(prevProps: { chaveCapitulo: string }) {
    if (prevProps.chaveCapitulo !== this.props.chaveCapitulo && this.state.falhouWebGl) {
      this.setState({ falhouWebGl: false });
    }
  }

  componentDidCatch(_erro: Error, _info: ErrorInfo) {
    // Degradação artística controlada para CrystalSky em GPUs integradas sem suporte WebGL.
  }

  render() {
    if (this.state.falhouWebGl) {
      return <CrystalSky />;
    }
    return this.props.children;
  }
}

interface ChapterContentProps {
  chapterId: string;
}

export default function ChapterContent({ chapterId }: ChapterContentProps) {
  const chapter = judasChapters.find(c => c.id === chapterId);
  const router = useRouter();
  const goToChapter = useCallback((id: string) => router.push(`/judas/${id}`), [router]);
  const goToEra = useCallback(() => router.push('/judas'), [router]);

  useEffect(() => {
    if (!chapter) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') goToEra();
      const idx = judasChapters.findIndex(c => c.id === chapter.id);
      if (e.key === 'ArrowRight' && idx < judasChapters.length - 1) goToChapter(judasChapters[idx + 1].id);
      if (e.key === 'ArrowLeft' && idx > 0) goToChapter(judasChapters[idx - 1].id);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [chapter, goToChapter, goToEra]);

  if (!chapter) return <div className="h-screen flex items-center justify-center text-mute">Capítulo no encontrado</div>;
  const Scene = sceneMap[chapter.id as keyof typeof sceneMap];

  return (
    <div className="h-screen w-full relative bg-void">
      <FronteiraCenaCapitulo chaveCapitulo={chapter.id}>
        <Suspense fallback={<div className="absolute inset-0 flex items-center justify-center text-mute font-mono">Cargando capítulo…</div>}>
          {Scene ? <Scene /> : <CrystalSky />}
        </Suspense>
      </FronteiraCenaCapitulo>

      {/* Narrative Overlay */}
      <ScrollSection chapter={chapter} variant="journey" className="absolute inset-0 pointer-events-none z-[10]">
        <div className="h-full w-full flex flex-col justify-between p-6 lg:p-10 pointer-events-auto">
          <div className="max-w-2xl">
            <p className="font-mono text-xs tracking-widest uppercase text-gold mb-2">{chapter.symbol} {chapter.id.toUpperCase()}</p>
            <h1 className="font-display text-3xl lg:text-4xl tracking-tight text-white mb-4">{chapter.name}</h1>
            <p className="text-mute leading-relaxed text-base lg:text-lg">{chapter.lore}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="ghost" onClick={goToEra}>← Volver a JUDAS</Button>
          </div>
        </div>
      </ScrollSection>

      {/* Chapter Navigation */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-[15] pointer-events-auto">
        <Button variant="ghost" onClick={() => {
          const idx = judasChapters.findIndex(c => c.id === chapter.id);
          if (idx > 0) goToChapter(judasChapters[idx - 1].id);
        }} disabled={chapter.order === 1}>
          ← Anterior
        </Button>
        <span className="font-mono text-xs tracking-widest uppercase text-gold px-4">
          {chapter.order} / {judasChapters.length}
        </span>
        <Button variant="ghost" onClick={() => {
          const idx = judasChapters.findIndex(c => c.id === chapter.id);
          if (idx < judasChapters.length - 1) goToChapter(judasChapters[idx + 1].id);
        }} disabled={chapter.order === judasChapters.length}>
          Siguiente →
        </Button>
      </div>
    </div>
  );
}
