import { jsonp } from './deezer';
import type { Track } from './spotify';

export interface Preview {
  url: string;
  source: 'deezer' | 'itunes';
  coverUrl: string | null;
}

/**
 * Normaliza título/artista para comparação: minúsculas, sem acentos, sem
 * conteúdo entre parênteses/colchetes, sem sufixos tipo "- Remastered 2011"
 * ou "feat. Fulano".
 */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .split(' - ')[0]
    .replace(/\bfeat\.?\b.*$/, ' ')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function titleMatches(a: string, b: string): boolean {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na || !nb) return false;
  return na === nb || na.includes(nb) || nb.includes(na);
}

function artistMatches(answer: string, candidate: string): boolean {
  if (!normalize(answer)) return true; // sem artista conhecido (lista importada), aceita
  const words = new Set(normalize(answer).split(' ').filter((w) => w.length > 2));
  if (normalize(candidate).split(' ').some((w) => words.has(w))) return true;
  return titleMatches(answer, candidate);
}

interface DeezerSearch {
  data?: Array<{
    title: string;
    preview: string;
    artist: { name: string };
    album?: { cover_medium?: string };
  }>;
}

async function searchDeezer(track: Track): Promise<Preview | null> {
  const mainArtist = track.artist.split(',')[0].trim();
  const queries = mainArtist
    ? [`artist:"${mainArtist}" track:"${track.title}"`, `${mainArtist} ${track.title}`]
    : [track.title];
  for (const q of queries) {
    const res = await jsonp<DeezerSearch>(
      `https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=5`,
    );
    const hit = res.data?.find(
      (d) => d.preview && titleMatches(track.title, d.title) && artistMatches(track.artist, d.artist.name),
    );
    if (hit) return { url: hit.preview, source: 'deezer', coverUrl: hit.album?.cover_medium ?? null };
  }
  return null;
}

interface ItunesSearch {
  results?: Array<{
    trackName?: string;
    artistName?: string;
    previewUrl?: string;
    artworkUrl100?: string;
  }>;
}

async function searchItunes(track: Track): Promise<Preview | null> {
  const term = `${track.artist.split(',')[0]} ${track.title}`.trim();
  const res = await fetch(
    `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=5`,
  );
  if (!res.ok) return null;
  const data: ItunesSearch = await res.json();
  const hit = data.results?.find(
    (r) =>
      r.previewUrl &&
      titleMatches(track.title, r.trackName ?? '') &&
      artistMatches(track.artist, r.artistName ?? ''),
  );
  return hit && hit.previewUrl
    ? { url: hit.previewUrl, source: 'itunes', coverUrl: hit.artworkUrl100 ?? null }
    : null;
}

/** Deezer primeiro (cota 50 req/5s); iTunes como fallback (rate limit agressivo). */
export async function findPreview(track: Track): Promise<Preview | null> {
  try {
    const preview = await searchDeezer(track);
    if (preview) return preview;
  } catch {
    // segue para o fallback
  }
  try {
    return await searchItunes(track);
  } catch {
    return null;
  }
}
