import React, { useState } from 'react';
import { ClipboardList, Copy, Info, RotateCcw, Send } from 'lucide-react';
import { buildFamilyLineSummary } from '../utils/healthHelpers';

export default function CareLogView({
  elder,
  medications,
  vitals,
  schedules,
  careLogs,
  onAddLog,
  onResetAllDemoData,
  onReplaySplash,
  onNotify,
}) {
  const [form, setForm] = useState({
    author: '林志明（長子）',
    mood: '良好',
    appetite: '正常',
    sleep: '睡足 7 小時',
    note: '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.note.trim()) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    onAddLog({
      ...form,
      note: form.note.trim(),
      createdAt: `今天 ${hh}:${min}`,
    });
    setForm((prev) => ({ ...prev, note: '' }));
  };

  const handleCopySummary = async () => {
    const summary = buildFamilyLineSummary({
      elder,
      medications,
      vitals,
      logs: careLogs,
      schedules,
    });
    try {
      await navigator.clipboard.writeText(summary);
      onNotify('已複製「今日照護快報」，可直接貼到 LINE 家庭群組！');
    } catch {
      onNotify('瀏覽器不支援自動複製，請手動選取複製。');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* 家屬交接工具列 */}
      <section className="card">
        <div className="card-header" style={{ marginBottom: '0.6rem' }}>
          <h1 className="card-title">
            <ClipboardList size={24} color="#7c3aed" />
            家屬照護日誌與跨成員交接本
          </h1>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button type="button" className="btn btn-primary" onClick={handleCopySummary}>
              <Copy size={18} />
              一鍵複製 LINE 家庭群組快報
            </button>
            <button type="button" className="btn btn-secondary" onClick={onReplaySplash}>
              重播開場動畫
            </button>
            <button type="button" className="btn btn-secondary" onClick={onResetAllDemoData}>
              <RotateCcw size={18} />
              重置系統範例資料
            </button>
          </div>
        </div>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
          子女、居家照服員與喘息志工可共同記錄長輩飲食、睡眠與突發狀況，一鍵統整成文字快報分享至家族群組。
        </p>
      </section>

      <div className="grid-2">
        {/* 撰寫新交接筆記 */}
        <section className="card">
          <h2 className="card-title" style={{ marginBottom: '0.9rem' }}>新增交接紀錄</h2>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="log-author">填寫人身分</label>
                <select
                  id="log-author"
                  className="select"
                  value={form.author}
                  onChange={(e) => setForm((p) => ({ ...p, author: e.target.value }))}
                >
                  <option value="林志明（長子）">林志明（長子）</option>
                  <option value="林淑芬（次女）">林淑芬（次女）</option>
                  <option value="王護理師（居服員）">王護理師（居服員）</option>
                  <option value="美惠奶奶本人">美惠奶奶本人</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="log-mood">今日精神情緒</label>
                <select
                  id="log-mood"
                  className="select"
                  value={form.mood}
                  onChange={(e) => setForm((p) => ({ ...p, mood: e.target.value }))}
                >
                  <option value="良好">良好開心</option>
                  <option value="平穩">平穩正常</option>
                  <option value="略疲倦">略感疲倦</option>
                  <option value="焦躁不安">需要安撫陪伴</option>
                </select>
              </div>
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="log-appetite">飲食與喝水狀況</label>
                <input
                  id="log-appetite"
                  className="input"
                  value={form.appetite}
                  onChange={(e) => setForm((p) => ({ ...p, appetite: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="log-sleep">睡眠狀況</label>
                <input
                  id="log-sleep"
                  className="input"
                  value={form.sleep}
                  onChange={(e) => setForm((p) => ({ ...p, sleep: e.target.value }))}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="log-note">照護觀察與交辦事項 *</label>
              <textarea
                id="log-note"
                className="textarea"
                required
                placeholder="例如：今天下午帶奶奶散步 20 分鐘，左膝無不適，提醒晚上睡前記得量血壓..."
                value={form.note}
                onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
              />
            </div>

            <button type="submit" className="btn btn-primary">
              <Send size={18} />
              發布照護交接紀錄
            </button>
          </form>
        </section>

        {/* 專題設計理念與銀髮 UX 特色說明（方便期末報告展示） */}
        <section className="card" style={{ background: 'var(--bg-accent-soft)', borderColor: 'var(--brand-primary)' }}>
          <h2 className="card-title" style={{ marginBottom: '0.8rem' }}>
            <Info size={20} color="var(--brand-primary)" />
            銀髮產業 UX 設計亮點（期末專案說明）
          </h2>
          <ul style={{ margin: 0, paddingLeft: '1.2rem', display: 'grid', gap: '0.5rem', fontSize: '0.92rem' }}>
            <li>
              <strong>雙角色適應介面：</strong>一鍵切換「長輩簡易大按鈕模式」與「家屬全方位照護看板」。
            </li>
            <li>
              <strong>高齡視覺無障礙 (WCAG AA/AAA)：</strong>支援四段全域字體放大（16px / 18px / 20px / 24px）、色覺輔助與高對比模式、最小 44px 觸控目標。
            </li>
            <li>
              <strong>語音播報輔助 (Web Speech API)：</strong>支援台灣國語自動朗讀今日用藥與健康數值，照顧老花眼長輩。
            </li>
            <li>
              <strong>醫病溝通閉環：</strong>自動依血壓／血糖指標分類提醒，並支援一鍵列印就醫報表與匯出 CSV。
            </li>
            <li>
              <strong>響應式 RWD 與資料持久化：</strong>桌機側邊欄、手機底部拇指導覽列，資料自動儲存於瀏覽器 <code>localStorage</code>。
            </li>
          </ul>
        </section>
      </div>

      {/* 歷史交接列表 */}
      <section className="card">
        <h2 className="card-title" style={{ marginBottom: '0.9rem' }}>歷史交接紀錄（共 {careLogs.length} 則）</h2>
        <div style={{ display: 'grid', gap: '0.85rem' }}>
          {careLogs.map((log) => (
            <article
              key={log.id}
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-page)',
                border: '1px solid var(--border-color)',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.45rem' }}>
                <strong>{log.author}</strong>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{log.createdAt}</span>
              </div>
              <div className="tag-list" style={{ marginBottom: '0.5rem' }}>
                <span className="tag">精神：{log.mood}</span>
                <span className="tag">飲食：{log.appetite}</span>
                <span className="tag">睡眠：{log.sleep}</span>
              </div>
              <p style={{ margin: 0, lineHeight: 1.65 }}>{log.note}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
