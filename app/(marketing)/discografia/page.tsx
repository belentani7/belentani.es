import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Discografía de Belentani | Canciones y Judas Era',
  description:
    'Catálogo de grabaciones de Belentani: Mon Amour, Apaga a Luz y Heart Breaking, y el universo narrativo Judas Era. Escucha en los perfiles oficiales.',
  alternates: { canonical: '/discografia' },
  openGraph: {
    title: 'Discografía de Belentani',
    description: 'Canciones y Judas Era. Escucha en Spotify y YouTube.',
    type: 'website',
    locale: 'es_ES',
    siteName: 'BELENTANI — Artist Universe',
    url: '/discografia',
    images: [{ url: '/media/artist/pedro-2024-portrait.jpg', alt: 'Retrato artístico de BELENTANI' }],
  },
};

export const dynamic = 'force-dynamic';

import Link from 'next/link';

const SPOTIFY_ARTIST_ID = '2bU5Ir70YHHuUnq2f3WCYl';

const LANZAMIENTOS = [
  { titulo: 'Mon Amour', tipo: 'Single', nota: 'Pop oscuro, R&B alternativo.' },
  { titulo: 'Apaga a Luz', tipo: 'Single', nota: 'Electrónica experimental, voz íntima.' },
  { titulo: 'Heart Breaking', tipo: 'Single', nota: 'Close-mic, aire y quiebre delicado.' },
] as const;

const PLATAFORMAS = [
  { nombre: 'Spotify', url: `https://open.spotify.com/artist/${SPOTIFY_ARTIST_ID}` },
  { nombre: 'YouTube', url: 'https://www.youtube.com/@belentani' },
] as const;

export default function DiscografiaPage() {
  return (
    <main className="relative mx-auto min-h-screen max-w-7xl overflow-hidden bg-[#0a0709] px-6 pb-24 pt-16 text-[#f4eee9] sm:px-10 lg:px-14 lg:pt-24">
      <p className="font-mono text-xs uppercase tracking-[.32em] text-[#ff9aa8]">BELENTANI / DISCOGRAFÍA</p>
      <h1 className="mt-5 max-w-4xl font-serif text-[clamp(3.2rem,8vw,6.6rem)] font-normal leading-[.95] tracking-[-.065em]">
        Grabaciones, no <em className="font-normal text-[#ef7184]">promesas.</em>
      </h1>
      <p className="mt-8 max-w-2xl text-xl leading-9 text-[#d5c8cd]">
        Catálogo real de Belentani. Aquí no se anuncian canciones inexistentes: cada título se escucha en los
        perfiles oficiales.
      </p>

      <div className="mt-10 flex flex-wrap gap-4 font-mono text-xs tracking-[.18em]">
        {PLATAFORMAS.map((p) => (
          <a
            key={p.nombre}
            href={p.url}
            target="_blank"
            rel="noopener noreferrer"
            className="border border-red bg-red px-5 py-3 text-void transition hover:border-gold hover:bg-gold"
          >
            {p.nombre.toUpperCase()} ↗
          </a>
        ))}
      </div>

      <section aria-labelledby="lanzamientos" className="mt-16">
        <h2 id="lanzamientos" className="sr-only">
          Lanzamientos
        </h2>
        <ol className="relative border-t border-white/20">
          {LANZAMIENTOS.map((l, index) => (
            <li
              key={l.titulo}
              className="group flex min-h-24 flex-col gap-2 border-b border-white/15 py-6 sm:flex-row sm:items-center sm:gap-8"
            >
              <span className="w-8 shrink-0 font-mono text-xs tabular-nums tracking-widest text-[#ff9aa8]">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="flex-1">
                <h3 className="font-serif text-2xl leading-tight tracking-[-.02em] text-[#fff5f0] transition-colors group-hover:text-[#ffacb8] sm:text-4xl">
                  {l.titulo}
                </h3>
                <p className="mt-1 text-base leading-7 text-[#cdbfc2]">{l.nota}</p>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[.26em] text-[#cd9fa4]">{l.tipo}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="escuchar-oficial" className="mt-20 border-t border-[#76333c]/50 pt-12">
        <h2 id="escuchar-oficial" className="font-serif text-4xl font-normal tracking-[-.04em] text-[#fff5f0] sm:text-5xl">
          Escuchar ahora
        </h2>
        <p className="mt-3 max-w-2xl text-lg leading-7 text-mute">
          Reproductor oficial de Spotify. Si no carga, usa los enlaces de arriba.
        </p>
        <div className="mt-8 overflow-hidden rounded-2xl border border-red/20 bg-white/[.025]">
          <iframe
            title="Belentani en Spotify"
            src={`https://open.spotify.com/embed/artist/${SPOTIFY_ARTIST_ID}?utm_source=generator&theme=0`}
            width="100%"
            height="352"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="block w-full border-0"
          />
        </div>
      </section>

      <section aria-labelledby="judas-era-disc" className="mt-20 border-t border-[#76333c]/50 pt-12">
        <h2 id="judas-era-disc" className="font-serif text-4xl font-normal tracking-[-.04em] text-[#fff5f0] sm:text-5xl">
          Judas Era
        </h2>
        <p className="mt-3 max-w-2xl text-lg leading-7 text-mute">
          Seis estaciones de una misma voz. El universo narrativo que sostiene la obra.
        </p>
        <Link
          href="/judas-era"
          className="mt-8 inline-block border border-border px-5 py-3 font-mono text-xs tracking-[.18em] text-red transition hover:border-gold hover:text-gold"
        >
          ENTRAR EN LA ERA ↗
        </Link>
      </section>
    </main>
  );
}