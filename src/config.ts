// Client ID não é segredo (PKCE não usa client secret).
export const SPOTIFY_CLIENT_ID = '1deb502c1ded4483aacb77e15cae7fff';
// BASE_URL cobre o deploy em subcaminho (GitHub Pages serve em /songlesser/).
export const CALLBACK_PATH = `${import.meta.env.BASE_URL}callback`;

// Dinâmica para funcionar local (127.0.0.1 — o Spotify não aceita mais "localhost")
// e no deploy (https). Cada URI usada precisa estar cadastrada no dashboard.
export const SPOTIFY_REDIRECT_URI = `${window.location.origin}${CALLBACK_PATH}`;
export const SPOTIFY_SCOPES = 'playlist-read-private playlist-read-collaborative';
