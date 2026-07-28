import type { Track } from './spotify';

const API = 'https://api.deezer.com';

// A API da Deezer não envia cabeçalhos CORS; o jeito suportado no navegador é JSONP.
export function jsonp<T>(url: string, timeoutMs = 8000): Promise<T> {
  return new Promise((resolve, reject) => {
    const cbName = `__deezer_cb_${Math.random().toString(36).slice(2)}`;
    const script = document.createElement('script');
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error('Deezer não respondeu.'));
    }, timeoutMs);
    function cleanup() {
      window.clearTimeout(timer);
      delete (window as unknown as Record<string, unknown>)[cbName];
      script.remove();
    }
    (window as unknown as Record<string, unknown>)[cbName] = (data: T) => {
      cleanup();
      resolve(data);
    };
    script.onerror = () => {
      cleanup();
      reject(new Error('Falha ao consultar a Deezer.'));
    };
    script.src = `${url}${url.includes('?') ? '&' : '?'}output=jsonp&callback=${cbName}`;
    document.head.appendChild(script);
  });
}

interface DeezerErrorShape {
  error?: { message?: string };
}

interface RawDeezerTrack {
  id: number;
  title: string;
  preview?: string;
  artist?: { name?: string };
  album?: { cover_medium?: string };
}

/** Faixa da Deezer já com o preview resolvido. */
export type DeezerTrack = Track & { previewUrl: string };

function toTrack(raw: RawDeezerTrack): DeezerTrack {
  return {
    id: `dz-${raw.id}`,
    title: raw.title,
    artist: raw.artist?.name ?? '',
    albumImageUrl: raw.album?.cover_medium ?? null,
    previewUrl: raw.preview ?? '',
  };
}

export interface DeezerPlaylistInfo {
  id: string;
  title: string;
  creator: string;
  imageUrl: string | null;
  tracksTotal: number;
}

/** Aceita link (deezer.com/br/playlist/123), o id numérico puro, ou null se não reconhecer. */
export function parseDeezerPlaylistId(input: string): string | null {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/deezer\.com\/(?:[a-z]{2}\/)?playlist\/(\d+)/);
  if (urlMatch) return urlMatch[1];
  if (/^\d{5,}$/.test(trimmed)) return trimmed;
  return null;
}

export async function searchDeezerPlaylists(query: string, limit = 25): Promise<DeezerPlaylistInfo[]> {
  const res = await jsonp<
    { data?: Array<{ id: number; title: string; nb_tracks: number; picture_medium?: string; user?: { name?: string } }> } & DeezerErrorShape
  >(`${API}/search/playlist?q=${encodeURIComponent(query)}&limit=${limit}`);
  if (res.error) throw new Error(res.error.message ?? 'Erro na busca da Deezer.');
  return (res.data ?? []).map((p) => ({
    id: String(p.id),
    title: p.title,
    creator: p.user?.name ?? '',
    imageUrl: p.picture_medium ?? null,
    tracksTotal: p.nb_tracks,
  }));
}

const MAX_PLAYLIST_TRACKS = 1000;

/** Busca faixas soltas (com preview) pelo texto livre. */
export async function searchDeezerTracks(query: string, limit = 25): Promise<DeezerTrack[]> {
  const res = await jsonp<{ data?: RawDeezerTrack[] } & DeezerErrorShape>(
    `${API}/search?q=${encodeURIComponent(query)}&limit=${limit}`,
  );
  if (res.error) throw new Error(res.error.message ?? 'Erro na busca da Deezer.');
  return (res.data ?? []).map(toTrack);
}

export async function fetchDeezerPlaylist(
  idOrUrl: string,
  maxTracks = MAX_PLAYLIST_TRACKS,
): Promise<{ info: DeezerPlaylistInfo; tracks: DeezerTrack[] }> {
  const id = parseDeezerPlaylistId(idOrUrl) ?? idOrUrl;
  const p = await jsonp<
    {
      id: number;
      title: string;
      nb_tracks?: number;
      picture_medium?: string;
      creator?: { name?: string };
      tracks?: { data?: RawDeezerTrack[] };
    } & DeezerErrorShape
  >(`${API}/playlist/${id}`);
  if (p.error) throw new Error('Playlist não encontrada na Deezer — confira o link.');

  const raw: RawDeezerTrack[] = [...(p.tracks?.data ?? [])];
  const total = Math.min(p.nb_tracks ?? raw.length, maxTracks);
  while (raw.length < total) {
    const page = await jsonp<{ data?: RawDeezerTrack[] } & DeezerErrorShape>(
      `${API}/playlist/${id}/tracks?limit=100&index=${raw.length}`,
    );
    const data = page.data ?? [];
    if (data.length === 0) break;
    raw.push(...data);
  }

  return {
    info: {
      id: String(p.id),
      title: p.title,
      creator: p.creator?.name ?? '',
      imageUrl: p.picture_medium ?? null,
      tracksTotal: p.nb_tracks ?? raw.length,
    },
    tracks: raw.map(toTrack),
  };
}
