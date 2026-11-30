import { formatShortMoney } from '../../lib/money';
import { STAGE_COLOR, type Stage } from '../../lib/stages';

/** A bar split by the open value in each stage, labelled with stage and value (R7.4, R8.5). */
export default function StageSplitBar({ parts }: { parts: { stage: Stage; value: number }[] }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  return (
    <div
      className="split"
      role="img"
      aria-label={`Open value by stage: ${parts.map((p) => `${p.stage} ${formatShortMoney(p.value)}`).join(', ')}`}
    >
      {parts.map((p) => (
        <div key={p.stage} style={{ flex: total ? Math.max(p.value, total * 0.06) : 1 }}>
          <div className="sb" style={{ background: STAGE_COLOR[p.stage].fill }} />
          <div className="sc">
            <b>{p.stage}</b>
            {formatShortMoney(p.value)}
          </div>
        </div>
      ))}
    </div>
  );
}
