import React, { useState } from 'react';

/**
 * 響應式 SVG 健康趨勢圖表：支援雙線（收縮壓/舒張壓）或單線（血糖）呈現與節點互動提示
 */
export default function VitalsChart({ data, mode = 'bp' }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data || data.length === 0) {
    return <p style={{ color: 'var(--text-muted)' }}>尚無量測數據可繪製圖表。</p>;
  }

  const width = 680;
  const height = 250;
  const pad = { top: 24, right: 24, bottom: 38, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const isBp = mode === 'bp';
  const yMin = isBp ? 55 : 65;
  const yMax = isBp ? 175 : 185;
  const warnThreshold = isBp ? 140 : 126;

  const xPos = (idx) => {
    if (data.length === 1) return pad.left + plotW / 2;
    return pad.left + (idx / (data.length - 1)) * plotW;
  };

  const yPos = (val) => {
    const clamped = Math.max(yMin, Math.min(yMax, val));
    return pad.top + ((yMax - clamped) / (yMax - yMin)) * plotH;
  };

  const buildPath = (getter) =>
    data
      .map((item, idx) => `${idx === 0 ? 'M' : 'L'} ${xPos(idx).toFixed(1)} ${yPos(getter(item)).toFixed(1)}`)
      .join(' ');

  const yTicks = isBp ? [60, 90, 120, 140, 170] : [70, 100, 126, 150, 180];
  const activeIdx = hoveredIdx !== null ? hoveredIdx : data.length - 1;
  const activeItem = data[activeIdx];

  return (
    <div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.5rem',
          marginBottom: '0.75rem',
        }}
      >
        <div className="tag-list">
          {isBp ? (
            <>
              <span className="tag" style={{ borderColor: 'var(--chart-sys)', color: 'var(--chart-sys)' }}>
                ● 收縮壓 (mmHg)
              </span>
              <span className="tag" style={{ borderColor: 'var(--chart-dia)', color: 'var(--chart-dia)' }}>
                ◆ 舒張壓 (mmHg)
              </span>
              <span className="tag" style={{ borderColor: 'var(--chart-warn)', color: 'var(--chart-warn)' }}>
                --- 警戒線 140
              </span>
            </>
          ) : (
            <>
              <span className="tag" style={{ borderColor: 'var(--chart-glucose)', color: 'var(--chart-glucose)' }}>
                ● 血糖值 (mg/dL)
              </span>
              <span className="tag" style={{ borderColor: 'var(--chart-warn)', color: 'var(--chart-warn)' }}>
                --- 空腹注意線 126
              </span>
            </>
          )}
        </div>
        {activeItem && (
          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {activeItem.label}：
            {isBp
              ? ` ${activeItem.systolic}/${activeItem.diastolic} mmHg（脈搏 ${activeItem.pulse}）`
              : ` ${activeItem.glucose} mg/dL（${activeItem.glucoseType}）`}
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={isBp ? '血壓趨勢折線圖' : '血糖趨勢折線圖'}
        style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
      >
        {/* 水平格線與刻度 */}
        {yTicks.map((tick) => {
          const y = yPos(tick);
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="var(--border-color)"
                strokeDasharray="3 4"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="12"
                fill="var(--text-muted)"
                fontWeight="600"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* 警示參考線 */}
        <line
          x1={pad.left}
          x2={width - pad.right}
          y1={yPos(warnThreshold)}
          y2={yPos(warnThreshold)}
          stroke="var(--chart-warn)"
          strokeWidth="1.8"
          strokeDasharray="6 4"
        />

        {/* 折線（舒張壓使用虛線區分，兼顧色覺障礙識別） */}
        {isBp ? (
          <>
            <path d={buildPath((d) => d.systolic)} fill="none" stroke="var(--chart-sys)" strokeWidth="3.2" strokeLinecap="round" />
            <path
              d={buildPath((d) => d.diastolic)}
              fill="none"
              stroke="var(--chart-dia)"
              strokeWidth="3.2"
              strokeDasharray="7 4"
              strokeLinecap="round"
            />
          </>
        ) : (
          <path d={buildPath((d) => d.glucose)} fill="none" stroke="var(--chart-glucose)" strokeWidth="3.2" strokeLinecap="round" />
        )}

        {/* 節點與日期標籤 */}
        {data.map((item, idx) => {
          const cx = xPos(idx);
          const isSelected = idx === activeIdx;
          return (
            <g
              key={item.id}
              onMouseEnter={() => setHoveredIdx(idx)}
              onClick={() => setHoveredIdx(idx)}
              style={{ cursor: 'pointer' }}
            >
              {isSelected && (
                <line
                  x1={cx}
                  x2={cx}
                  y1={pad.top}
                  y2={height - pad.bottom}
                  stroke="var(--border-strong)"
                  strokeWidth="1"
                />
              )}

              {isBp ? (
                <>
                  <circle
                    cx={cx}
                    cy={yPos(item.systolic)}
                    r={isSelected ? 7 : 5}
                    fill={item.systolic >= 140 ? 'var(--chart-warn)' : 'var(--chart-sys)'}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <rect
                    x={cx - (isSelected ? 5.5 : 4)}
                    y={yPos(item.diastolic) - (isSelected ? 5.5 : 4)}
                    width={isSelected ? 11 : 8}
                    height={isSelected ? 11 : 8}
                    rx="2"
                    fill="var(--chart-dia)"
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                </>
              ) : (
                <circle
                  cx={cx}
                  cy={yPos(item.glucose)}
                  r={isSelected ? 7 : 5}
                  fill={item.glucose >= 126 ? 'var(--chart-warn)' : 'var(--chart-glucose)'}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              )}

              <text
                x={cx}
                y={height - 12}
                textAnchor="middle"
                fontSize="12"
                fontWeight={isSelected ? '800' : '500'}
                fill={isSelected ? 'var(--text-primary)' : 'var(--text-muted)'}
              >
                {item.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
