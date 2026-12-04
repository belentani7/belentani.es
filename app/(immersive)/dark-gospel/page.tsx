import type { Metadata } from 'next';
import DarkGospelUniverse from '@/components/dark-gospel/DarkGospelUniverse';

export const metadata: Metadata = {
  title: 'THE DARK GOSPEL — Galáxia Interativa & Áudio Binaural 432 Hz | BELENTANI',
  description:
    'Experiência interativa de 14 mundos, linha temporal de 7 atos (4:20), teatro espacial binaural HRTF (O Perdido Que Trouxe A Palavra) e reatividade vocal em tempo real.',
  alternates: { canonical: '/dark-gospel' },
};

export default function DarkGospelPage() {
  return <DarkGospelUniverse />;
}
