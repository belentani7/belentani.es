import { render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import HomeClient from './home-client';

vi.mock('@/components/voyage/GalaxyVoyage', () => ({
  default: () => <div>Galaxia</div>,
}));
vi.mock('@/lib/i18n', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

afterEach(cleanup);

test('el manifiesto lleva de la galaxia al lore, la música y el artista', () => {
  render(<HomeClient />);
  expect(screen.getByRole('main').contains(screen.getByRole('heading', { name: /human becoming/i }))).toBe(true);
  expect(screen.getByRole('heading', { name: /human becoming/i })).toBeTruthy();
  expect(screen.getByRole('link', { name: /entrar en el lore/i }).getAttribute('href')).toBe('/lore');
  expect(screen.getByRole('link', { name: /escuchar la obra/i }).getAttribute('href')).toBe('/musica');
  expect(screen.getByRole('link', { name: /conocer al artista/i }).getAttribute('href')).toBe('/artista');
  expect(screen.getByRole('link', { name: /entrar en omega living/i }).getAttribute('href')).toBe('/omega-living.html');
  expect(screen.getByText('Espejo')).toBeTruthy();
  expect(screen.getByText('Llave')).toBeTruthy();
  expect(screen.getByText('Diamante')).toBeTruthy();
});

test('la tercera era se puede abrir desde la portada', () => {
  render(<HomeClient />);
  expect(screen.getByRole('link', { name: /entrar en zion/i }).getAttribute('href')).toBe('/zion/index.html');
});

test('el menú distribuye las experiencias Judas dentro de la web', () => {
  render(<HomeClient />);
  expect(screen.getByRole('link', { name: /judas era — canon/i }).getAttribute('href')).toBe('/judas');
  expect(screen.getByRole('link', { name: /judas era — experience/i }).getAttribute('href')).toBe('/judas-era');
  expect(screen.getByRole('link', { name: /judas omega reborn v4/i }).getAttribute('href')).toBe('/judas/era-omega/index.html');
  expect(screen.getByRole('link', { name: /judas experience · archivo original/i }).getAttribute('href')).toBe('https://judas-experience.vercel.app/');
});
