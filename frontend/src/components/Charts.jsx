export function Donut({ segments, centerLabel = "Total" }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;

  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 140 140" className="donut" role="img" aria-label="Complaints by status">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--track)" strokeWidth="16" />
        {total > 0 &&
          segments.map((segment) => {
            if (segment.value === 0) return null;
            const length = (segment.value / total) * circumference;
            const circle = (
              <circle
                key={segment.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth="16"
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 70 70)"
              />
            );
            offset += length;
            return circle;
          })}
        <text x="70" y="68" textAnchor="middle" className="donut-total">
          {total}
        </text>
        <text x="70" y="86" textAnchor="middle" className="donut-caption">
          {centerLabel}
        </text>
      </svg>

      <ul className="legend">
        {segments.map((segment) => (
          <li key={segment.label}>
            <span className="legend-dot" style={{ background: segment.color }} />
            <span className="legend-label">{segment.label}</span>
            <strong>{segment.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BarList({ items, emptyText = "No data yet" }) {
  const max = Math.max(...items.map((item) => item.value), 0);

  if (max === 0) {
    return <p className="muted small">{emptyText}</p>;
  }

  return (
    <ul className="bar-list">
      {items.map((item) => (
        <li key={item.label}>
          <div className="bar-row">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </div>
          <div className="bar-track">
            <div
              className="bar-fill"
              style={{
                width: `${(item.value / max) * 100}%`,
                background: item.color || "var(--primary)",
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function TrendChart({ points }) {
  const width = 560;
  const height = 200;
  const padding = { top: 12, right: 8, bottom: 28, left: 28 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  const maxValue = Math.max(1, ...points.flatMap((p) => [p.created, p.resolved]));
  const step = Math.max(1, Math.ceil(maxValue / 4));
  const top = step * Math.ceil(maxValue / step);
  const ticks = [];
  for (let value = 0; value <= top; value += step) ticks.push(value);

  const groupWidth = innerWidth / points.length;
  const barWidth = Math.min(22, groupWidth / 3);

  const y = (value) => padding.top + innerHeight - (value / top) * innerHeight;

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="trend" role="img" aria-label="Complaints created and resolved over the last 7 days">
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={padding.left} x2={width - padding.right} y1={y(tick)} y2={y(tick)} stroke="var(--border)" strokeDasharray="3 4" />
            <text x={padding.left - 6} y={y(tick) + 4} textAnchor="end" className="axis">
              {tick}
            </text>
          </g>
        ))}

        {points.map((point, index) => {
          const center = padding.left + groupWidth * index + groupWidth / 2;
          const day = new Date(`${point.date}T00:00:00`).toLocaleDateString(undefined, {
            weekday: "short",
          });

          return (
            <g key={point.date}>
              <rect
                x={center - barWidth - 2}
                y={y(point.created)}
                width={barWidth}
                height={padding.top + innerHeight - y(point.created)}
                rx="4"
                fill="#6366f1"
              >
                <title>{`${point.date}: ${point.created} created`}</title>
              </rect>
              <rect
                x={center + 2}
                y={y(point.resolved)}
                width={barWidth}
                height={padding.top + innerHeight - y(point.resolved)}
                rx="4"
                fill="#22c55e"
              >
                <title>{`${point.date}: ${point.resolved} resolved`}</title>
              </rect>
              <text x={center} y={height - 8} textAnchor="middle" className="axis">
                {day}
              </text>
            </g>
          );
        })}
      </svg>

      <ul className="legend legend-inline">
        <li>
          <span className="legend-dot" style={{ background: "#6366f1" }} /> Created
        </li>
        <li>
          <span className="legend-dot" style={{ background: "#22c55e" }} /> Resolved
        </li>
      </ul>
    </div>
  );
}
