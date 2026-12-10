import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_MIX_SIZE, getDefaultPlaylist, getMixSize, setDefaultPlaylist, setMixSize } from './settings';

describe('configurações salvas no navegador', () => {
  beforeEach(() => localStorage.clear());

  it('usa 10 músicas por padrão', () => {
    expect(getMixSize()).toBe(DEFAULT_MIX_SIZE);
  });

  it('salva e recupera o tamanho do mix', () => {
    setMixSize(25);
    expect(getMixSize()).toBe(25);
  });

  it.each(['abc', '0', '-3', '2.5'])('ignora valor inválido "%s"', (value) => {
    localStorage.setItem('songlesser.mixSize', value);
    expect(getMixSize()).toBe(DEFAULT_MIX_SIZE);
  });

  it('salva, recupera e remove a playlist padrão', () => {
    expect(getDefaultPlaylist()).toBeNull();
    const playlist = { id: 'abc', name: 'Favoritas' } as never;
    setDefaultPlaylist(playlist);
    expect(getDefaultPlaylist()).toEqual(playlist);
    setDefaultPlaylist(null);
    expect(getDefaultPlaylist()).toBeNull();
  });
});
