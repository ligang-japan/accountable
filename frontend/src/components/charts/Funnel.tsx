import { formatMoney } from '../../lib/money';
import { STAGE_COLOR, type Stage } from '../../lib/stages';

export interface FunnelStep {
  stage: Stage;
  value: number;
}

const W = 650;
const SEG_H = 58;
const GAP = 6;
const TOP = 22;
const CX = 300;
const MAX_W = 390;
const MIN_SHARE = 0.16; // keep tiny segments wide enough to read

/** Share of the previous stage's value that moved on, as a whole percent. */
export function movedOn(steps: FunnelStep[]): (number | null)[] {
  return steps.map((s, i) =>
    i === 0 ? null : steps[i - 1].value ? Math.round((100 * s.value) / steps[i - 1].value) : 0,
  );
}

/**
 * The top-down funnel (R8.4): stage-colored segments from wide to narrow, each
 * as wide as the value that reached that stage, with curved sides, an open rim
 * at the top and a spout at the bottom. Drawn by hand; Recharts can't.
 */
export default function Funnel({ steps }: { steps: FunnelStep[] }) {
  const top = steps[0]?.value ?? 0;
  if (!top) {
    return (
      <div className="empty" style={{ padding: '60px 0' }}>
        <p>No deals have entered the pipeline yet.</p>
      </div>
    );
  }
  const width = (v: number) => MAX_W * Math.max(v / top, MIN_SHARE);
  const shares = movedOn(steps);
  const H = TOP + steps.length * (SEG_H + GAP) + 6;
  return (
    <svg
      className="funnel"
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      role="img"
      aria-label={`Sales funnel: ${steps.map((s) => `${s.stage} ${formatMoney(s.value)}`).join(', ')}`}
    >
      {steps.map((step, i) => {
        const y = TOP + i * (SEG_H + GAP);
        const y2 = y + SEG_H;
        const m = y + SEG_H / 2;
        const wt = width(step.value);
        const wb = i < steps.length - 1 ? width(steps[i + 1].value) : wt * 0.7;
        const L = CX - wt / 2;
        const R = CX + wt / 2;
        const bl = CX - wb / 2;
        const br = CX + wb / 2;
        const ry = 7;
        const color = STAGE_COLOR[step.stage].fill;
        const darkFill = step.stage === 'Won' || step.stage === 'Negotiation';
        const share = shares[i];
        const d = `M${L},${y} A${wt / 2},${ry} 0 0 0 ${R},${y} C${R},${m} ${br},${m} ${br},${y2} A${wb / 2},${(ry * wb) / wt} 0 0 1 ${bl},${y2} C${bl},${m} ${L},${m} ${L},${y} Z`;
        return (
          <g key={step.stage} data-testid="funnel-segment" data-stage={step.stage} data-width={wt.toFixed(2)}>
            <path d={d} style={{ fill: color }} />
            {i === 0 && (
              <>
                <ellipse cx={CX} cy={y} rx={wt / 2} ry={ry} style={{ fill: color }} />
                <ellipse cx={CX} cy={y} rx={wt / 2 - 3} ry={ry - 2} className="funnel-rim" opacity={0.22} />
              </>
            )}
            <text x={CX} y={m + 6} textAnchor="middle" className={`funnel-value${darkFill ? ' on-dark-fill' : ''}`}>
              {formatMoney(step.value)}
            </text>
            <text x={CX - MAX_W / 2 - 22} y={m + 5} textAnchor="end" className="funnel-stage">
              {step.stage}
            </text>
            {share !== null && (
              <g data-testid="funnel-moved-on">
                <line
                  x1={CX + wt / 2 + 6}
                  x2={CX + MAX_W / 2 + 22}
                  y1={y - GAP / 2}
                  y2={y - GAP / 2}
                  className="funnel-guide"
                  strokeDasharray="2 3"
                />
                <rect
                  x={CX + MAX_W / 2 + 26}
                  y={y - GAP / 2 - 11}
                  width={104}
                  height={22}
                  rx={11}
                  className="funnel-chip-bg"
                />
                <text x={CX + MAX_W / 2 + 78} y={y - GAP / 2 + 4} textAnchor="middle" className="funnel-chip">
                  {share}% <tspan className="funnel-chip-label">moved on</tspan>
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}
