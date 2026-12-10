import { describe, expect, it } from 'vitest';
import { rankFor, STAGE_POINTS, STAGE_SECONDS } from './scoring';

describe('etapas e pontuação', () => {
  it('tem uma pontuação para cada etapa de áudio', () => {
    expect(STAGE_POINTS).toHaveLength(STAGE_SECONDS.length);
  });

  it('libera trechos cada vez maiores, terminando no preview de 30s', () => {
    for (let i = 1; i < STAGE_SECONDS.length; i++) {
      expect(STAGE_SECONDS[i]).toBeGreaterThan(STAGE_SECONDS[i - 1]);
    }
    expect(STAGE_SECONDS.at(-1)).toBe(30);
  });

  it('dá mais pontos para quem acerta mais cedo', () => {
    for (let i = 1; i < STAGE_POINTS.length; i++) {
      expect(STAGE_POINTS[i]).toBeLessThan(STAGE_POINTS[i - 1]);
    }
  });
});

describe('rankFor', () => {
  it.each([
    [1000, 1000, 'S'],
    [900, 1000, 'S'],
    [899, 1000, 'A'],
    [750, 1000, 'A'],
    [600, 1000, 'B'],
    [400, 1000, 'C'],
    [399, 1000, 'D'],
    [0, 1000, 'D'],
  ])('%i de %i pontos => rank %s', (points, max, rank) => {
    expect(rankFor(points, max)).toBe(rank);
  });

  it('retorna D quando não há pontuação máxima (mix vazio)', () => {
    expect(rankFor(0, 0)).toBe('D');
  });
});
