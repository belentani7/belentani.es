import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import EducationModuleDock from '@/components/education/EducationModuleDock';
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

test('la portada artística no mezcla cursos con las eras', () => {
  render(<HomeClient />);
  expect(screen.queryByRole('searchbox')).toBeNull();
  expect(screen.queryByText(/buscar cursos|lingua aberta|open school/i)).toBeNull();
  expect(screen.getByRole('link', {name: /the judas experience/i}).getAttribute('href')).toBe('/judas');
});

test('el catálogo filtra por varias palabras sin tildes y recupera el foco', () => {
  render(<EducationModuleDock />);
  const input = screen.getByRole('searchbox');
  fireEvent.change(input, { target: { value: 'lingua idiomas' } });
  expect(screen.getByRole('link', { name: /abrir língua aberta/i }).getAttribute('href')).toBe('https://www.belentani.es/lingua-aberta/lectura/');
  expect(screen.getAllByRole('article')).toHaveLength(1);
  fireEvent.change(input, { target: { value: 'xyzxyz' } });
  expect(screen.getByText(/sin resultados/i)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Limpiar' }));
  expect(document.activeElement).toBe(input);
  expect(screen.getAllByRole('article')).toHaveLength(8);
});

test('los filtros de tema se pueden activar y desactivar', () => {
  render(<EducationModuleDock />);
  for (const name of ['Idiomas', 'IA', 'UX', 'Python', 'CV']) {
    const topic = screen.getByRole('button', { name });
    fireEvent.click(topic);
    expect(topic.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getAllByRole('article').length).toBeLessThan(8);
    fireEvent.click(topic);
    expect(screen.getAllByRole('article')).toHaveLength(8);
  }
});

test('la trilogía se puede recorrer desde el menú artístico', () => {
  render(<HomeClient />);
  expect(screen.getByRole('link', { name: /recorrer las tres eras/i }).getAttribute('href')).toBe('/eras.html');
});
