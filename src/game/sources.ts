import {
  fetchDeezerPlaylist,
  searchDeezerPlaylists,
  searchDeezerTracks,
  type DeezerTrack,
} from '../api/deezer';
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
 * Mix temático a partir de uma frase: junta as faixas das playlists públicas
 * da comunidade Deezer que casam com o texto e sorteia o mix desse pool.
 * Se nenhuma playlist servir, cai para a busca direta de faixas.
 */
export function phraseMixSource(phrase: string): GameSource {
  return {
    title: `Mix: ${phrase}`,
    build: async (size, onProgress) => {
      onProgress?.(0, size);
      const pool = new Map<string, DeezerTrack>();
      const add = (t: DeezerTrack) => {
        if (!t.previewUrl) return;
        const key = `${normalize(t.title)}|${normalize(t.artist)}`;
        if (!pool.has(key)) pool.set(key, t);
      };

      try {
        const playlists = (await searchDeezerPlaylists(phrase))
          .filter((p) => p.tracksTotal >= 5)
          .slice(0, 3);
        for (const p of playlists) {
          try {
            const { tracks } = await fetchDeezerPlaylist(p.id, 150);
            tracks.forEach(add);
          } catch {
            // playlist indisponível: segue para a próxima
          }
          onProgress?.(Math.min(pool.size, size), size);
          if (pool.size >= size * 5) break; // material de sobra
        }
      } catch {
        // busca de playlists falhou: tenta faixas soltas abaixo
      }

      if (pool.size < size) {
        try {
          (await searchDeezerTracks(phrase, 50)).forEach(add);
        } catch {
          // sem resultados extras
        }
      }
      if (pool.size === 0) {
        throw new Error('Não achei músicas para esse tema — tenta outra frase.');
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
