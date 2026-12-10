import type { Playlist } from '../api/spotify';

const DEFAULT_PLAYLIST_KEY = 'songlesser.defaultPlaylist';
const MIX_SIZE_KEY = 'songlesser.mixSize';

export const DEFAULT_MIX_SIZE = 10;

export function getDefaultPlaylist(): Playlist | null {
  const raw = localStorage.getItem(DEFAULT_PLAYLIST_KEY);
  return raw ? (JSON.parse(raw) as Playlist) : null;
}

export function setDefaultPlaylist(playlist: Playlist | null): void {
  if (playlist) {
    localStorage.setItem(DEFAULT_PLAYLIST_KEY, JSON.stringify(playlist));
  } else {
    localStorage.removeItem(DEFAULT_PLAYLIST_KEY);
  }
}

export function getMixSize(): number {
  const raw = localStorage.getItem(MIX_SIZE_KEY);
  const n = raw ? Number(raw) : Number.NaN;
  return Number.isInteger(n) && n > 0 ? n : DEFAULT_MIX_SIZE;
}

export function setMixSize(size: number): void {
  localStorage.setItem(MIX_SIZE_KEY, String(size));
}
