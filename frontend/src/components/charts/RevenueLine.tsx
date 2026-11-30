import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { MonthFigure } from '../../api/types';
import { formatMoney, formatShortMoney } from '../../lib/money';
import { monthLabel } from './months';

export type LineMode = 'revenue' | 'deals';

const MIST = 'rgba(205,216,219,.7)';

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
    <ResponsiveContainer width="100%" height={250} minWidth={200}>
      <AreaChart data={months} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="revenue-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#06D6A0" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#06D6A0" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="rgba(205,216,219,.12)" />
        <XAxis
          dataKey="month"
          tickFormatter={(m: string) => monthLabel(m)}
          tick={{ fill: MIST, fontFamily: 'JetBrains Mono', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          interval={0}
        />
        <YAxis
          tickFormatter={(v: number) => (mode === 'revenue' ? formatShortMoney(v) : String(v))}
          tick={{ fill: MIST, fontFamily: 'JetBrains Mono', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          width={56}
          allowDecimals={false}
        />
        <Tooltip content={<TooltipBox mode={mode} />} cursor={{ stroke: 'rgba(205,216,219,.3)' }} />
        <Area
          type="monotone"
          dataKey={key}
          stroke="#06D6A0"
          strokeWidth={2.5}
          fill="url(#revenue-fade)"
          dot={{ r: 3.5, fill: '#073B4C', stroke: '#06D6A0', strokeWidth: 2 }}
          activeDot={{ r: 5, fill: '#06D6A0', stroke: '#073B4C', strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
