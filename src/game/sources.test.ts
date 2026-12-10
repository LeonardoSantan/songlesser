import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DeezerTrack } from '../api/deezer';

const fetchDeezerPlaylistMock = vi.fn();
const resolveMixMock = vi.fn();
const buildMixMock = vi.fn();

vi.mock('../api/deezer', () => ({
  fetchDeezerPlaylist: (id: string, max: number) => fetchDeezerPlaylistMock(id, max),
}));
vi.mock('./mix', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./mix')>();
  return {
    ...actual,
    resolveMix: (...args: unknown[]) => resolveMixMock(...args),
    buildMix: (...args: unknown[]) => buildMixMock(...args),
  };
});

const { blendedPlaylistsSource, deezerTracksSource, importedListSource, spotifyPlaylistSource } = await import(
  './sources'
);

const dz = (id: number, title: string, artist: string, previewUrl = `${id}.mp3`): DeezerTrack => ({
  id: `dz-${id}`,
  title,
  artist,
  albumImageUrl: null,
  previewUrl,
});

describe('deezerTracksSource', () => {
  it('só sorteia faixas que têm preview', async () => {
    const source = deezerTracksSource('Busca', [dz(1, 'A', 'X'), dz(2, 'B', 'Y', ''), dz(3, 'C', 'Z')]);
    const progress = vi.fn();
    const { mix, allTracks } = await source.build(10, progress);
    expect(source.title).toBe('Busca');
    expect(mix).toHaveLength(2);
    expect(mix.every((t) => t.previewSource === 'deezer')).toBe(true);
    expect(allTracks).toHaveLength(3);
    expect(progress).toHaveBeenCalledWith(2, 2);
  });
});

describe('blendedPlaylistsSource', () => {
  beforeEach(() => fetchDeezerPlaylistMock.mockReset());

  it('junta várias playlists removendo músicas repetidas', async () => {
    fetchDeezerPlaylistMock
      .mockResolvedValueOnce({ tracks: [dz(1, 'Tempo Perdido', 'Legião Urbana'), dz(2, 'Índios', 'Legião Urbana')] })
      .mockResolvedValueOnce({ tracks: [dz(3, 'Tempo Perdido (Ao Vivo)', 'Legião Urbana'), dz(4, 'Sem preview', 'X', '')] });
    const { mix, allTracks } = await blendedPlaylistsSource('Mix', ['1', '2']).build(10);
    expect(allTracks.map((t) => t.id).sort()).toEqual(['dz-1', 'dz-2']);
    expect(mix).toHaveLength(2);
  });

  it('ignora playlists indisponíveis', async () => {
    fetchDeezerPlaylistMock
      .mockRejectedValueOnce(new Error('404'))
      .mockResolvedValueOnce({ tracks: [dz(1, 'A', 'X')] });
    const { mix } = await blendedPlaylistsSource('Mix', ['ruim', 'boa']).build(5);
    expect(mix).toHaveLength(1);
  });

  it('avisa quando nenhuma playlist tem previews', async () => {
    fetchDeezerPlaylistMock.mockResolvedValue({ tracks: [dz(1, 'A', 'X', '')] });
    await expect(blendedPlaylistsSource('Mix', ['1']).build(5)).rejects.toThrow(/previews/);
  });
});

describe('fontes que resolvem previews', () => {
  it('lista importada tenta título/artista invertidos', async () => {
    const tracks = [{ id: 'imp-0', title: 'A', artist: 'B', albumImageUrl: null }];
    resolveMixMock.mockResolvedValue([]);
    const result = await importedListSource(tracks).build(3);
    expect(resolveMixMock).toHaveBeenCalledWith(tracks, 3, undefined, true);
    expect(result.allTracks).toBe(tracks);
  });

  it('playlist do Spotify delega para buildMix', async () => {
    buildMixMock.mockResolvedValue({ mix: [], allTracks: [] });
    const source = spotifyPlaylistSource({ id: 'pl1', name: 'Minha playlist' } as never);
    await source.build(5);
    expect(source.title).toBe('Minha playlist');
    expect(buildMixMock).toHaveBeenCalledWith('pl1', 5, undefined);
  });
});
