import { useState } from 'react';
import { phraseMixSource, type GameSource } from '../game/sources';

interface Props {
  onPlay: (source: GameSource) => void;
  onBack: () => void;
}

const EXAMPLES = ['rock anos 80', 'sertanejo raiz', 'músicas de novela', 'funk pra treinar', 'jazz relaxante'];

export function MoodPicker({ onPlay, onBack }: Props) {
  const [phrase, setPhrase] = useState('');

  function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    onPlay(phraseMixSource(trimmed));
  }

  return (
    <div className="picker">
      <h2>✨ Mix por frase</h2>
      <p className="muted">
        Descreva um tema, estilo ou vibe — o app junta playlists públicas da comunidade Deezer que
        combinam com a frase e sorteia o mix a partir delas.
      </p>
      <div className="link-row">
        <input
          type="text"
          value={phrase}
          placeholder="Ex.: rock anos 80 pra viajar na estrada"
          onChange={(e) => setPhrase(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit(phrase)}
        />
        <button className="primary" onClick={() => submit(phrase)} disabled={!phrase.trim()}>
          ▶ Jogar
        </button>
      </div>
      <div className="wrong-guesses" style={{ justifyContent: 'flex-start' }}>
        {EXAMPLES.map((ex) => (
          <button key={ex} className="chip" onClick={() => submit(ex)}>
            {ex}
          </button>
        ))}
      </div>
      <p>
        <button className="ghost" onClick={onBack}>
          ← Voltar
        </button>
      </p>
    </div>
  );
}
