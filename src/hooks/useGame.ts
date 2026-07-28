import { useState } from 'react';
import { normalize } from '../api/previews';
import type { Track } from '../api/spotify';
import type { MixTrack } from '../game/mix';
import { STAGE_POINTS, STAGE_SECONDS } from '../game/scoring';

export interface RoundResult {
  track: MixTrack;
  /** Etapa em que acertou; null = pulou ou esgotou as tentativas. */
  guessedStage: number | null;
  points: number;
}

export type GamePhase = 'guessing' | 'reveal' | 'finished';

export function useGame(mix: MixTrack[]) {
  const [roundIndex, setRoundIndex] = useState(0);
  const [stage, setStage] = useState(0);
  const [phase, setPhase] = useState<GamePhase>('guessing');
  const [results, setResults] = useState<RoundResult[]>([]);
  const [wrongGuesses, setWrongGuesses] = useState<string[]>([]);

  const current = mix[roundIndex];
  const isLastStage = stage >= STAGE_SECONDS.length - 1;
  const totalPoints = results.reduce((sum, r) => sum + r.points, 0);

  function finishRound(guessedStage: number | null) {
    setResults((r) => [
      ...r,
      { track: current, guessedStage, points: guessedStage === null ? 0 : STAGE_POINTS[guessedStage] },
    ]);
    setPhase('reveal');
  }

  function moreTime() {
    if (phase === 'guessing' && !isLastStage) setStage((s) => s + 1);
  }

  function skip() {
    if (phase === 'guessing') finishRound(null);
  }

  function guess(selected: Track | null, text: string) {
    if (phase !== 'guessing') return;
    const correct = selected
      ? selected.id === current.id || normalize(selected.title) === normalize(current.title)
      : normalize(text) !== '' && normalize(text) === normalize(current.title);
    if (correct) {
      finishRound(stage);
      return;
    }
    setWrongGuesses((w) => [...w, selected ? selected.title : text]);
    if (isLastStage) {
      finishRound(null); // errou na última etapa: acabou a música
    } else {
      setStage((s) => s + 1); // palpite errado custa uma etapa
    }
  }

  function nextRound() {
    if (roundIndex + 1 >= mix.length) {
      setPhase('finished');
      return;
    }
    setRoundIndex((i) => i + 1);
    setStage(0);
    setWrongGuesses([]);
    setPhase('guessing');
  }

  return {
    current,
    roundIndex,
    stage,
    isLastStage,
    phase,
    results,
    wrongGuesses,
    totalPoints,
    moreTime,
    skip,
    guess,
    nextRound,
  };
}
