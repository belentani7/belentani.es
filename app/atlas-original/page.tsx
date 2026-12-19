import type { Metadata } from 'next';
import HomeClient from '../home-client';

export const metadata: Metadata = { title: 'Archivo · Atlas original | BELENTANI', robots: { index: false, follow: true } };
export const dynamic = 'force-dynamic';

export default function AtlasOriginal() {
  return <HomeClient />;
}
