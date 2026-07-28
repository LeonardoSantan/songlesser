import { useEffect, useState } from 'react';
import {
  fetchMyPlaylists,
  fetchPlaylistInfo,
  parsePlaylistId,
  type Playlist,
} from '../api/spotify';
import { getDefaultPlaylist, getMixSize, setDefaultPlaylist, setMixSize } from '../storage/settings';

interface Props {
  /** Chamado quando o usuário escolhe a playlist para jogar. */
  onPlay: (playlist: Playlist) => void;
}

export function PlaylistPicker({ onPlay }: Props) {
  const [playlists, setPlaylists] = useState<Playlist[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [defaultPl, setDefaultPl] = useState<Playlist | null>(getDefaultPlaylist());
  const [linkInput, setLinkInput] = useState('');
  const [linkLoading, setLinkLoading] = useState(false);
  const [mixSize, setMixSizeState] = useState(getMixSize());

  useEffect(() => {
    fetchMyPlaylists()
      .then(setPlaylists)
      .catch((e: Error) => setError(e.message));
  }, []);

  function markDefault(playlist: Playlist) {
    setDefaultPlaylist(playlist);
    setDefaultPl(playlist);
  }

  async function playFromLink() {
    const id = parsePlaylistId(linkInput);
    if (!id) {
      setError('Link de playlist inválido. Cole um link tipo open.spotify.com/playlist/…');
      return;
    }
    setError(null);
    setLinkLoading(true);
    try {
      onPlay(await fetchPlaylistInfo(id));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLinkLoading(false);
    }
  }

  if (error && !playlists) return <p className="error">{error}</p>;
  if (!playlists) return <p className="muted">Carregando suas playlists…</p>;

  return (
    <div className="picker">
      <div className="mix-size-row">
        <label htmlFor="mix-size">Músicas por mix:</label>
        <select
          id="mix-size"
          value={mixSize}
          onChange={(e) => {
            const n = Number(e.target.value);
            setMixSize(n);
            setMixSizeState(n);
          }}
        >
          {[5, 10, 15, 20].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        <span className="muted">(se a playlist tiver menos, usa o que der)</span>
      </div>

      {defaultPl && (
        <section className="default-playlist">
          <h2>Playlist padrão</h2>
          <PlaylistCard
            playlist={defaultPl}
            isDefault
            onPlay={() => onPlay(defaultPl)}
            onToggleDefault={() => {
              setDefaultPlaylist(null);
              setDefaultPl(null);
            }}
          />
        </section>
      )}

      <section>
        <h2>Suas playlists</h2>
        {playlists.length === 0 && <p className="muted">Nenhuma playlist na sua conta.</p>}
        <div className="playlist-grid">
          {playlists.map((p) => (
            <PlaylistCard
              key={p.id}
              playlist={p}
              isDefault={defaultPl?.id === p.id}
              onPlay={() => onPlay(p)}
              onToggleDefault={() =>
                defaultPl?.id === p.id
                  ? (setDefaultPlaylist(null), setDefaultPl(null))
                  : markDefault(p)
              }
            />
          ))}
        </div>
      </section>

      <section>
        <h2>Mix avulso</h2>
        <p className="muted">Cole o link de qualquer playlist pública do Spotify:</p>
        <div className="link-row">
          <input
            type="text"
            value={linkInput}
            placeholder="https://open.spotify.com/playlist/…"
            onChange={(e) => setLinkInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && playFromLink()}
          />
          <button onClick={playFromLink} disabled={linkLoading || !linkInput.trim()}>
            {linkLoading ? 'Buscando…' : 'Jogar'}
          </button>
        </div>
        {error && <p className="error">{error}</p>}
      </section>
    </div>
  );
}

function PlaylistCard({
  playlist,
  isDefault,
  onPlay,
  onToggleDefault,
}: {
  playlist: Playlist;
  isDefault: boolean;
  onPlay: () => void;
  onToggleDefault: () => void;
}) {
  return (
    <div className={`playlist-card${isDefault ? ' is-default' : ''}`}>
      {playlist.imageUrl ? (
        <img src={playlist.imageUrl} alt="" />
      ) : (
        <div className="cover-placeholder">🎵</div>
      )}
      <div className="playlist-card-body">
        <strong title={playlist.name}>{playlist.name}</strong>
        <span className="muted">
          {playlist.owner} · {playlist.tracksTotal} faixas
        </span>
        <div className="playlist-card-actions">
          <button onClick={onPlay}>▶ Jogar</button>
          <button className="ghost" onClick={onToggleDefault} title="Definir como playlist padrão">
            {isDefault ? '★ Padrão' : '☆ Padrão'}
          </button>
        </div>
      </div>
    </div>
  );
}
