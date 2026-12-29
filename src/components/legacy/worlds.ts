export interface World {
  readonly id: 'judas' | 'galeria' | 'musica';
  readonly title: string;
  readonly category: string;
  readonly subtitle: string;
  readonly href: `/${string}`;
  readonly accent: string;
  readonly coordinates: readonly [number, number, number];
}

/** Source projects keep their own identity; the hub is their common entrance. */
export const WORLDS: readonly World[] = [
  {
    id: 'judas', title: 'JUDAS ERA', category: 'MÚSICA / NARRATIVA',
    subtitle: 'Una voz. Un espejo. Una deuda.', href: '/judas-era',
    accent: '#ff174d', coordinates: [0, 1.15, 0],
  },
  {
    id: 'galeria', title: 'GALERÍA', category: 'IMAGEN',
    subtitle: 'El archivo visual de las eras.', href: '/galeria',
    accent: '#e3b96a', coordinates: [-3.8, -0.85, -0.5],
  },
  {
    id: 'musica', title: 'ARCHIVO SONORO', category: 'MÚSICA',
    subtitle: 'Canciones de Belentani.', href: '/musica',
    accent: '#77c9d0', coordinates: [0, -2.65, -1.1],
  },
] as const;

export function findWorld(id: string): World | undefined {
  return WORLDS.find((world) => world.id === id);
}
