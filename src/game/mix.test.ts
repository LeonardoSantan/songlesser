import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Track } from '../api/spotify';

const findPreviewMock = vi.fn();
const fetchPlaylistTracksMock = vi.fn();
vi.mock('../api/previews', () => ({ findPreview: (t: Track) => findPreviewMock(t) }));
vi.mock('../api/spotify', () => ({ fetchPlaylistTracks: (id: string) => fetchPlaylistTracksMock(id) }));

const { buildMix, resolveMix, shuffle } = await import('./mix');

const tracks: Track[] = Array.from({ length: 6 }, (_, i) => ({
  id: `t${i}`,
  title: `Música ${i}`,
  artist: `Banda ${i}`,
  albumImageUrl: null,
}));

describe('shuffle', () => {
  it('mantém os mesmos elementos sem alterar o array original', () => {
    const original = [1, 2, 3, 4, 5];
    const result = shuffle(original);
    expect(original).toEqual([1, 2, 3, 4, 5]);
    expect([...result].sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('resolveMix', () => {
  beforeEach(() => {
    findPreviewMock.mockReset();
  });

  it('monta o mix com o tamanho pedido e informa o progresso', async () => {
    findPreviewMock.mockResolvedValue({ url: 'p.mp3', source: 'deezer', coverUrl: 'capa.jpg' });
    const progress = vi.fn();
    const mix = await resolveMix(tracks, 3, progress);
    expect(mix).toHaveLength(3);
    expect(new Set(mix.map((t) => t.id)).size).toBe(3); // sem repetição
    expect(mix[0]).toMatchObject({ previewUrl: 'p.mp3', previewSource: 'deezer', albumImageUrl: 'capa.jpg' });
    expect(progress).toHaveBeenNthCalledWith(1, 0, 3);
    expect(progress).toHaveBeenLastCalledWith(3, 3);
  });

  it('substitui faixas sem preview por outras do sorteio', async () => {
    findPreviewMock.mockImplementation(async (t: Track) =>
      t.id === 't0' || t.id === 't1' ? null : { url: `${t.id}.mp3`, source: 'itunes', coverUrl: null },
    );
    const mix = await resolveMix(tracks, 4);
    expect(mix).toHaveLength(4);
    expect(mix.map((t) => t.id)).not.toContain('t0');
    expect(mix.map((t) => t.id)).not.toContain('t1');
  });

  it('limita o mix ao número de faixas disponíveis', async () => {
    findPreviewMock.mockResolvedValue({ url: 'p.mp3', source: 'deezer', coverUrl: null });
    expect(await resolveMix(tracks.slice(0, 2), 10)).toHaveLength(2);
  });

  it('tenta título e artista invertidos em listas importadas', async () => {
    findPreviewMock.mockImplementation(async (t: Track) =>
      t.title === 'Banda 0' ? { url: 'inv.mp3', source: 'deezer', coverUrl: null } : null,
    );
    const mix = await resolveMix([tracks[0]], 1, undefined, true);
    expect(mix).toHaveLength(1);
    expect(mix[0]).toMatchObject({ id: 't0', title: 'Música 0', previewUrl: 'inv.mp3' });
  });
});

describe('buildMix', () => {
  it('usa todas as faixas da playlist como universo de palpites', async () => {
    fetchPlaylistTracksMock.mockResolvedValue(tracks);
    findPreviewMock.mockResolvedValue({ url: 'p.mp3', source: 'deezer', coverUrl: null });
    const result = await buildMix('playlist123', 2);
    expect(fetchPlaylistTracksMock).toHaveBeenCalledWith('playlist123');
    expect(result.allTracks).toHaveLength(6);
    expect(result.mix).toHaveLength(2);
  });
});
