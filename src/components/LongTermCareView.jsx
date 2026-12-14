import React, { useMemo, useState } from 'react';
import { Calculator, CheckSquare, Phone, ShieldCheck, Square } from 'lucide-react';

const ADL_QUESTIONS = [
  { id: 'eat', label: '進食吃飯', desc: '能否自己拿筷子／湯匙吃完一餐' },
  { id: 'dress', label: '穿脫衣物', desc: '能否自己扣釦子、穿褲子與鞋襪' },
  { id: 'bath', label: '洗澡沐浴', desc: '能否獨立進出浴室並安全完成洗澡' },
  { id: 'toilet', label: '如廁清潔', desc: '能否自己坐上馬桶並完成起身與清潔' },
  { id: 'transfer', label: '床椅移位', desc: '能否自己從床上坐起並移至椅子' },
  { id: 'walk', label: '平地行走', desc: '能否在室內平地穩定走動（含使用拐杖）' },
];

const ADL_LEVELS = [
  { value: 0, label: '完全獨立' },
  { value: 1, label: '需部分協助' },
  { value: 2, label: '需大量協助' },
];

// 衛福部長照 2.0 給付額度參考表（僅供模擬試算，實際以縣市照管中心評估為準）
const CMS_TABLE = {
  2: { care: 10020, respite: 32340, transport: 0 },
  3: { care: 15460, respite: 32340, transport: 0 },
  4: { care: 18580, respite: 32340, transport: 1680 },
  5: { care: 24100, respite: 32340, transport: 1680 },
  6: { care: 28070, respite: 32340, transport: 1680 },
  7: { care: 32090, respite: 48510, transport: 1680 },
  8: { care: 36180, respite: 48510, transport: 1680 },
};

const INCOME_RATES = [
  { id: 'general', label: '一般戶（自負額 16%）', rate: 0.16 },
  { id: 'midlow', label: '中低收入戶（自負額 5%）', rate: 0.05 },
  { id: 'low', label: '低收入戶（政府全額補助 0%）', rate: 0 },
];

export const FALL_SAFETY_ITEMS = [
  { id: 'f1', title: '浴室地板已鋪設止滑墊或防滑貼條', tip: '潮濕地面是最常見的居家跌倒原因' },
  { id: 'f2', title: '馬桶旁與淋浴區皆已安裝穩固安全扶手', tip: '協助起身借力，減少姿勢性低血壓滑倒' },
  { id: 'f3', title: '床邊與往廁所走道設有感應小夜燈', tip: '半夜起床上廁所光線充足更安全' },
  { id: 'f4', title: '客廳與走道電線已收齊，無堆放雜物', tip: '保持至少 90 公分淨空動線' },
  { id: 'f5', title: '室內穿著合腳、鞋底有止滑紋的包覆拖鞋', tip: '避免穿過大或鞋底磨平的拖鞋' },
  { id: 'f6', title: '常用水杯、眼鏡與藥盒皆放在伸手可及處', tip: '避免長輩踩凳子拿高處物品' },
  { id: 'f7', title: '床鋪高度適中（坐床緣時雙腳可平踏地面）', tip: '起身前先坐床邊 30 秒再站立' },
  { id: 'f8', title: '手機或緊急聯絡電話隨時放在容易取得處', tip: '萬一滑倒可第一時間求救' },
];

export default function LongTermCareView({ fallChecks, onToggleFallCheck, onSpeakText }) {
  const [adlScores, setAdlScores] = useState({
    eat: 0,
    dress: 1,
    bath: 1,
    toilet: 0,
    transfer: 0,
    walk: 1,
  });
  const [incomeId, setIncomeId] = useState('general');

  const estimate = useMemo(() => {
    const totalPoints = Object.values(adlScores).reduce((sum, v) => sum + v, 0);
    // 0 分：尚未達失能等級；1-12 分對應 CMS 2-8 級模擬估算
    let cmsLevel = 0;
    if (totalPoints >= 1 && totalPoints <= 2) cmsLevel = 2;
    else if (totalPoints <= 4) cmsLevel = 3;
    else if (totalPoints <= 6) cmsLevel = 4;
    else if (totalPoints <= 8) cmsLevel = 5;
    else if (totalPoints <= 9) cmsLevel = 6;
    else if (totalPoints <= 10) cmsLevel = 7;
    else if (totalPoints >= 11) cmsLevel = 8;

    const income = INCOME_RATES.find((i) => i.id === incomeId) || INCOME_RATES[0];
    if (cmsLevel === 0) {
      return { cmsLevel: 0, income, care: 0, govCare: 0, selfPay: 0, respite: 0, transport: 0, assistive: 0 };
    }
    const row = CMS_TABLE[cmsLevel];
    const selfPay = Math.round(row.care * income.rate);
    const govCare = row.care - selfPay;
    return {
      cmsLevel,
      income,
      care: row.care,
      govCare,
      selfPay,
      respite: row.respite,
      transport: row.transport,
      assistive: 40000, // 每 3 年最高 40,000 元
    };
  }, [adlScores, incomeId]);

  const checkedCount = FALL_SAFETY_ITEMS.filter((item) => fallChecks[item.id]).length;
  const safetyScore = Math.round((checkedCount / FALL_SAFETY_ITEMS.length) * 100);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* 長照 2.0 互動評估與補助試算 */}
      <section className="card">
        <div className="card-header">
          <h1 className="card-title">
            <Calculator size={24} color="var(--brand-primary)" />
            長照 2.0 互動評估與政府補助試算
          </h1>
          <a href="tel:1966" className="btn btn-primary">
            <Phone size={18} />
            直撥 1966 長照專線
          </a>
        </div>
        <p style={{ margin: '0 0 1rem', color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
          依長輩日常自理（ADL）狀況點選以下 6 項，系統將即時推估參考長照等級與每月補助金額（實際等級仍以各縣市照管中心到府評估為準）。
        </p>

        <div className="grid-2" style={{ marginBottom: '1rem' }}>
          {ADL_QUESTIONS.map((q) => (
            <div
              key={q.id}
              style={{
                padding: '0.9rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-page)',
                border: '1px solid var(--border-color)',
              }}
            >
              <div style={{ fontWeight: 800, marginBottom: '0.2rem' }}>{q.label}</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '0.55rem' }}>{q.desc}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {ADL_LEVELS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`pill-btn ${adlScores[q.id] === opt.value ? 'active' : ''}`}
                    style={{ border: '1px solid var(--border-strong)', background: adlScores[q.id] === opt.value ? undefined : 'var(--bg-surface)' }}
                    onClick={() => setAdlScores((prev) => ({ ...prev, [q.id]: opt.value }))}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* 身分別選擇 */}
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ fontWeight: 800, marginBottom: '0.45rem', fontSize: '0.94rem' }}>選擇家庭身分別（影響政府補助比例）：</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
            {INCOME_RATES.map((inc) => (
              <button
                key={inc.id}
                type="button"
                className={`btn ${incomeId === inc.id ? 'btn-primary' : 'btn-secondary'}`}
                style={{ minHeight: '42px', padding: '0.4rem 0.9rem', fontSize: '0.88rem' }}
                onClick={() => setIncomeId(inc.id)}
              >
                {inc.label}
              </button>
            ))}
          </div>
        </div>

        {/* 試算結果卡片 */}
        <div
          style={{
            padding: '1.1rem',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-accent-soft)',
            border: '2px solid var(--brand-primary)',
          }}
        >
          {estimate.cmsLevel === 0 ? (
            <div style={{ fontWeight: 700 }}>
              目前評估日常自理皆完全獨立！可優先善用社區樂齡健康促進班、延緩失能課程與共餐據點。
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.8rem' }}>
                <strong style={{ fontSize: '1.15rem', color: 'var(--brand-primary)' }}>
                  推估參考：長照失能第 {estimate.cmsLevel} 級（CMS {estimate.cmsLevel}）
                </strong>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ minHeight: '36px', padding: '0.3rem 0.75rem', fontSize: '0.84rem' }}
                  onClick={() =>
                    onSpeakText(
                      `試算結果為長照第 ${estimate.cmsLevel} 級，每月照顧服務額度 ${estimate.care} 元，政府補助約 ${estimate.govCare} 元，自負額約 ${estimate.selfPay} 元。`
                    )
                  }
                >
                  語音朗讀試算結果
                </button>
              </div>
              <div className="grid-4">
                <div className="kpi-card">
                  <div className="kpi-label">每月照顧服務額度</div>
                  <div className="kpi-value">NT$ {estimate.care.toLocaleString()}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--status-good)', fontWeight: 700 }}>
                    政府補助約 NT$ {estimate.govCare.toLocaleString()}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">家屬預估自負額</div>
                  <div className="kpi-value">NT$ {estimate.selfPay.toLocaleString()}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{estimate.income.label}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">每年喘息服務額度</div>
                  <div className="kpi-value">NT$ {estimate.respite.toLocaleString()}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>減輕主要照顧者壓力</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">輔具與居家無障礙</div>
                  <div className="kpi-value">NT$ {estimate.assistive.toLocaleString()}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>每 3 年最高額度</div>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {/* 居家防跌安全檢核表 */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <ShieldCheck size={24} color="var(--brand-primary)" />
            居家防跌安全檢核表
          </h2>
          <span className={`status-badge ${safetyScore >= 85 ? 'status-good' : safetyScore >= 60 ? 'status-warning' : 'status-danger'}`}>
            安全評分：{safetyScore} 分（已完成 {checkedCount}/{FALL_SAFETY_ITEMS.length}）
          </span>
        </div>

        <div
          style={{
            height: '12px',
            borderRadius: '999px',
            background: 'var(--bg-surface-alt)',
            overflow: 'hidden',
            marginBottom: '1rem',
            border: '1px solid var(--border-color)',
          }}
        >
          <div
            style={{
              width: `${safetyScore}%`,
              height: '100%',
              background: safetyScore >= 85 ? 'var(--status-good)' : 'var(--brand-primary)',
              transition: 'width 0.25s ease',
            }}
          />
        </div>

        <div className="grid-2">
          {FALL_SAFETY_ITEMS.map((item) => {
            const done = Boolean(fallChecks[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                className={`med-item ${done ? 'taken' : ''}`}
                style={{ textAlign: 'left', cursor: 'pointer', width: '100%', justifyContent: 'flex-start' }}
                onClick={() => onToggleFallCheck(item.id)}
                aria-pressed={done}
              >
                {done ? (
                  <CheckSquare size={22} color="var(--brand-primary)" style={{ flexShrink: 0 }} />
                ) : (
                  <Square size={22} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                )}
                <div>
                  <div style={{ fontWeight: 700 }}>{item.title}</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{item.tip}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
