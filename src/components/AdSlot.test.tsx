import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AdSlot } from './AdSlot';

describe('AdSlot', () => {
  it('marca o bloco como patrocinado e acessível', () => {
    const html = renderToStaticMarkup(<AdSlot placement="home" />);
    expect(html).toContain('aria-label="Espaço publicitário"');
    expect(html).toContain('data-placement="home"');
    expect(html).toContain('Patrocinado');
  });
});
