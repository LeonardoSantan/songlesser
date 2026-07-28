import { useState } from 'react';
import { parseImportText } from '../game/importText';
import { importedListSource, type GameSource } from '../game/sources';
import { MixSizeSelect } from './MixSizeSelect';

interface Props {
  onPlay: (source: GameSource) => void;
  onBack: () => void;
}

export function ImportList({ onPlay, onBack }: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const parsed = parseImportText(text);

  function submit() {
    if (parsed.length < 2) {
      setError('Preciso de pelo menos 2 músicas para montar um mix.');
      return;
    }
    onPlay(importedListSource(parsed));
  }

  return (
    <div className="picker">
      <h2>📋 Importar lista de músicas</h2>
      <p className="muted">
        Traga a <em>ideia</em> da sua playlist do Spotify sem depender da API dele: cole uma música
        por linha no formato <strong>Artista - Música</strong>, ou o CSV gerado por conversores como{' '}
        <a href="https://www.tunemymusic.com" target="_blank" rel="noreferrer">TuneMyMusic</a>,{' '}
        <a href="https://soundiiz.com" target="_blank" rel="noreferrer">Soundiiz</a> ou{' '}
        <a href="https://exportify.net" target="_blank" rel="noreferrer">Exportify</a>. O app acha o
        áudio correspondente na Deezer/iTunes.
      </p>
      <MixSizeSelect />
      <textarea
        value={text}
        rows={10}
        placeholder={'Queen - Bohemian Rhapsody\nLegião Urbana - Tempo Perdido\nDaft Punk - Get Lucky'}
        onChange={(e) => {
          setText(e.target.value);
          setError(null);
        }}
      />
      <div className="link-row" style={{ marginTop: '0.6rem' }}>
        <span className="muted" style={{ flex: 1, alignSelf: 'center' }}>
          {parsed.length > 0 ? `${parsed.length} músicas reconhecidas` : ''}
        </span>
        <button className="primary" onClick={submit} disabled={parsed.length < 2}>
          ▶ Jogar
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      <p>
        <button className="ghost" onClick={onBack}>
          ← Voltar
        </button>
      </p>
    </div>
  );
}
