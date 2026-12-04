import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { MonthFigure } from '../../api/types';
import { formatMoney, formatShortMoney } from '../../lib/money';
import { monthLabel } from './months';

export type LineMode = 'revenue' | 'deals';

/** Colors come from tokens through the classes styled in global.css (`.revenue-line`). */
const TICK = { className: 'axis-tick', fontFamily: 'JetBrains Mono', fontSize: 11 };

function TooltipBox({
  active,
  payload,
  mode,
}: {
  active?: boolean;
  payload?: { payload: MonthFigure }[];
  mode: LineMode;
}) {
  if (!active || !payload?.length) return null;
  const m = payload[0].payload;
  return (
    <div className="chart-tip">
      <div className="tip-title">{monthLabel(m.month, true)}</div>
      {mode === 'revenue' ? (
        <div className="num">{formatMoney(m.revenue_won)} won</div>
      ) : (
        <div className="num">
          {m.deals_won} {m.deals_won === 1 ? 'deal' : 'deals'} won
        </div>
      )}
    </div>
  );
}

/** Revenue won (or deals won) per month, on the Midnight panel (R8.2). */
export default function RevenueLine({ months, mode }: { months: MonthFigure[]; mode: LineMode }) {
  const key = mode === 'revenue' ? 'revenue_won' : 'deals_won';
  return (
    <ResponsiveContainer className="revenue-line" width="100%" height={250} minWidth={200}>
      <AreaChart data={months} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="revenue-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopOpacity={0.35} />
            <stop offset="100%" stopOpacity={0} />
          </linearGradient>
        </defs>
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
          tickFormatter={(v: number) => (mode === 'revenue' ? formatShortMoney(v) : String(v))}
          tick={TICK}
          axisLine={false}
          tickLine={false}
          width={56}
          allowDecimals={false}
        />
        <Tooltip content={<TooltipBox mode={mode} />} cursor={{ className: 'chart-cursor' }} />
        <Area
          type="monotone"
          dataKey={key}
          strokeWidth={2.5}
          fill="url(#revenue-fade)"
          dot={{ className: 'line-dot', r: 3.5, strokeWidth: 2 }}
          activeDot={{ className: 'line-active-dot', r: 5, strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
