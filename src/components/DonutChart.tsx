interface Segment {
  label: string;
  value: number;
  color: string;
}

/**
 * 3領域ドーナツ(第5幕「ふたりの支え方のかたち」)。
 * セグメント間は紙面色のギャップで区切る。数値ラベルは凡例側(テキスト色)に置く。
 */
export function DonutChart({ segments }: { segments: Segment[] }) {
  const visible = segments.filter((s) => s.value > 0.001);
  const total = visible.reduce((sum, s) => sum + s.value, 0);
  if (total <= 0) return null;

  const size = 200;
  const r = 70;
  const cx = size / 2;
  const cy = size / 2;
  const strokeW = 30;
  const c = 2 * Math.PI * r;
  const gap = visible.length > 1 ? 3 : 0;

  let offset = -0.25 * c; // 12時から開始
  const arcs = visible.map((s) => {
    const len = (s.value / total) * c;
    const arc = { ...s, dash: Math.max(len - gap, 1), start: offset + gap / 2 };
    offset += len;
    return arc;
  });

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="ふたりの支え方の割合">
        {arcs.map((a) => (
          <circle
            key={a.label}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={a.color}
            strokeWidth={strokeW}
            strokeDasharray={`${a.dash} ${c - a.dash}`}
            strokeDashoffset={-a.start}
          />
        ))}
        <text
          x={cx}
          y={cy - 4}
          textAnchor="middle"
          className="fill-ink-soft"
          style={{ fontSize: 12, fontWeight: 700 }}
        >
          ふたりの
        </text>
        <text
          x={cx}
          y={cy + 14}
          textAnchor="middle"
          className="fill-ink-soft"
          style={{ fontSize: 12, fontWeight: 700 }}
        >
          かたち
        </text>
      </svg>

      <table className="mt-2 w-full max-w-xs">
        <tbody>
          {visible.map((s) => (
            <tr key={s.label} className="border-b border-line last:border-0">
              <td className="py-2">
                <span className="flex items-center gap-2 text-sm font-bold">
                  <span className="h-3 w-3 rounded-sm" style={{ background: s.color }} />
                  {s.label}
                </span>
              </td>
              <td className="py-2 text-right text-sm font-bold">
                {Math.round((s.value / total) * 100)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
