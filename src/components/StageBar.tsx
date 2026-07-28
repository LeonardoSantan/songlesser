import { STAGE_SECONDS } from '../game/scoring';

export function StageBar({ stage }: { stage: number }) {
  return (
    <div className="stage-bar">
      {STAGE_SECONDS.map((s, i) => (
        <span
          key={s}
          className={`chip${i === stage ? ' active' : ''}${i < stage ? ' used' : ''}`}
        >
          {s}s
        </span>
      ))}
    </div>
  );
}
