import React from 'react';

export const PILL_STYLE_OPTIONS = [
  { id: 'round-white', label: '白色圓形錠' },
  { id: 'octagon-white', label: '白色八角刻痕錠' },
  { id: 'oval-white', label: '白色橢圓長錠' },
  { id: 'round-pink', label: '粉紅圓形錠' },
  { id: 'round-yellow', label: '淡黃刻痕錠' },
  { id: 'oval-peach', label: '橘粉橢圓錠' },
  { id: 'oval-purple', label: '紫粉橢圓錠' },
  { id: 'round-tan', label: '杏色圓形錠' },
  { id: 'capsule-blue', label: '藍白膠囊' },
  { id: 'capsule-pink', label: '粉白膠囊' },
  { id: 'capsule-amber', label: '金黃保健錠／膠囊' },
];

export function inferPillAppearance(drugName = '') {
  const lower = String(drugName).toLowerCase();
  if (lower.includes('脈優') || lower.includes('norvasc') || lower.includes('amlodipine')) return 'octagon-white';
  if (lower.includes('庫魯化') || lower.includes('glucophage') || lower.includes('metformin')) return 'oval-white';
  if (lower.includes('得安穩') || lower.includes('diovan') || lower.includes('valsartan')) return 'oval-peach';
  if (lower.includes('康肯') || lower.includes('concor') || lower.includes('bisoprolol')) return 'round-yellow';
  if (lower.includes('佳糖維') || lower.includes('januvia') || lower.includes('sitagliptin')) return 'round-tan';
  if (lower.includes('恩排糖') || lower.includes('jardiance') || lower.includes('empagliflozin')) return 'round-yellow';
  if (lower.includes('冠脂妥') || lower.includes('crestor') || lower.includes('rosuvastatin')) return 'round-pink';
  if (lower.includes('保栓通') || lower.includes('plavix') || lower.includes('clopidogrel')) return 'round-pink';
  if (lower.includes('伯基') || lower.includes('bokey') || lower.includes('aspirin') || lower.includes('阿斯匹靈')) return 'capsule-blue';
  if (lower.includes('耐適恩') || lower.includes('nexium') || lower.includes('esomeprazole') || lower.includes('胃藥')) return 'oval-purple';
  if (lower.includes('維生素') || lower.includes('鈣') || lower.includes('魚油') || lower.includes('葉黃素')) return 'capsule-amber';
  if (lower.includes('立普妥') || lower.includes('lipitor') || lower.includes('普拿疼') || lower.includes('安眠')) return 'oval-white';
  if (lower.includes('高血壓') || lower.includes('降壓')) return 'octagon-white';
  if (lower.includes('血糖') || lower.includes('糖尿')) return 'oval-white';
  if (lower.includes('心臟') || lower.includes('粉')) return 'round-pink';
  if (lower.includes('黃')) return 'round-yellow';
  if (lower.includes('藍')) return 'capsule-blue';
  if (lower.includes('膠囊') || lower.includes('保膝')) return 'capsule-pink';
  return 'round-white';
}

const COLOR_MAP = {
  'round-white': { fill: '#ffffff', shade: '#e2e8f0', stroke: '#64748b', type: 'round', score: true },
  'octagon-white': { fill: '#ffffff', shade: '#e2e8f0', stroke: '#475569', type: 'octagon', score: true },
  'oval-white': { fill: '#ffffff', shade: '#e2e8f0', stroke: '#64748b', type: 'oval', score: true },
  'round-pink': { fill: '#f9a8d4', shade: '#f472b6', stroke: '#be185d', type: 'round', score: false },
  'round-yellow': { fill: '#fde68a', shade: '#fcd34d', stroke: '#b45309', type: 'round', score: true },
  'oval-peach': { fill: '#fdba74', shade: '#fb923c', stroke: '#c2410c', type: 'oval', score: false },
  'oval-purple': { fill: '#d8b4fe', shade: '#c084fc', stroke: '#7e22ce', type: 'oval', score: false },
  'round-tan': { fill: '#e7c6a5', shade: '#d4a373', stroke: '#7c4a2d', type: 'round', score: false },
  'capsule-blue': { fillA: '#38bdf8', fillB: '#ffffff', stroke: '#0369a1', type: 'capsule' },
  'capsule-pink': { fillA: '#f472b6', fillB: '#fff1f2', stroke: '#be185d', type: 'capsule' },
  'capsule-amber': { fillA: '#f59e0b', fillB: '#fef3c7', stroke: '#b45309', type: 'capsule' },
};

/**
 * 藥物外觀視覺小圖片：協助長輩依形狀與顏色一眼辨識該吃的藥物
 */
export default function PillGraphic({ name, appearance, size = 48 }) {
  const styleKey = appearance || inferPillAppearance(name);
  const spec = COLOR_MAP[styleKey] || COLOR_MAP['round-white'];

  return (
    <div
      className="pill-thumb"
      style={{ width: `${size}px`, height: `${size}px` }}
      title={`${name || '藥物'} 外觀示意`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" width={size - 8} height={size - 8}>
        {spec.type === 'round' && (
          <g>
            <circle cx="24" cy="25" r="15" fill={spec.shade} />
            <circle cx="24" cy="23" r="15" fill={spec.fill} stroke={spec.stroke} strokeWidth="2.2" />
            {spec.score && (
              <line x1="12" y1="23" x2="36" y2="23" stroke={spec.stroke} strokeWidth="1.8" strokeLinecap="round" />
            )}
          </g>
        )}

        {spec.type === 'octagon' && (
          <g>
            <polygon
              points="17,10 31,10 39,18 39,31 31,39 17,39 9,31 9,18"
              fill={spec.shade}
              transform="translate(0, 2)"
            />
            <polygon
              points="17,9 31,9 39,17 39,30 31,38 17,38 9,30 9,17"
              fill={spec.fill}
              stroke={spec.stroke}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <line x1="13" y1="23.5" x2="35" y2="23.5" stroke={spec.stroke} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        )}

        {spec.type === 'oval' && (
          <g transform="rotate(-18 24 24)">
            <rect x="7" y="16" width="34" height="18" rx="9" fill={spec.shade} transform="translate(0, 2)" />
            <rect x="7" y="15" width="34" height="18" rx="9" fill={spec.fill} stroke={spec.stroke} strokeWidth="2.2" />
            {spec.score && (
              <line x1="24" y1="16" x2="24" y2="32" stroke={spec.stroke} strokeWidth="1.8" strokeLinecap="round" />
            )}
          </g>
        )}

        {spec.type === 'capsule' && (
          <g transform="rotate(-25 24 24)">
            <rect x="7" y="16" width="34" height="16" rx="8" fill={spec.fillB} stroke={spec.stroke} strokeWidth="2.2" />
            <path
              d="M 24 16 L 15 16 A 8 8 0 0 0 15 32 L 24 32 Z"
              fill={spec.fillA}
              stroke={spec.stroke}
              strokeWidth="2.2"
            />
            <line x1="12" y1="20" x2="19" y2="20" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
          </g>
        )}
      </svg>
    </div>
  );
}
