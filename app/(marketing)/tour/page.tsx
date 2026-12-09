import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Gira de Belentani | Fechas y conciertos',
  description:
    'Fechas de gira y conciertos de Belentani. Cuando haya shows confirmados se anunciarán aquí y en los canales oficiales.',
  alternates: { canonical: '/tour' },
  openGraph: {
    title: 'Gira de Belentani',
    description: 'Fechas y conciertos. Sigue los canales oficiales para no perderte ningún show.',
    type: 'website',
    locale: 'es_ES',
    siteName: 'BELENTANI — Artist Universe',
    url: '/tour',
    images: [{ url: '/media/artist/pedro-2024-portrait.jpg', alt: 'Retrato artístico de BELENTANI' }],
  },
};

export const dynamic = 'force-dynamic';

const CANALES = [
  { nombre: 'Instagram', url: 'https://www.instagram.com/belentani_/', nota: 'Anuncios de fechas y backstage.' },
  { nombre: 'YouTube', url: 'https://www.youtube.com/@belentani', nota: 'Directos y sesiones.' },
  { nombre: 'Spotify', url: 'https://open.spotify.com/artist/2bU5Ir70YHHuUnq2f3WCYl', nota: 'Escucha mientras decides.' },
] as const;

export default function TourPage() {
  return (
    <main className="relative mx-auto min-h-screen max-w-7xl overflow-hidden bg-[#0a0709] px-6 pb-24 pt-16 text-[#f4eee9] sm:px-10 lg:px-14 lg:pt-24">
      <p className="font-mono text-xs uppercase tracking-[.32em] text-[#ff9aa8]">BELENTANI / GIRA</p>
      <h1 className="mt-5 max-w-4xl font-serif text-[clamp(3.2rem,8vw,6.6rem)] font-normal leading-[.95] tracking-[-.065em]">
        El directo, cuando <em className="font-normal text-[#ef7184]">existe.</em>
      </h1>
      <p className="mt-8 max-w-2xl text-xl leading-9 text-[#d5c8cd]">
        Esta es la lista oficial de conciertos. No se anuncian fechas ficticias: cuando haya shows confirmados,
        aparecerán aquí y en los canales oficiales.
      </p>

      <section aria-labelledby="fechas" className="mt-16">
        <h2 id="fechas" className="sr-only">
          Fechas confirmadas
        </h2>
        <div className="rounded-2xl border border-dashed border-[#9b3944]/50 bg-white/[.02] px-6 py-14 text-center">
          <p className="font-mono text-xs uppercase tracking-[.28em] text-[#ff9aa8]">Sin fechas anunciadas</p>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-8 text-[#cdbfc2]">
            Todavía no hay conciertos confirmados. En cuanto se cierren fechas, esta sección se actualizará con
            ciudad, sala y enlaces de entradas.
          </p>
        </div>
      </section>

      <section aria-labelledby="seguir-gira" className="mt-20 border-t border-[#76333c]/50 pt-12">
        <h2 id="seguir-gira" className="font-serif text-4xl font-normal tracking-[-.04em] text-[#fff5f0] sm:text-5xl">
          No te pierdas la próxima fecha
        </h2>
        <p className="mt-3 max-w-2xl text-lg leading-7 text-mute">
          Los anuncios de gira se publican primero en los canales oficiales.
        </p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {CANALES.map((c) => (
            <li key={c.nombre}>
              <a
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block h-full rounded-2xl border border-gold/25 bg-white/[.025] p-5 transition hover:border-gold"
              >
                <p className="font-mono text-[10px] uppercase tracking-[.26em] text-gold">{c.nombre} ↗</p>
                <p className="mt-2 leading-7 text-mute">{c.nota}</p>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}