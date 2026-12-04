import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import DarkGospelUniverse, {
  DARK_GOSPEL_WORLDS,
  DURACAO_SETE_ATOS_SEG,
  PENTADA_SIGNATURES,
  TIMELINE_SETE_ATOS,
  obterAtoPorTempo,
} from '../components/dark-gospel/DarkGospelUniverse';

afterEach(cleanup);

test('THE DARK GOSPEL define 14 mundos, 5 assinaturas Pentada e 7 atos em 260s (4:20)', () => {
  expect(DARK_GOSPEL_WORLDS).toHaveLength(14);
  expect(PENTADA_SIGNATURES).toHaveLength(5);
  expect(TIMELINE_SETE_ATOS).toHaveLength(7);
  expect(DURACAO_SETE_ATOS_SEG).toBe(260);
  expect(obterAtoPorTempo(0).ato).toBe(1);
  expect(obterAtoPorTempo(120).ato).toBe(4);
  expect(obterAtoPorTempo(255).ato).toBe(7);
});

test('DarkGospelUniverse renderiza navegação acessível e permite trocar de mundo sem autoplay forçado', () => {
  render(<DarkGospelUniverse />);
  expect(screen.getByRole('heading', { level: 1 })).toBeTruthy();
  const botaoCapela = screen.getByRole('button', { name: /Peter's Chapel/i });
  fireEvent.click(botaoCapela);
  expect(botaoCapela.getAttribute('aria-current')).toBe('true');
});
