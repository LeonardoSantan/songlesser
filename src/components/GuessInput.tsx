import { useMemo, useState } from 'react';
import { normalize } from '../api/previews';
import type { Track } from '../api/spotify';

interface Props {
  tracks: Track[];
  onGuess: (selected: Track | null, text: string) => void;
}

export function GuessInput({ tracks, onGuess }: Props) {
  const [query, setQuery] = useState('');

  const suggestions = useMemo(() => {
    const q = normalize(query);
    if (!q) return [];
    return tracks.filter((t) => normalize(`${t.title} ${t.artist}`).includes(q)).slice(0, 8);
  }, [query, tracks]);

  function submit(track: Track | null) {
    const text = query.trim();
    if (!track && !text) return;
    onGuess(track, text);
    setQuery('');
  }

  return (
    <div className="guess">
      <input
        type="text"
        value={query}
        placeholder="Qual é a música? Digite para buscar…"
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit(suggestions.length === 1 ? suggestions[0] : null);
        }}
      />
      {suggestions.length > 0 && (
        <ul className="suggestions">
          {suggestions.map((t) => (
            <li key={t.id}>
              <button onClick={() => submit(t)}>
                {t.title} — <span className="muted">{t.artist}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
