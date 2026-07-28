import { fetchDeezerPlaylist, type DeezerTrack } from '../api/deezer';
import { normalize } from '../api/previews';
import type { Playlist, Track } from '../api/spotify';
import { buildMix, resolveMix, shuffle, type MixResult, type MixTrack } from './mix';

/** Fonte de faixas para uma partida, independente da plataforma de origem. */
export interface GameSource {
  title: string;
  build(size: number, onProgress?: (done: number, total: number) => void): Promise<MixResult>;
}

export function spotifyPlaylistSource(playlist: Playlist): GameSource {
  return {
    title: playlist.name,
    build: (size, onProgress) => buildMix(playlist.id, size, onProgress),
  };
}

/** Deezer já entrega o preview junto com a faixa: o mix fica pronto na hora. */
export function deezerTracksSource(title: string, tracks: DeezerTrack[]): GameSource {
  return {
    title,
    build: async (size, onProgress) => {
      const withPreview = tracks.filter((t) => t.previewUrl);
      const mix: MixTrack[] = shuffle(withPreview)
        .slice(0, Math.min(size, withPreview.length))
        .map((t) => ({ ...t, previewSource: 'deezer' as const }));
      onProgress?.(mix.length, mix.length);
      return { mix, allTracks: tracks };
    },
  };
}

/**
 * Mix a partir de uma ou mais playlists públicas da Deezer escolhidas pelo
 * usuário: junta as faixas num pool (com dedupe) e sorteia o mix dali.
 */
export function blendedPlaylistsSource(title: string, playlistIds: string[]): GameSource {
  return {
    title,
    build: async (size, onProgress) => {
      onProgress?.(0, size);
      const pool = new Map<string, DeezerTrack>();
      const add = (t: DeezerTrack) => {
        if (!t.previewUrl) return;
        const key = `${normalize(t.title)}|${normalize(t.artist)}`;
        if (!pool.has(key)) pool.set(key, t);
      };

      for (const id of playlistIds) {
        try {
          const { tracks } = await fetchDeezerPlaylist(id, 150);
          tracks.forEach(add);
        } catch {
          // playlist indisponível: segue para a próxima
        }
        onProgress?.(Math.min(pool.size, size), size);
      }
      if (pool.size === 0) {
        throw new Error('Nenhuma dessas playlists tem previews disponíveis.');
      }

      const all = [...pool.values()];
      const mix: MixTrack[] = shuffle(all)
        .slice(0, Math.min(size, all.length))
        .map((t) => ({ ...t, previewSource: 'deezer' as const }));
      onProgress?.(mix.length, mix.length);
      return { mix, allTracks: all };
    },
  };
}

export function importedListSource(tracks: Track[]): GameSource {
  return {
    title: 'Lista importada',
    build: async (size, onProgress) => ({
      mix: await resolveMix(tracks, size, onProgress, true),
      allTracks: tracks,
    }),
  };
}
