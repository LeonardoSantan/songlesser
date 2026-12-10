import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchDeezerPlaylist, jsonp, parseDeezerPlaylistId, searchDeezerPlaylists, searchDeezerTracks } from './deezer';

/** Simula a resposta JSONP: chama o callback indicado na URL do <script>. */
function respondJsonp(responses: unknown[]) {
  const queue = [...responses];
  return vi.spyOn(document.head, 'appendChild').mockImplementation((node) => {
    const script = node as HTMLScriptElement;
    const cb = new URL(script.src).searchParams.get('callback')!;
    const body = queue.shift();
    queueMicrotask(() => (window as unknown as Record<string, (d: unknown) => void>)[cb](body));
    return node;
  });
}

afterEach(() => vi.useRealTimers());

describe('parseDeezerPlaylistId', () => {
  it.each([
    ['https://www.deezer.com/br/playlist/1234567?utm=x', '1234567'],
    ['deezer.com/playlist/9876543', '9876543'],
    ['  3155776842 ', '3155776842'],
    ['https://open.spotify.com/playlist/abc', null],
    ['123', null],
  ])('%s => %s', (input, expected) => {
    expect(parseDeezerPlaylistId(input)).toBe(expected);
  });
});

describe('jsonp', () => {
  it('resolve com os dados entregues ao callback e limpa o callback global', async () => {
    const spy = respondJsonp([{ ok: true }]);
    await expect(jsonp('https://api.deezer.com/x?q=1')).resolves.toEqual({ ok: true });
    const src = (spy.mock.calls[0][0] as HTMLScriptElement).src;
    expect(src).toContain('output=jsonp');
    const cb = new URL(src).searchParams.get('callback')!;
    expect((window as unknown as Record<string, unknown>)[cb]).toBeUndefined();
  });

  it('rejeita quando a Deezer não responde a tempo', async () => {
    vi.useFakeTimers();
    vi.spyOn(document.head, 'appendChild').mockImplementation((n) => n);
    const promise = jsonp('https://api.deezer.com/x', 100);
    vi.advanceTimersByTime(150);
    await expect(promise).rejects.toThrow(/não respondeu/);
  });

  it('rejeita quando o script falha ao carregar', async () => {
    vi.spyOn(document.head, 'appendChild').mockImplementation((node) => {
      queueMicrotask(() => (node as HTMLScriptElement).onerror?.(new Event('error')));
      return node;
    });
    await expect(jsonp('https://api.deezer.com/x')).rejects.toThrow(/Falha/);
  });
});

describe('buscas na Deezer', () => {
  it('converte playlists encontradas', async () => {
    respondJsonp([{ data: [{ id: 1, title: 'Rock BR', nb_tracks: 50, picture_medium: 'p.jpg', user: { name: 'Ana' } }] }]);
    await expect(searchDeezerPlaylists('rock')).resolves.toEqual([
      { id: '1', title: 'Rock BR', creator: 'Ana', imageUrl: 'p.jpg', tracksTotal: 50 },
    ]);
  });

  it('converte faixas encontradas', async () => {
    respondJsonp([{ data: [{ id: 7, title: 'Faixa', preview: 'f.mp3', artist: { name: 'Banda' } }] }]);
    await expect(searchDeezerTracks('faixa')).resolves.toEqual([
      { id: 'dz-7', title: 'Faixa', artist: 'Banda', albumImageUrl: null, previewUrl: 'f.mp3' },
    ]);
  });

  it('propaga erros da API', async () => {
    respondJsonp([{ error: { message: 'Quota' } }]);
    await expect(searchDeezerTracks('x')).rejects.toThrow('Quota');
  });

  it('carrega todas as páginas de uma playlist grande', async () => {
    const page = (start: number, n: number) =>
      Array.from({ length: n }, (_, i) => ({ id: start + i, title: `F${start + i}`, preview: 'p.mp3' }));
    respondJsonp([
      { id: 42, title: 'Grande', nb_tracks: 150, creator: { name: 'Leo' }, tracks: { data: page(0, 100) } },
      { data: page(100, 50) },
    ]);
    const { info, tracks } = await fetchDeezerPlaylist('https://www.deezer.com/playlist/4242424');
    expect(info).toMatchObject({ id: '42', title: 'Grande', creator: 'Leo', tracksTotal: 150 });
    expect(tracks).toHaveLength(150);
  });

  it('avisa quando a playlist não existe', async () => {
    respondJsonp([{ error: { message: 'no data' } }]);
    await expect(fetchDeezerPlaylist('1234567')).rejects.toThrow(/não encontrada/);
  });
});
