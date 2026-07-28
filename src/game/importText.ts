import type { Track } from '../api/spotify';

/**
 * Aceita dois formatos:
 * - uma música por linha: "Artista - Título" (ou só o título);
 * - CSV exportado do Spotify (Exportify/TuneMyMusic/Soundiiz), detectado pelo
 *   cabeçalho com colunas de faixa/artista.
 */
export function parseImportText(text: string): Track[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const looksCsv =
    header.length >= 2 && header.some((h) => h.includes('artist')) &&
    header.some((h) => !h.includes('artist') && (h.includes('track') || h.includes('song') || h.includes('title') || h.includes('name')));
  if (looksCsv) return parseCsv(lines, header);

  return lines.map((line, i) => {
    const sep = line.indexOf(' - ');
    return {
      id: `imp-${i}`,
      title: sep >= 0 ? line.slice(sep + 3).trim() : line,
      artist: sep >= 0 ? line.slice(0, sep).trim() : '',
      albumImageUrl: null,
    };
  });
}

function parseCsv(lines: string[], header: string[]): Track[] {
  const titleIdx = header.findIndex(
    (h) => !h.includes('artist') && (h.includes('track') || h.includes('song') || h.includes('title') || h.includes('name')),
  );
  const artistIdx = header.findIndex((h) => h.includes('artist'));
  return lines
    .slice(1)
    .map((line, i) => {
      const cols = splitCsvLine(line);
      return {
        id: `imp-${i}`,
        title: cols[titleIdx] ?? '',
        artist: artistIdx >= 0 ? (cols[artistIdx] ?? '') : '',
        albumImageUrl: null,
      };
    })
    .filter((t) => t.title);
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQuotes) {
      if (c === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      out.push(cur);
      cur = '';
    } else {
      cur += c;
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}
