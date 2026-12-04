/** A deal's probability as a small ring in its stage color (R7.1); `color` is a CSS color such as a var(). */
export default function ProbabilityRing({ value, color, size = 36 }: { value: number; color: string; size?: number }) {
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;
  const filled = (Math.max(0, Math.min(100, value)) / 100) * c;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`${value}% probability`}
      style={{ flex: 'none' }}
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        style={{ fill: 'var(--panel)', stroke: 'var(--neutral-soft)' }}
        strokeWidth={3}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        style={{ stroke: color }}
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray={`${filled} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text
        x="50%"
        y="50%"
        dominantBaseline="central"
        textAnchor="middle"
        style={{ font: '600 9px var(--mono)', fill: 'var(--ink)' }}
      >
        {value}%
      </text>
    </svg>
  );
}
