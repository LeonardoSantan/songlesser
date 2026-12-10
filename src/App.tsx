import { useState } from 'react';
import { AdSlot } from './components/AdSlot';
import { GameScreen } from './components/GameScreen';
import { DeezerPicker } from './components/DeezerPicker';
import { ImportList } from './components/ImportList';
import { MoodPicker } from './components/MoodPicker';
import { PlaylistPicker } from './components/PlaylistPicker';
import { CALLBACK_PATH, SPOTIFY_ENABLED } from './config';
import { spotifyPlaylistSource, type GameSource } from './game/sources';
import { useSpotifyAuth } from './hooks/useSpotifyAuth';

type Tab = 'home' | 'deezer' | 'mood' | 'import' | 'spotify';

export default function App() {
  const { status, error, login, logout } = useSpotifyAuth();
  // voltando do OAuth do Spotify, cai direto na aba certa
  const [tab, setTab] = useState<Tab>(() =>
    SPOTIFY_ENABLED && window.location.pathname === CALLBACK_PATH ? 'spotify' : 'home',
  );
  const [source, setSource] = useState<GameSource | null>(null);

  return (
    <div className="app">
      <header>
        <h1 className="logo" onClick={() => (setSource(null), setTab('home'))}>
          🎧 Songlesser
        </h1>
        {!source && tab === 'spotify' && status === 'logged-in' && (
          <button className="ghost" onClick={logout}>
            Sair do Spotify
          </button>
        )}
      </header>

      <main>
        {source ? (
          <GameScreen source={source} onExit={() => setSource(null)} />
        ) : (
          <>
            {tab === 'home' && <Home onSelect={setTab} />}
            {tab === 'deezer' && <DeezerPicker onPlay={setSource} onBack={() => setTab('home')} />}
            {tab === 'mood' && <MoodPicker onPlay={setSource} onBack={() => setTab('home')} />}
            {tab === 'import' && <ImportList onPlay={setSource} onBack={() => setTab('home')} />}
            {tab === 'spotify' && (
              <>
                {status === 'checking' && <p className="muted">Verificando sessão…</p>}
                {status === 'error' && (
                  <>
                    <p className="error">{error}</p>
                    <button onClick={login}>Tentar de novo</button>
                  </>
                )}
                {status === 'logged-out' && (
                  <div className="login-box">
                    <p>
                      Modo pessoal: conecte sua conta do Spotify para jogar com suas playlists.
                      <br />
                      <span className="muted">
                        (Funciona para o dono do app e até 25 convidados cadastrados no dashboard.)
                      </span>
                    </p>
                    <button className="primary" onClick={login}>
                      Entrar com Spotify
                    </button>
                  </div>
                )}
                {status === 'logged-in' && (
                  <PlaylistPicker onPlay={(p) => setSource(spotifyPlaylistSource(p))} />
                )}
                <p>
                  <button className="ghost" onClick={() => setTab('home')}>
                    ← Voltar
                  </button>
                </p>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function Home({ onSelect }: { onSelect: (tab: Tab) => void }) {
  return (
    <div className="home">
      <p className="muted">
        Adivinhe a música ouvindo trechos de décimos de segundo. Escolha a fonte do seu mix:
      </p>
      <div className="home-cards">
        <button className="home-card" onClick={() => onSelect('deezer')}>
          <span className="home-emoji">🎵</span>
          <strong>Playlist Deezer</strong>
          <span className="muted">Busque ou cole o link de qualquer playlist pública. Sem login.</span>
        </button>
        <button className="home-card" onClick={() => onSelect('mood')}>
          <span className="home-emoji">✨</span>
          <strong>Mix por frase</strong>
          <span className="muted">
            Descreva um tema ou vibe e jogue com playlists da comunidade.
          </span>
        </button>
        <button className="home-card" onClick={() => onSelect('import')}>
          <span className="home-emoji">📋</span>
          <strong>Importar lista</strong>
          <span className="muted">
            Cole as músicas da sua playlist do Spotify (texto ou CSV exportado).
          </span>
        </button>
        {SPOTIFY_ENABLED && (
          <button className="home-card" onClick={() => onSelect('spotify')}>
            <span className="home-emoji">💚</span>
            <strong>Spotify (pessoal)</strong>
            <span className="muted">Login com sua conta — para o dono do app e convidados.</span>
          </button>
        )}
      </div>
      <AdSlot placement="home" />
    </div>
  );
}
