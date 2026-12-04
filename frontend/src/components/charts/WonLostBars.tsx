import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { MonthFigure } from '../../api/types';
import { formatMoney, formatShortMoney } from '../../lib/money';
import { monthLabel } from './months';

/** Colors come from tokens through the classes styled in global.css (`.won-lost`). */
const TICK = { className: 'axis-tick', fontFamily: 'JetBrains Mono', fontSize: 11 };

function TooltipBox({ active, payload }: { active?: boolean; payload?: { payload: MonthFigure }[] }) {
  if (!active || !payload?.length) return null;
  const m = payload[0].payload;
  return (
    <div className="chart-tip light">
      <div className="tip-title">{monthLabel(m.month, true)}</div>
      <div className="num">
        <i className="dot" style={{ background: 'var(--sea-green)' }} /> Won {formatMoney(m.revenue_won)}
      </div>
      <div className="num">
        <i className="dot" style={{ background: 'var(--neutral)' }} /> Lost {formatMoney(m.value_lost)}
      </div>
    </div>
  );
}

/** Value won and lost per month, side by side (R8.3). */
export default function WonLostBars({ months }: { months: MonthFigure[] }) {
  return (
    <ResponsiveContainer className="won-lost" width="100%" height={300} minWidth={200}>
      <BarChart data={months} margin={{ top: 10, right: 4, bottom: 0, left: 0 }} barGap={3} barCategoryGap="22%">
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickFormatter={(m: string) => monthLabel(m)}
          tick={TICK}
          axisLine={false}
          tickLine={false}
          interval={0}
        />
        <YAxis
          tickFormatter={(v: number) => formatShortMoney(v)}
          tick={TICK}
          axisLine={false}
          tickLine={false}
          width={52}
        />
        <Tooltip content={<TooltipBox />} cursor={{ className: 'chart-cursor' }} />
        <Bar dataKey="revenue_won" name="Won" className="bar-won" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        <Bar dataKey="value_lost" name="Lost" className="bar-lost" radius={[4, 4, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}
