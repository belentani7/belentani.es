import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'GALÁCTICA | Universo WebGL de Belentani',
  description:
    'Una galaxia que se recorre: once sectores narrativos no bíblicos —el mediodía del desierto, la economía de la inocencia, la estrella sin remordimiento— y un estudio musical alienígena 100% local, sin clave API.',
  alternates: { canonical: '/galactica' },
  openGraph: {
    title: 'GALÁCTICA | Universo WebGL de Belentani',
    description:
      'Once sectores narrativos no bíblicos y un estudio musical alienígena 100% local, sin clave API.',
    type: 'website',
    locale: 'es_ES',
    siteName: 'Belentani: The Experience',
    url: '/galactica',
  },
};

export default function GalacticaPage() {
  return <GalacticaClient />;
}

import GalacticaClient from './GalacticaClient';
