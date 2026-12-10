import { useEffect, useState } from 'react';
import type { Track } from '../api/spotify';
import { type MixTrack } from '../game/mix';
import { STAGE_POINTS, STAGE_SECONDS } from '../game/scoring';
import type { GameSource } from '../game/sources';
import { useAudio } from '../hooks/useAudio';
import { useGame } from '../hooks/useGame';
import { getMixSize } from '../storage/settings';
import { GuessInput } from './GuessInput';
import { PlayerControls } from './PlayerControls';
import { ResultScreen } from './ResultScreen';
import { RoundReveal } from './RoundReveal';
import { StageBar } from './StageBar';

interface Props {
  source: GameSource;
  onExit: () => void;
}

export function GameScreen({ source, onExit }: Props) {
  const [attempt, setAttempt] = useState(0); // incrementa para re-sortear o mix
  const [mixResult, setMixResult] = useState<{ mix: MixTrack[]; allTracks: Track[] } | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    // reinicia a tela ao trocar de fonte ou re-sortear antes do carregamento assíncrono
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMixResult(null);
    setError(null);
    source
      .build(getMixSize(), (done, total) => {
        if (!cancelled) setProgress({ done, total });
      })
      .then((result) => {
        if (cancelled) return;
        if (result.mix.length === 0) {
          setError('Nenhuma dessas faixas tem preview disponível na Deezer/iTunes. 😕');
        } else {
          setMixResult(result);
        }
      })
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [source, attempt]);

  if (error) {
    return (
      <div className="login-box">
        <p className="error">{error}</p>
        <button className="ghost" onClick={onExit}>
          ← Voltar
        </button>
      </div>
    );
  }

  if (!mixResult) {
    return (
      <div className="login-box">
        <p>
          Preparando o mix de <strong>{source.title}</strong>…
        </p>
        <p className="muted">
          {progress.done} / {progress.total || '…'} previews encontrados
        </p>
        <div className="progress">
          <div
            className="progress-fill"
            style={{ width: progress.total ? `${(progress.done / progress.total) * 100}%` : '0%' }}
          />
        </div>
      </div>
    );
  }

  return (
    <Game
      key={attempt}
      mix={mixResult.mix}
      allTracks={mixResult.allTracks}
      sourceTitle={source.title}
      onExit={onExit}
      onReplay={() => setAttempt((a) => a + 1)}
    />
  );
}

function Game({
  mix,
  allTracks,
  sourceTitle,
  onExit,
  onReplay,
}: {
  mix: MixTrack[];
  allTracks: Track[];
  sourceTitle: string;
  onExit: () => void;
  onReplay: () => void;
}) {
  const game = useGame(mix);
  const audio = useAudio();
  const limit = STAGE_SECONDS[game.stage];

  if (game.phase === 'finished') {
    return (
      <ResultScreen
        results={game.results}
        playlistName={sourceTitle}
        onReplay={onReplay}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="game">
      <div className="game-header">
        <span className="muted">{sourceTitle}</span>
        <span>
          🎵 {game.roundIndex + 1}/{mix.length} · ⭐ {game.totalPoints} pts
        </span>
        <button className="ghost" onClick={() => (audio.stop(), onExit())}>
          Sair
        </button>
      </div>

      {game.phase === 'guessing' ? (
        <>
          <StageBar stage={game.stage} />
          <PlayerControls
            isPlaying={audio.isPlaying}
            position={audio.position}
            limitSeconds={limit}
            stagePoints={STAGE_POINTS[game.stage]}
            canMoreTime={!game.isLastStage}
            onPlay={() => audio.play(game.current.previewUrl, limit)}
            onMoreTime={game.moreTime}
            onSkip={() => {
              audio.stop();
              game.skip();
            }}
          />
          {game.wrongGuesses.length > 0 && (
            <div className="wrong-guesses">
              {game.wrongGuesses.map((w, i) => (
                <span key={i} className="chip wrong">
                  ✗ {w}
                </span>
              ))}
            </div>
          )}
          <GuessInput
            tracks={allTracks}
            onGuess={(t, text) => {
              audio.stop();
              game.guess(t, text);
            }}
          />
        </>
      ) : (
        <RoundReveal
          result={game.results[game.results.length - 1]}
          isLast={game.roundIndex === mix.length - 1}
          onListen={() => audio.play(game.current.previewUrl)}
          onNext={() => {
            audio.stop();
            game.nextRound();
          }}
        />
      )}
    </div>
  );
}
