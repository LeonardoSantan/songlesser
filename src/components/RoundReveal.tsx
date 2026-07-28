import { STAGE_SECONDS } from '../game/scoring';
import type { RoundResult } from '../hooks/useGame';

interface Props {
  result: RoundResult;
  isLast: boolean;
  onListen: () => void;
  onNext: () => void;
}

export function RoundReveal({ result, isLast, onListen, onNext }: Props) {
  const { track, guessedStage, points } = result;
  return (
    <div className="reveal">
      {track.albumImageUrl && <img src={track.albumImageUrl} alt="" />}
      <h2>{track.title}</h2>
      <p className="muted">{track.artist}</p>
      <p className={points > 0 ? 'points-win' : 'points-zero'}>
        {points > 0
          ? `✅ Acertou em ${STAGE_SECONDS[guessedStage!]}s — +${points} pts`
          : '❌ Não foi dessa vez — 0 pts'}
      </p>
      <div className="controls-row">
        <button onClick={onListen}>▶ Ouvir preview</button>
        <button className="primary" onClick={onNext}>
          {isLast ? 'Ver resultado 🏁' : 'Próxima →'}
        </button>
      </div>
    </div>
  );
}
