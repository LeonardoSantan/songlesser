import { SPOTIFY_CLIENT_ID, SPOTIFY_REDIRECT_URI, SPOTIFY_SCOPES } from '../config';

const AUTH_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const API_BASE = 'https://api.spotify.com/v1';

const TOKENS_KEY = 'songlesser.tokens';
const VERIFIER_KEY = 'songlesser.pkce_verifier';

interface TokenSet {
  accessToken: string;
  refreshToken: string;
  /** epoch ms em que o access token expira */
  expiresAt: number;
}

// ---------- PKCE ----------

function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, ''); // '=' só aparece como padding no fim
}

export async function startLogin(): Promise<void> {
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(64)));
  sessionStorage.setItem(VERIFIER_KEY, verifier);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const challenge = base64url(new Uint8Array(digest));

  const params = new URLSearchParams({
    client_id: SPOTIFY_CLIENT_ID,
    response_type: 'code',
    redirect_uri: SPOTIFY_REDIRECT_URI,
    scope: SPOTIFY_SCOPES,
    code_challenge_method: 'S256',
    code_challenge: challenge,
  });
  window.location.assign(`${AUTH_URL}?${params}`);
}

async function requestTokens(body: URLSearchParams): Promise<TokenSet> {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) {
    throw new Error(`Falha ao obter token do Spotify (${res.status}): ${await res.text()}`);
  }
  const data: unknown = await res.json();
  const current = loadTokens();
  return parseTokenResponse(data, current?.refreshToken ?? '');
}

const TOKEN_PATTERN = /^[\w.~+/=-]{1,2048}$/;

/** Aceita só uma resposta de token bem formada antes de persistir no navegador. */
export function parseTokenResponse(data: unknown, currentRefreshToken: string): TokenSet {
  const d = (data ?? {}) as Record<string, unknown>;
  const access = d.access_token;
  const refresh = d.refresh_token;
  const expiresIn = d.expires_in;
  if (typeof access !== 'string' || !TOKEN_PATTERN.test(access)) {
    throw new Error('Resposta de token inválida do Spotify.');
  }
  if (refresh !== undefined && (typeof refresh !== 'string' || !TOKEN_PATTERN.test(refresh))) {
    throw new Error('Resposta de token inválida do Spotify.');
  }
  if (typeof expiresIn !== 'number' || !Number.isFinite(expiresIn) || expiresIn <= 0) {
    throw new Error('Resposta de token inválida do Spotify.');
  }
  return {
    accessToken: access,
    // no refresh, o Spotify pode omitir um novo refresh_token — mantém o atual
    refreshToken: refresh ?? currentRefreshToken,
    expiresAt: Date.now() + (expiresIn - 60) * 1000,
  };
}

export async function handleCallback(code: string): Promise<void> {
  const verifier = sessionStorage.getItem(VERIFIER_KEY);
  if (!verifier) throw new Error('Sessão de login perdida; tente entrar novamente.');
  sessionStorage.removeItem(VERIFIER_KEY);

  const tokens = await requestTokens(
    new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: SPOTIFY_REDIRECT_URI,
      client_id: SPOTIFY_CLIENT_ID,
      code_verifier: verifier,
    }),
  );
  saveTokens(tokens);
}

function loadTokens(): TokenSet | null {
  const raw = localStorage.getItem(TOKENS_KEY);
  return raw ? (JSON.parse(raw) as TokenSet) : null;
}

function saveTokens(tokens: TokenSet): void {
  // tokens já validados por parseTokenResponse (formato e tipos); login do Spotify desativado
  localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens)); // NOSONAR
}

export function isLoggedIn(): boolean {
  return loadTokens() !== null;
}

export function logout(): void {
  localStorage.removeItem(TOKENS_KEY);
}

async function getAccessToken(): Promise<string> {
  const tokens = loadTokens();
  if (!tokens) throw new Error('Não autenticado no Spotify.');
  if (Date.now() < tokens.expiresAt) return tokens.accessToken;

  const refreshed = await requestTokens(
    new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: tokens.refreshToken,
      client_id: SPOTIFY_CLIENT_ID,
    }),
  );
  saveTokens(refreshed);
  return refreshed.accessToken;
}

// ---------- Web API ----------

/**
 * Monta a URL da Web API aceitando só o host oficial: a paginação usa o campo
 * "next" da própria resposta, que nunca deve apontar para outro domínio.
 */
export function spotifyApiUrl(pathOrUrl: string): string {
  const url = new URL(pathOrUrl.startsWith('http') ? pathOrUrl : `${API_BASE}${pathOrUrl}`);
  if (url.protocol !== 'https:' || url.hostname !== 'api.spotify.com' || !url.pathname.startsWith('/v1/')) {
    throw new Error('URL fora da API do Spotify bloqueada.');
  }
  return url.toString();
}

async function apiGet<T>(pathOrUrl: string): Promise<T> {
  const token = await getAccessToken();
  const url = spotifyApiUrl(pathOrUrl);
  // url validada por spotifyApiUrl: só https://api.spotify.com/v1 é aceito
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } }); // NOSONAR
  if (res.status === 401) {
    logout();
    throw new Error('Sessão do Spotify expirou; entre novamente.');
  }
  if (res.status === 403 || res.status === 404) {
    // desde 2024 o Spotify bloqueia playlists editoriais/algorítmicas (Top 50, Daily Mix, Blend…) para apps
    throw new Error(
      'O Spotify não permite que apps acessem essa playlist (playlists editoriais e algorítmicas ' +
        'como Top 50, Daily Mix, Blend e Wrapped são bloqueadas). ' +
        `[${res.status} em ${new URL(url).pathname}]`,
    );
  }
  if (!res.ok) {
    throw new Error(`Erro na API do Spotify (${res.status}): ${await res.text()}`);
  }
  return res.json() as Promise<T>;
}

export interface Playlist {
  id: string;
  name: string;
  imageUrl: string | null;
  tracksTotal: number;
  owner: string;
}

interface PagedPlaylists {
  items: Array<{
    id: string;
    name: string;
    images: Array<{ url: string }> | null;
    /** na API pós-fev/2026 o campo é "items"; "tracks" fica como fallback */
    items: { total: number } | null;
    tracks: { total: number } | null;
    owner: { id: string; display_name: string } | null;
  } | null>;
  next: string | null;
}

export async function fetchMyPlaylists(): Promise<Playlist[]> {
  const playlists: Playlist[] = [];
  let url: string | null = '/me/playlists?limit=50';
  while (url) {
    const page: PagedPlaylists = await apiGet<PagedPlaylists>(url);
    for (const item of page.items) {
      if (!item) continue; // a API pode devolver nulls em playlists indisponíveis
      if (item.owner?.id === 'spotify') continue; // editoriais são bloqueadas pela API (403)
      playlists.push({
        id: item.id,
        name: item.name,
        imageUrl: item.images?.[0]?.url ?? null,
        tracksTotal: item.items?.total ?? item.tracks?.total ?? 0,
        owner: item.owner?.display_name ?? '',
      });
    }
    url = page.next;
  }
  return playlists;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  albumImageUrl: string | null;
}

interface PlaylistItemTrack {
  id: string | null;
  name: string;
  artists: Array<{ name: string }>;
  album: { images: Array<{ url: string }> };
  is_local: boolean;
}

interface PagedPlaylistItems {
  items: Array<{
    /** na API pós-fev/2026 o campo é "item"; "track" fica como fallback */
    item?: PlaylistItemTrack | null;
    track?: PlaylistItemTrack | null;
  }>;
  next: string | null;
}

export async function fetchPlaylistTracks(playlistId: string): Promise<Track[]> {
  const tracks: Track[] = [];
  let url: string | null =
    `/playlists/${playlistId}/items?limit=100&fields=next,items(item(id,name,is_local,artists(name),album(images)))`;
  while (url) {
    const page: PagedPlaylistItems = await apiGet<PagedPlaylistItems>(url);
    for (const entry of page.items) {
      const t = entry.item ?? entry.track;
      if (!t || !t.id || t.is_local) continue; // ignora faixas locais/removidas
      tracks.push({
        id: t.id,
        title: t.name,
        artist: t.artists.map((a) => a.name).join(', '),
        albumImageUrl: t.album.images?.[0]?.url ?? null,
      });
    }
    url = page.next;
  }
  return tracks;
}

/** Aceita link (https://open.spotify.com/playlist/<id>?...), URI (spotify:playlist:<id>) ou o id puro. */
export function parsePlaylistId(input: string): string | null {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/open\.spotify\.com\/playlist\/([A-Za-z0-9]+)/);
  if (urlMatch) return urlMatch[1];
  const uriMatch = trimmed.match(/^spotify:playlist:([A-Za-z0-9]+)$/);
  if (uriMatch) return uriMatch[1];
  if (/^[A-Za-z0-9]{16,}$/.test(trimmed)) return trimmed;
  return null;
}

export async function fetchPlaylistInfo(playlistId: string): Promise<Playlist> {
  const p = await apiGet<{
    id: string;
    name: string;
    images: Array<{ url: string }> | null;
    items: { total: number } | null;
    tracks: { total: number } | null;
    owner: { display_name: string } | null;
  }>(`/playlists/${playlistId}?fields=id,name,images,items(total),owner(display_name)`);
  return {
    id: p.id,
    name: p.name,
    imageUrl: p.images?.[0]?.url ?? null,
    tracksTotal: p.items?.total ?? p.tracks?.total ?? 0,
    owner: p.owner?.display_name ?? '',
  };
}
