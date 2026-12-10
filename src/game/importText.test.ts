import { describe, expect, it } from 'vitest';
import { parseImportText } from './importText';

describe('parseImportText — uma música por linha', () => {
  it('separa "Artista - Título"', () => {
    const tracks = parseImportText('Legião Urbana - Tempo Perdido\nQueen - Bohemian Rhapsody');
    expect(tracks).toEqual([
      { id: 'imp-0', title: 'Tempo Perdido', artist: 'Legião Urbana', albumImageUrl: null },
      { id: 'imp-1', title: 'Bohemian Rhapsody', artist: 'Queen', albumImageUrl: null },
    ]);
  });

  it('aceita só o título e ignora linhas vazias', () => {
    const tracks = parseImportText('\n  Garota de Ipanema  \n\n');
    expect(tracks).toHaveLength(1);
    expect(tracks[0]).toMatchObject({ title: 'Garota de Ipanema', artist: '' });
  });

  it('mantém hífens que fazem parte do título', () => {
    const [t] = parseImportText('Artista - Música - Ao Vivo');
    expect(t.artist).toBe('Artista');
    expect(t.title).toBe('Música - Ao Vivo');
  });

  it('retorna lista vazia para texto vazio', () => {
    expect(parseImportText('   \n  ')).toEqual([]);
  });
});

describe('parseImportText — CSV exportado do Spotify', () => {
  it('detecta o cabeçalho e lê as colunas de faixa e artista', () => {
    const csv = ['Track Name,Artist Name(s),Album', 'Evidências,Chitãozinho & Xororó,Ao Vivo'].join('\n');
    expect(parseImportText(csv)).toEqual([
      { id: 'imp-0', title: 'Evidências', artist: 'Chitãozinho & Xororó', albumImageUrl: null },
    ]);
  });

  it('respeita campos entre aspas com vírgulas e aspas escapadas', () => {
    const csv = ['"Song","Artist"', '"Hello, Goodbye","The Beatles"', '"Say ""Hi""","Fulano, Ciclano"'].join('\r\n');
    const tracks = parseImportText(csv);
    expect(tracks.map((t) => t.title)).toEqual(['Hello, Goodbye', 'Say "Hi"']);
    expect(tracks[1].artist).toBe('Fulano, Ciclano');
  });

  it('descarta linhas sem título', () => {
    const csv = ['title,artist', ',Sem Título', 'Faixa,Banda'].join('\n');
    expect(parseImportText(csv).map((t) => t.title)).toEqual(['Faixa']);
  });
});
