interface Props {
  isPlaying: boolean;
  position: number;
  limitSeconds: number;
  stagePoints: number;
  canMoreTime: boolean;
  onPlay: () => void;
  onMoreTime: () => void;
  onSkip: () => void;
}

export function PlayerControls({
  isPlaying,
  position,
  limitSeconds,
  stagePoints,
  canMoreTime,
  onPlay,
  onMoreTime,
  onSkip,
}: Props) {
  const pct = Math.min(100, (position / limitSeconds) * 100);
  return (
    <div className="controls">
      <div className="progress">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="controls-row">
        <button className="primary" onClick={onPlay} disabled={isPlaying}>
          ▶ Tocar {limitSeconds}s
        </button>
        <button onClick={onMoreTime} disabled={!canMoreTime} title="Libera mais tempo (vale menos pontos)">
          ➕ Mais tempo
        </button>
        <button onClick={onSkip} title="Desiste desta música">
          ⏭ Pular
        </button>
      </div>
      <p className="muted valendo">Valendo {stagePoints} pontos</p>
    </div>
  );
}
