/** Duração (em segundos) liberada em cada etapa; 30s = o preview inteiro. */
export const STAGE_SECONDS = [0.1, 0.5, 1, 3, 7, 15, 30];

/** Pontos ganhos ao acertar na etapa correspondente. */
export const STAGE_POINTS = [1000, 800, 600, 400, 250, 150, 100];

export type Rank = 'S' | 'A' | 'B' | 'C' | 'D';

export function rankFor(points: number, maxPoints: number): Rank {
  const pct = maxPoints > 0 ? points / maxPoints : 0;
  if (pct >= 0.9) return 'S';
  if (pct >= 0.75) return 'A';
  if (pct >= 0.6) return 'B';
  if (pct >= 0.4) return 'C';
  return 'D';
}
