import React, { useState } from 'react';
import { Activity, Download, HeartPulse, Printer, Volume2 } from 'lucide-react';
import { evaluateBloodPressure, evaluateGlucose, exportVitalsToCsv } from '../utils/healthHelpers';
import VitalsChart from './VitalsChart';

export default function VitalsView({ elder, vitals, onAddVital, onSpeakText }) {
  const [chartMode, setChartMode] = useState('bp');
  const [rangeDays, setRangeDays] = useState(7);
  const [form, setForm] = useState({
    systolic: '130',
    diastolic: '80',
    pulse: '72',
    glucose: '105',
    glucoseType: '空腹',
    weight: '55.8',
    mood: '精神不錯',
  });

  const latest = vitals[vitals.length - 1];
  const bpEval = latest ? evaluateBloodPressure(latest.systolic, latest.diastolic) : null;
  const glucoseEval = latest ? evaluateGlucose(latest.glucose, latest.glucoseType) : null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');

    const newRecord = {
      id: `v-${Date.now()}`,
      date: now.toISOString().split('T')[0],
      label: `${mm}/${dd}`,
      time: `${hh}:${min}`,
      systolic: Number(form.systolic),
      diastolic: Number(form.diastolic),
      pulse: Number(form.pulse),
      glucose: Number(form.glucose),
      glucoseType: form.glucoseType,
      weight: form.weight ? Number(form.weight) : null,
      mood: form.mood,
    };

    onAddVital(newRecord);
    const evalResult = evaluateBloodPressure(newRecord.systolic, newRecord.diastolic);
    onSpeakText(`已紀錄血壓 ${newRecord.systolic} 除以 ${newRecord.diastolic}，${evalResult.label}。`);
  };

  const chartData = vitals.slice(-rangeDays);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* 標題與列印/匯出報表工具 */}
      <section className="card">
        <div className="card-header" style={{ marginBottom: '0.6rem' }}>
          <h1 className="card-title">
            <HeartPulse size={24} color="var(--brand-primary)" />
            健康量測紀錄與就醫趨勢報表
          </h1>
          <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => exportVitalsToCsv(vitals, elder.name)}
            >
              <Download size={18} />
              匯出 CSV 紀錄
            </button>
            <button type="button" className="btn btn-primary" onClick={() => window.print()}>
              <Printer size={18} />
              列印就醫報表
            </button>
          </div>
        </div>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
          定期追蹤收縮壓／舒張壓、脈搏與血糖變化，回診時可直接列印或匯出 CSV 提供醫師評估用藥調整。
        </p>
      </section>

      {/* 新增量測表單 + 即時醫療判讀 */}
      <div className="grid-2">
        <section className="card no-print">
          <h2 className="card-title" style={{ marginBottom: '0.9rem' }}>新增今日健康量測</h2>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="bp-sys">收縮壓 (mmHg)</label>
                <input
                  id="bp-sys"
                  type="number"
                  min="60"
                  max="250"
                  required
                  className="input"
                  value={form.systolic}
                  onChange={(e) => setForm((p) => ({ ...p, systolic: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="bp-dia">舒張壓 (mmHg)</label>
                <input
                  id="bp-dia"
                  type="number"
                  min="40"
                  max="150"
                  required
                  className="input"
                  value={form.diastolic}
                  onChange={(e) => setForm((p) => ({ ...p, diastolic: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="pulse">脈搏 (次/分)</label>
                <input
                  id="pulse"
                  type="number"
                  min="35"
                  max="180"
                  required
                  className="input"
                  value={form.pulse}
                  onChange={(e) => setForm((p) => ({ ...p, pulse: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="glucose">血糖值 (mg/dL)</label>
                <input
                  id="glucose"
                  type="number"
                  min="30"
                  max="500"
                  required
                  className="input"
                  value={form.glucose}
                  onChange={(e) => setForm((p) => ({ ...p, glucose: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="glucose-type">血糖量測時機</label>
                <select
                  id="glucose-type"
                  className="select"
                  value={form.glucoseType}
                  onChange={(e) => setForm((p) => ({ ...p, glucoseType: e.target.value }))}
                >
                  <option value="空腹">空腹（飯前）</option>
                  <option value="飯後2小時">飯後 2 小時</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="weight">體重 (kg)</label>
                <input
                  id="weight"
                  type="number"
                  step="0.1"
                  className="input"
                  value={form.weight}
                  onChange={(e) => setForm((p) => ({ ...p, weight: e.target.value }))}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="mood">當日精神／體感狀態</label>
              <select
                id="mood"
                className="select"
                value={form.mood}
                onChange={(e) => setForm((p) => ({ ...p, mood: e.target.value }))}
              >
                <option value="精神不錯">精神不錯</option>
                <option value="平穩">平穩舒適</option>
                <option value="食慾良好">食慾良好</option>
                <option value="略感疲倦">略感疲倦</option>
                <option value="睡眠較淺">睡眠較淺</option>
                <option value="微頭暈需休息">微頭暈需休息</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary" style={{ marginTop: '0.25rem' }}>
              儲存量測並自動判讀
            </button>
          </form>
        </section>

        {/* 最新健康評估建議 */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
          <div>
            <div className="card-header">
              <h2 className="card-title">
                <Activity size={20} color="#2563eb" />
                最新健康判讀與衛教建議
              </h2>
              {latest && (
                <button
                  type="button"
                  className="btn btn-secondary no-print"
                  style={{ minHeight: '36px', padding: '0.3rem 0.7rem', fontSize: '0.84rem' }}
                  onClick={() =>
                    onSpeakText(
                      `最新量測血壓 ${latest.systolic} 除以 ${latest.diastolic}，${bpEval.label}。${bpEval.advice} ${latest.glucoseType}血糖 ${latest.glucose}，${glucoseEval.label}。`
                    )
                  }
                >
                  <Volume2 size={16} />
                  朗讀結果
                </button>
              )}
            </div>

            {latest ? (
              <div style={{ display: 'grid', gap: '0.9rem' }}>
                <div style={{ padding: '0.9rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-page)', border: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                    <strong>血壓：{latest.systolic}/{latest.diastolic} mmHg（脈搏 {latest.pulse}）</strong>
                    <span className={`status-badge status-${bpEval.level}`}>{bpEval.label}</span>
                  </div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{bpEval.advice}</div>
                </div>

                <div style={{ padding: '0.9rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-page)', border: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                    <strong>{latest.glucoseType}血糖：{latest.glucose} mg/dL</strong>
                    <span className={`status-badge status-${glucoseEval.level}`}>{glucoseEval.label}</span>
                  </div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{glucoseEval.advice}</div>
                </div>
              </div>
            ) : (
              <p>尚無量測紀錄。</p>
            )}
          </div>

          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', borderTop: '1px dashed var(--border-color)', paddingTop: '0.7rem' }}>
            ※ 本判讀依衛福部國民健康署高齡照護衛教參考範圍提供輔助提醒，實際醫療處置仍應以主治醫師診斷為準。
          </div>
        </section>
      </div>

      {/* 趨勢圖表區 */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">健康趨勢視覺化圖表</h2>
          <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div className="pill-group">
              <button
                type="button"
                className={`pill-btn ${chartMode === 'bp' ? 'active' : ''}`}
                onClick={() => setChartMode('bp')}
              >
                血壓趨勢
              </button>
              <button
                type="button"
                className={`pill-btn ${chartMode === 'glucose' ? 'active' : ''}`}
                onClick={() => setChartMode('glucose')}
              >
                血糖趨勢
              </button>
            </div>
            <div className="pill-group">
              <button
                type="button"
                className={`pill-btn ${rangeDays === 7 ? 'active' : ''}`}
                onClick={() => setRangeDays(7)}
              >
                近 7 筆
              </button>
              <button
                type="button"
                className={`pill-btn ${rangeDays === 14 ? 'active' : ''}`}
                onClick={() => setRangeDays(14)}
              >
                近 14 筆
              </button>
            </div>
          </div>
        </div>
        <VitalsChart data={chartData} mode={chartMode} />
      </section>

      {/* 歷史紀錄表格 */}
      <section className="card">
        <h2 className="card-title" style={{ marginBottom: '0.85rem' }}>完整量測明細（共 {vitals.length} 筆）</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>日期時間</th>
                <th>收縮/舒張壓</th>
                <th>脈搏</th>
                <th>血糖</th>
                <th>體重</th>
                <th>精神狀態</th>
              </tr>
            </thead>
            <tbody>
              {[...vitals].reverse().map((v) => {
                const rowBp = evaluateBloodPressure(v.systolic, v.diastolic);
                return (
                  <tr key={v.id}>
                    <td>{v.date} {v.time}</td>
                    <td>
                      <strong>{v.systolic}/{v.diastolic}</strong> mmHg{' '}
                      <span className={`status-badge status-${rowBp.level}`} style={{ marginLeft: '0.35rem' }}>
                        {rowBp.label}
                      </span>
                    </td>
                    <td>{v.pulse} 次/分</td>
                    <td>{v.glucose} mg/dL（{v.glucoseType}）</td>
                    <td>{v.weight ? `${v.weight} kg` : '--'}</td>
                    <td>{v.mood}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
