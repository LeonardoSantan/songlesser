import { useState } from 'react';
import { rankFor, STAGE_POINTS, STAGE_SECONDS } from '../game/scoring';
import type { RoundResult } from '../hooks/useGame';
import { AdSlot } from './AdSlot';

interface Props {
  results: RoundResult[];
  playlistName: string;
  onReplay: () => void;
  onExit: () => void;
}

export function ResultScreen({ results, playlistName, onReplay, onExit }: Props) {
  const total = results.reduce((sum, r) => sum + r.points, 0);
  const max = results.length * STAGE_POINTS[0];
  const rank = rankFor(total, max);
  const [copied, setCopied] = useState(false);

  function share() {
    const lines = results.map((r) =>
      r.guessedStage !== null
        ? `🟩 ${STAGE_SECONDS[r.guessedStage]}s — ${r.track.title}`
        : `🟥 — ${r.track.title}`,
    );
    const text = `🎧 Songlesser — ${playlistName}\n${total}/${max} pts — Rank ${rank}\n${lines.join('\n')}`;
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => setCopied(false)); // sem permissão de área de transferência: só não confirma
  }

  return (
    <div className="result">
      <div className={`rank rank-${rank}`}>{rank}</div>
      <h2>
        {total} / {max} pts
      </h2>
      <p className="muted">{playlistName}</p>

      <ul className="result-list">
        {results.map((r) => (
          <li key={r.track.id}>
            {r.track.albumImageUrl && <img src={r.track.albumImageUrl} alt="" />}
            <span className="result-title">
              {r.track.title} <span className="muted">— {r.track.artist}</span>
            </span>
            <span className={r.points > 0 ? 'points-win' : 'points-zero'}>
              {r.guessedStage !== null ? `${STAGE_SECONDS[r.guessedStage]}s · ${r.points}` : '✗ · 0'}
            </span>
          </li>
        ))}
      </ul>

      <div className="controls-row">
        <button onClick={share}>{copied ? '✅ Copiado!' : '📋 Compartilhar'}</button>
        <button className="primary" onClick={onReplay}>
          🔁 Jogar de novo
        </button>
        <button className="ghost" onClick={onExit}>
          Trocar playlist
        </button>
      </div>
      <AdSlot placement="result" />
    </div>
  );
}
