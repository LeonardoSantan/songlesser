import { useState } from 'react';
import { searchDeezerPlaylists, type DeezerPlaylistInfo } from '../api/deezer';
import { blendedPlaylistsSource, type GameSource } from '../game/sources';
import { MixSizeSelect } from './MixSizeSelect';

interface Props {
  onPlay: (source: GameSource) => void;
  onBack: () => void;
}

const EXAMPLES = ['rock anos 80', 'sertanejo raiz', 'músicas de novela', 'funk pra treinar', 'jazz relaxante'];

export function MoodPicker({ onPlay, onBack }: Props) {
  const [phrase, setPhrase] = useState('');
  const [results, setResults] = useState<DeezerPlaylistInfo[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function search(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setPhrase(trimmed);
    setBusy(true);
    setError(null);
    setResults(null);
    try {
      const found = (await searchDeezerPlaylists(trimmed)).filter((p) => p.tracksTotal >= 5);
      setResults(found);
      if (found.length === 0) {
        setError('Nenhuma playlist encontrada para essa frase — tenta outros termos.');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="picker">
      <h2>✨ Mix por frase</h2>
      <p className="muted">
        Descreva um tema, estilo ou vibe — mostro as playlists públicas da comunidade Deezer que
        combinam, e você escolhe qual jogar (ou mistura todas).
      </p>
      <MixSizeSelect />
      <div className="link-row">
        <input
          type="text"
          value={phrase}
          placeholder="Ex.: rock anos 80"
          onChange={(e) => setPhrase(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && search(phrase)}
        />
        <button className="primary" onClick={() => search(phrase)} disabled={busy || !phrase.trim()}>
          {busy ? 'Buscando…' : '🔎 Buscar'}
        </button>
      </div>
      <div className="wrong-guesses" style={{ justifyContent: 'flex-start' }}>
        {EXAMPLES.map((ex) => (
          <button key={ex} className="chip" onClick={() => search(ex)}>
            {ex}
          </button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}

      {results && results.length > 0 && (
        <>
          <div className="controls-row" style={{ justifyContent: 'flex-start' }}>
            <button
              onClick={() =>
                onPlay(
                  blendedPlaylistsSource(
                    `Mix: ${phrase}`,
                    results.slice(0, 5).map((p) => p.id),
                  ),
                )
              }
            >
              🎲 Misturar as {Math.min(results.length, 5)} primeiras
            </button>
          </div>
          <div className="playlist-grid">
            {results.map((p) => (
              <div key={p.id} className="playlist-card">
                {p.imageUrl ? <img src={p.imageUrl} alt="" /> : <div className="cover-placeholder">🎵</div>}
                <div className="playlist-card-body">
                  <strong title={p.title}>{p.title}</strong>
                  <span className="muted">
                    {p.creator} · {p.tracksTotal} faixas
                  </span>
                  <div className="playlist-card-actions">
                    <button onClick={() => onPlay(blendedPlaylistsSource(p.title, [p.id]))}>
                      ▶ Jogar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <p>
        <button className="ghost" onClick={onBack}>
          ← Voltar
        </button>
      </p>
    </div>
  );
}
