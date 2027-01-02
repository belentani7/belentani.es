import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Estudio Alien | Laboratorio musical de Belentani',
  description:
    'Laboratorio musical alienígena estilo Suno, 100% local: generador de arreglos en Fa# menor y escalas no humanas, mezclador de 8 pistas y exportación de mezcla. Sin API, sin registro, sin límites.',
  alternates: { canonical: '/estudio-alien' },
  openGraph: {
    title: 'Estudio Alien | Laboratorio musical de Belentani',
    description:
      'Generador musical alienígena 100% local en el navegador: sin API, sin registro, sin límites.',
    type: 'website',
    locale: 'es_ES',
    siteName: 'Belentani: The Experience',
    url: '/estudio-alien',
  },
};

export default function EstudioAlienPage() {
  return <EstudioAlienClient />;
}

import EstudioAlienClient from './EstudioAlienClient';
