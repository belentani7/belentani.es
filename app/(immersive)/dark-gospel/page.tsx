import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'BELENTANI — Archivo artístico',
  robots: { index: false, follow: true },
};

export default function ArchivePage() {
  return <main className="min-h-screen flex flex-col items-center justify-center gap-6 p-8 text-center"><h1>BELENTANI</h1><p>Esta experiencia ya no forma parte del catálogo público.</p><Link href="/judas-era">Explorar JUDAS</Link><Link href="/">Inicio</Link></main>;
}
