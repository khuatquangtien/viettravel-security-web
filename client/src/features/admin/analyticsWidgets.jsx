import React from 'react';

const STATUS_BADGE_MAP = {
  CONFIRMED: { label: 'Đã xác nhận', bg: '#dcfce7', color: '#15803d' },
  COMPLETED: { label: 'Hoàn thành', bg: '#dbeafe', color: '#1d4ed8' },
  PENDING: { label: 'Chờ duyệt', bg: '#fef3c7', color: '#b45309' },
  CANCELLED: { label: 'Đã hủy', bg: '#fee2e2', color: '#b91c1c' }
};

export const StatusPill = ({ status }) => {
  const cfg = STATUS_BADGE_MAP[status] || { label: status, bg: '#f1f5f9', color: '#475569' };
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: '999px',
        fontSize: '0.75rem',
        fontWeight: 600,
        backgroundColor: cfg.bg,
        color: cfg.color
      }}
    >
      {cfg.label}
    </span>
  );
};

export function exportRowsToCsv(rows, columns, filename) {
  const escapeCell = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerLine = columns.map((c) => escapeCell(c.label)).join(',');
  const dataLines = rows.map((row) =>
    columns.map((c) => escapeCell(typeof c.accessor === 'function' ? c.accessor(row) : row[c.key])).join(',')
  );

  // Prepend UTF-8 BOM so Excel opens Vietnamese text without garbled characters
  const csvContent = `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Seasonality Heatmap (Vùng miền x Tháng) using YlGnBu-inspired color scale
 */
export const SeasonalityHeatmap = ({ heatmap }) => {
  if (!heatmap || !heatmap.rows?.length || !heatmap.months?.length) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
        Không có dữ liệu mật độ mùa vụ cho bộ lọc hiện tại.
      </div>
    );
  }

  const maxCount = heatmap.maxCount || 1;
  const getCellStyle = (count) => {
    if (count === 0) {
      return { backgroundColor: '#f8fafc', color: '#94a3b8' };
    }
    const ratio = count / maxCount;
    if (ratio >= 0.75) return { backgroundColor: '#1e3a8a', color: '#ffffff' };
    if (ratio >= 0.5) return { backgroundColor: '#1d4ed8', color: '#ffffff' };
    if (ratio >= 0.3) return { backgroundColor: '#38bdf8', color: '#0f172a' };
    return { backgroundColor: '#bae6fd', color: '#0f172a' };
  };

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '4px', fontSize: '0.84rem' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', padding: '8px 10px', color: '#475569', fontWeight: 700, minWidth: '165px' }}>
              Vùng Miền \ Tháng
            </th>
            {heatmap.months.map((m) => (
              <th key={m.month} style={{ padding: '8px 6px', textAlign: 'center', color: '#475569', fontWeight: 600 }}>
                {m.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {heatmap.rows.map((row) => (
            <tr key={row.region}>
              <td style={{ padding: '10px', fontWeight: 700, color: '#0f172a', background: '#f8fafc', borderRadius: '6px' }}>
                {row.region}
              </td>
              {row.values.map((cell) => {
                const style = getCellStyle(cell.count);
                return (
                  <td
                    key={cell.month}
                    title={`${row.region} - Tháng ${cell.month}: ${cell.count} lượt khách`}
                    style={{
                      ...style,
                      textAlign: 'center',
                      padding: '10px 6px',
                      borderRadius: '6px',
                      fontWeight: cell.count > 0 ? 700 : 500,
                      transition: 'transform 0.15s ease'
                    }}
                  >
                    {cell.count}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.75rem', fontSize: '0.76rem', color: '#64748b' }}>
        <span>Thấp</span>
        {['#f8fafc', '#bae6fd', '#38bdf8', '#1d4ed8', '#1e3a8a'].map((c) => (
          <span key={c} style={{ width: 16, height: 12, borderRadius: 3, background: c, border: '1px solid #cbd5e1', display: 'inline-block' }} />
        ))}
        <span>Cao ({maxCount} lượt)</span>
      </div>
    </div>
  );
};

/**
 * SVG Boxplot comparing tour price distribution (Min, Q1, Median, Q3, Max) by Region
 */
export const RegionPriceBoxplot = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
        Chưa có dữ liệu phân bố giá theo vùng.
      </div>
    );
  }

  const allMin = Math.min(...data.map((d) => d.min));
  const allMax = Math.max(...data.map((d) => d.max));
  const domainMin = Math.max(0, Math.floor((allMin - 0.3) * 2) / 2);
  const domainMax = Math.ceil((allMax + 0.3) * 2) / 2 || 5;
  const range = domainMax - domainMin || 1;

  const width = 760;
  const height = 270;
  const pad = { top: 20, right: 24, bottom: 42, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const yPos = (val) => pad.top + plotH - ((val - domainMin) / range) * plotH;
  const ticks = 5;
  const tickValues = Array.from({ length: ticks + 1 }, (_, i) => domainMin + (range / ticks) * i);
  const regionColors = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6'];
  const colW = plotW / data.length;

  return (
    <div>
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', maxHeight: '290px', display: 'block' }}>
          {/* Horizontal grid lines */}
          {tickValues.map((tv, idx) => {
            const y = yPos(tv);
            return (
              <g key={idx}>
                <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748b">
                  {tv.toFixed(1)}M
                </text>
              </g>
            );
          })}

          {/* Boxplots per region */}
          {data.map((item, idx) => {
            const cx = pad.left + colW * idx + colW / 2;
            const boxW = Math.min(72, colW * 0.48);
            const color = regionColors[idx % regionColors.length];
            const yMin = yPos(item.min);
            const yQ1 = yPos(item.q1);
            const yMed = yPos(item.median);
            const yQ3 = yPos(item.q3);
            const yMax = yPos(item.max);
            const boxHeight = Math.max(4, yQ1 - yQ3);

            return (
              <g key={item.region}>
                {/* Whisker line min -> max */}
                <line x1={cx} y1={yMax} x2={cx} y2={yMin} stroke="#475569" strokeWidth="2" />
                {/* Top & bottom caps */}
                <line x1={cx - boxW * 0.35} y1={yMax} x2={cx + boxW * 0.35} y2={yMax} stroke="#475569" strokeWidth="2" />
                <line x1={cx - boxW * 0.35} y1={yMin} x2={cx + boxW * 0.35} y2={yMin} stroke="#475569" strokeWidth="2" />
                {/* IQR Box (Q1 to Q3) */}
                <rect
                  x={cx - boxW / 2}
                  y={yQ3}
                  width={boxW}
                  height={boxHeight}
                  rx="4"
                  fill={color}
                  fillOpacity="0.28"
                  stroke={color}
                  strokeWidth="2.2"
                />
                {/* Median line */}
                <line
                  x1={cx - boxW / 2}
                  y1={yMed}
                  x2={cx + boxW / 2}
                  y2={yMed}
                  stroke="#0f172a"
                  strokeWidth="2.8"
                />
                {/* Mean marker */}
                <circle cx={cx} cy={yPos(item.mean)} r="4" fill="#ef4444" stroke="#ffffff" strokeWidth="1.5" />
                {/* Label */}
                <text x={cx} y={height - 16} textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f172a">
                  {item.region}
                </text>
                <text x={cx} y={height - 2} textAnchor="middle" fontSize="10.5" fill="#64748b">
                  Med: {item.median}M • TB: {item.mean}M
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div style={{ display: 'flex', gap: '1.25rem', justifyContent: 'center', fontSize: '0.78rem', color: '#475569', marginTop: '0.25rem', flexWrap: 'wrap' }}>
        <span>━ Đậm: Trung vị (Median)</span>
        <span>▢ Hộp: Khoảng tứ phân vị (Q1–Q3)</span>
        <span style={{ color: '#ef4444', fontWeight: 600 }}>● Chấm đỏ: Trung bình (Mean)</span>
      </div>
    </div>
  );
};
