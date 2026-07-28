import { useState } from 'react';
import {
  fetchDeezerPlaylist,
  parseDeezerPlaylistId,
  searchDeezerPlaylists,
  type DeezerPlaylistInfo,
} from '../api/deezer';
import { deezerTracksSource, type GameSource } from '../game/sources';
import { MixSizeSelect } from './MixSizeSelect';

interface Props {
  onPlay: (source: GameSource) => void;
  onBack: () => void;
}

export function DeezerPicker({ onPlay, onBack }: Props) {
  const [input, setInput] = useState('');
  const [results, setResults] = useState<DeezerPlaylistInfo[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function playPlaylist(idOrUrl: string) {
    setBusy(true);
    setError(null);
    try {
      const { info, tracks } = await fetchDeezerPlaylist(idOrUrl);
      if (!tracks.some((t) => t.previewUrl)) {
        throw new Error('Essa playlist não tem previews disponíveis.');
      }
      onPlay(deezerTracksSource(info.title, tracks));
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  async function submit() {
    const trimmed = input.trim();
    if (!trimmed) return;
    const id = parseDeezerPlaylistId(trimmed);
    if (id) {
      void playPlaylist(id);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const found = await searchDeezerPlaylists(trimmed);
      setResults(found);
      if (found.length === 0) setError('Nenhuma playlist encontrada com esse nome.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="picker">
      <h2>🎵 Playlist Deezer</h2>
      <p className="muted">
        Busque uma playlist pública pelo nome ou cole o link (deezer.com/playlist/…). Sem login.
      </p>
      <MixSizeSelect />
      <div className="link-row">
        <input
          type="text"
          value={input}
          placeholder="Ex.: rock anos 80, ou https://www.deezer.com/br/playlist/…"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
        />
        <button onClick={submit} disabled={busy || !input.trim()}>
          {busy ? 'Carregando…' : parseDeezerPlaylistId(input) ? 'Jogar' : 'Buscar'}
        </button>
      </div>
      {error && <p className="error">{error}</p>}

      {results && results.length > 0 && (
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
                  <button onClick={() => playPlaylist(p.id)} disabled={busy}>
                    ▶ Jogar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <p>
        <button className="ghost" onClick={onBack}>
          ← Voltar
        </button>
      </p>
    </div>
  );
}
