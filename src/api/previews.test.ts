import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Track } from './spotify';

const jsonpMock = vi.fn();
vi.mock('./deezer', () => ({ jsonp: (url: string) => jsonpMock(url) }));

const { findPreview, normalize } = await import('./previews');

const track = (title: string, artist: string): Track => ({ id: 't', title, artist, albumImageUrl: null });

describe('normalize', () => {
  it.each([
    ['Tempo Perdido', 'tempo perdido'],
    ['Coração Selvagem', 'coracao selvagem'],
    ['Hey Jude - Remastered 2015', 'hey jude'],
    ['Song (Live at Wembley)', 'song'],
    ['Song [Deluxe]', 'song'],
    ['Música feat. Fulano', 'musica'],
    ['  Rock   &   Roll!! ', 'rock roll'],
  ])('"%s" => "%s"', (input, expected) => {
    expect(normalize(input)).toBe(expected);
  });
});

describe('findPreview', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    jsonpMock.mockReset();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('usa o preview da Deezer quando título e artista batem', async () => {
    jsonpMock.mockResolvedValueOnce({
      data: [
        { title: 'Outra', preview: 'x.mp3', artist: { name: 'Queen' } },
        { title: 'Bohemian Rhapsody (Remastered)', preview: 'dz.mp3', artist: { name: 'Queen' }, album: { cover_medium: 'c.jpg' } },
      ],
    });
    await expect(findPreview(track('Bohemian Rhapsody', 'Queen'))).resolves.toEqual({
      url: 'dz.mp3',
      source: 'deezer',
      coverUrl: 'c.jpg',
    });
    expect(jsonpMock.mock.calls[0][0]).toContain('api.deezer.com/search');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('busca só pelo título quando não há artista', async () => {
    jsonpMock.mockResolvedValueOnce({ data: [{ title: 'Garota de Ipanema', preview: 'g.mp3', artist: { name: 'Tom Jobim' } }] });
    const preview = await findPreview(track('Garota de Ipanema', ''));
    expect(preview?.url).toBe('g.mp3');
    expect(jsonpMock).toHaveBeenCalledTimes(1);
  });

  it('cai para o iTunes quando a Deezer não encontra', async () => {
    jsonpMock.mockResolvedValue({ data: [] });
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        results: [{ trackName: 'Hey Jude', artistName: 'The Beatles', previewUrl: 'it.m4a', artworkUrl100: 'a.jpg' }],
      }),
    });
    await expect(findPreview(track('Hey Jude', 'The Beatles'))).resolves.toEqual({
      url: 'it.m4a',
      source: 'itunes',
      coverUrl: 'a.jpg',
    });
    expect(jsonpMock).toHaveBeenCalledTimes(2); // busca exata + busca livre
  });

  it('cai para o iTunes quando a Deezer falha', async () => {
    jsonpMock.mockRejectedValue(new Error('timeout'));
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ results: [{ trackName: 'Hey Jude', artistName: 'Beatles', previewUrl: 'it.m4a' }] }),
    });
    const preview = await findPreview(track('Hey Jude', 'The Beatles'));
    expect(preview).toEqual({ url: 'it.m4a', source: 'itunes', coverUrl: null });
  });

  it('rejeita resultados de outro artista', async () => {
    jsonpMock.mockResolvedValue({ data: [{ title: 'Yesterday', preview: 'y.mp3', artist: { name: 'Cover Band' } }] });
    fetchMock.mockResolvedValueOnce({ ok: false });
    await expect(findPreview(track('Yesterday', 'The Beatles'))).resolves.toBeNull();
  });

  it('retorna null quando as duas fontes falham', async () => {
    jsonpMock.mockRejectedValue(new Error('offline'));
    fetchMock.mockRejectedValue(new Error('offline'));
    await expect(findPreview(track('Qualquer', 'Banda'))).resolves.toBeNull();
  });
});
