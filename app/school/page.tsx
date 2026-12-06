import type { Metadata } from 'next';
import Link from 'next/link';
import SchoolPortal from '@/components/portals/school/SchoolPortal';

export const metadata: Metadata = {
  title: 'Open School | Educación abierta',
  description: 'Explora Open School, LinguaForge y Manos Abiertas desde el universo Belentani.',
  alternates: { canonical: '/school' },
};

export const dynamic = 'force-dynamic';

export default function SchoolPage() {
  return (
    <main className="min-h-screen bg-[#080b0a] text-[#f1eee6]">
      <nav aria-label="Volver al universo Belentani" className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 px-6 py-4 sm:px-10">
        <Link href="/" className="font-serif text-lg tracking-tight text-[#f1eee6] hover:text-[#d7f3b7]">BELENTANI<span className="text-[#b7d1ae]">.</span></Link>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs uppercase tracking-widest">
          <Link href="/artista" className="text-[#c4cbc1] hover:text-white">Artista</Link>
          <Link href="/musica" className="text-[#c4cbc1] hover:text-white">Música</Link>
          <Link href="/galaxia" className="text-[#d7f3b7] hover:text-white">← Galaxia</Link>
        </div>
      </nav>
      <SchoolPortal />
    </main>
  );
}
