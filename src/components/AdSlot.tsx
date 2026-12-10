interface Props {
  /** Identifica a posição do anúncio (usado para métricas e segmentação no futuro). */
  placement: 'home' | 'result';
}

/**
 * Espaço reservado para anúncio ou conteúdo patrocinado.
 * A monetização ainda não está integrada: o bloco ocupa o lugar do anúncio
 * para validar layout e posicionamento sem atrapalhar o jogo.
 */
export function AdSlot({ placement }: Props) {
  return (
    <aside className="ad-slot" aria-label="Espaço publicitário" data-placement={placement}>
      <span className="ad-slot-tag">Patrocinado</span>
      <p>Anuncie aqui: seu show, festival ou lançamento para quem ama música.</p>
    </aside>
  );
}
