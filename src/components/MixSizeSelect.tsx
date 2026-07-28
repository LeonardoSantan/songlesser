import { useState } from 'react';
import { getMixSize, setMixSize } from '../storage/settings';

/** Seletor global de "músicas por mix", persistido em localStorage. */
export function MixSizeSelect() {
  const [size, setSize] = useState(getMixSize());
  return (
    <div className="mix-size-row">
      <label htmlFor="mix-size">Músicas por mix:</label>
      <select
        id="mix-size"
        value={size}
        onChange={(e) => {
          const n = Number(e.target.value);
          setMixSize(n);
          setSize(n);
        }}
      >
        {[3, 5, 10, 15, 20, 30].map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
      <span className="muted">(se a fonte tiver menos, usa o que der)</span>
    </div>
  );
}
