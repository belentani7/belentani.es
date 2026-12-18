import type { Metadata } from 'next';
import DuckPortal from '@/components/portals/duck/DuckPortal';

export const metadata: Metadata = {
  title: 'BELENTANI · Portfolio privado · Duck Studio',
  description: 'Archivo privado de producción musical de Belentani. No forma parte de la navegación pública.',
  robots: { index: false, follow: false, noarchive: true },
};

export const dynamic = 'force-dynamic';

export default function DuckPage() {
  return <DuckPortal />;
}
