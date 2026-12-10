import { describe, expect, it } from 'vitest';
import { parsePlaylistId, parseTokenResponse, spotifyApiUrl } from './spotify';

describe('parseTokenResponse', () => {
  it('aceita uma resposta válida e calcula a expiração com folga de 60s', () => {
    const before = Date.now();
    const t = parseTokenResponse({ access_token: 'abc.DEF-123', refresh_token: 'r_1', expires_in: 3600 }, '');
    expect(t.accessToken).toBe('abc.DEF-123');
    expect(t.refreshToken).toBe('r_1');
    expect(t.expiresAt).toBeGreaterThanOrEqual(before + 3540 * 1000);
  });

  it('mantém o refresh token atual quando o Spotify não envia outro', () => {
    expect(parseTokenResponse({ access_token: 'a', expires_in: 10 }, 'atual').refreshToken).toBe('atual');
  });

  it.each([
    [null],
    [{ expires_in: 3600 }],
    [{ access_token: '<script>', expires_in: 3600 }],
    [{ access_token: 'a', refresh_token: 42, expires_in: 3600 }],
    [{ access_token: 'a', expires_in: '3600' }],
    [{ access_token: 'a', expires_in: -1 }],
  ])('rejeita resposta malformada %j', (data) => {
    expect(() => parseTokenResponse(data, '')).toThrow(/inválida/);
  });
});

describe('parsePlaylistId', () => {
  it.each([
    ['https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=x', '37i9dQZF1DXcBWIGoYBM5M'],
    ['spotify:playlist:37i9dQZF1DXcBWIGoYBM5M', '37i9dQZF1DXcBWIGoYBM5M'],
    ['37i9dQZF1DXcBWIGoYBM5M', '37i9dQZF1DXcBWIGoYBM5M'],
    ['https://deezer.com/playlist/1', null],
  ])('%s => %s', (input, expected) => {
    expect(parsePlaylistId(input)).toBe(expected);
  });
});

describe('spotifyApiUrl', () => {
  it('monta URLs relativas na API oficial', () => {
    expect(spotifyApiUrl('/me/playlists?limit=50')).toBe('https://api.spotify.com/v1/me/playlists?limit=50');
  });

  it('aceita o link de paginação da própria API', () => {
    const next = 'https://api.spotify.com/v1/playlists/abc/items?offset=100';
    expect(spotifyApiUrl(next)).toBe(next);
  });

  it.each(['https://evil.example/v1/me', 'http://api.spotify.com/v1/me', 'https://api.spotify.com/other'])(
    'bloqueia %s',
    (url) => {
      expect(() => spotifyApiUrl(url)).toThrow(/bloqueada/);
    },
  );
});
