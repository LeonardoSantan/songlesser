import { findPreview } from '../api/previews';
import { fetchPlaylistTracks, type Track } from '../api/spotify';

export interface MixTrack extends Track {
  previewUrl: string;
  previewSource: 'deezer' | 'itunes';
}

export interface MixResult {
  mix: MixTrack[];
  /** Todas as faixas da fonte — universo do autocomplete de palpites. */
  allTracks: Track[];
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Sorteia faixas e resolve o preview de cada uma, substituindo as que não têm
 * preview por outras do sorteio até fechar `size` (ou esgotar).
 * `trySwapped`: para listas importadas, tenta também "título - artista" invertido.
 */
export async function resolveMix(
  tracks: Track[],
  size: number,
  onProgress?: (done: number, total: number) => void,
  trySwapped = false,
): Promise<MixTrack[]> {
  const target = Math.min(size, tracks.length);
  const mix: MixTrack[] = [];

  onProgress?.(0, target);
  for (const track of shuffle(tracks)) {
    if (mix.length >= target) break;
    let preview = await findPreview(track);
    if (!preview && trySwapped && track.artist) {
      preview = await findPreview({ ...track, title: track.artist, artist: track.title });
    }
    if (preview) {
      mix.push({
        ...track,
        albumImageUrl: track.albumImageUrl ?? preview.coverUrl,
        previewUrl: preview.url,
        previewSource: preview.source,
      });
      onProgress?.(mix.length, target);
    }
  }
  return mix;
}

export async function buildMix(
  playlistId: string,
  size: number,
  onProgress?: (done: number, total: number) => void,
): Promise<MixResult> {
  const allTracks = await fetchPlaylistTracks(playlistId);
  return { mix: await resolveMix(allTracks, size, onProgress), allTracks };
}
