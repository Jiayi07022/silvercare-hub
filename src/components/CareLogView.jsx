import React, { useEffect, useState } from 'react';
import { ClipboardList, Copy, Download, Info, Presentation, RotateCcw, Send, Upload, X } from 'lucide-react';
import {
  buildFamilyLineSummary,
  buildSbarHandover,
  exportFhirR4Bundle,
} from '../utils/healthHelpers';

export default function CareLogView({
  elder,
  medications,
  vitals,
  schedules,
  careLogs,
  onAddLog,
  onExportBackupJson,
  onImportBackupJson,
  onResetAllDemoData,
  onReplaySplash,
  onNotify,
}) {
  const [showPresentationModal, setShowPresentationModal] = useState(false);
  const authorOptions = Array.from(
    new Set([
      ...(elder?.emergencyContacts || []).map((c) => c.name),
      `${elder?.nickname || '長輩'}本人`,
    ])
  );
  const [form, setForm] = useState({
    author: authorOptions[0] || '家屬聯絡人',
    mood: '良好',
    appetite: '正常',
    sleep: '睡足 7 小時',
    note: '',
  });

  useEffect(() => {
    if (authorOptions.length > 0 && !authorOptions.includes(form.author)) {
      setForm((prev) => ({ ...prev, author: authorOptions[0] }));
    }
  }, [elder]);

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file || !onImportBackupJson) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        onImportBackupJson(parsed);
      } catch {
        onNotify('備份檔格式不正確，請選擇本系統匯出的 JSON 檔案。');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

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

  const handleCopySbar = async () => {
    const sbar = buildSbarHandover({
      elder,
      medications,
      vitals,
      logs: careLogs,
    });
    try {
      await navigator.clipboard.writeText(sbar);
      onNotify('已複製「SBAR 臨床交接單」，可供醫師／護理師／個管師快速交班！');
    } catch {
      onNotify('瀏覽器不支援自動複製，請手動選取複製。');
    }
  };

  const handleExportFhir = () => {
    exportFhirR4Bundle({ elder, medications, vitals });
    onNotify('已匯出符合 HL7 FHIR R4（LOINC / UCUM）標準之完整病例交換檔！');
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
            <button type="button" className="btn btn-primary" onClick={handleCopySbar}>
              <Copy size={18} />
              複製 SBAR 臨床交接單
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleCopySummary}>
              <Copy size={18} />
              複製 LINE 家庭快報
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleExportFhir}>
              <Download size={18} />
              匯出 HL7 FHIR R4
            </button>
            <button type="button" className="btn btn-warm" onClick={() => setShowPresentationModal(true)}>
              <Presentation size={18} />
              系統架構與臨床規格
            </button>
            <button type="button" className="btn btn-secondary" onClick={onExportBackupJson}>
              <Download size={18} />
              匯出備份 JSON
            </button>
            <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
              <Upload size={18} />
              匯入還原 JSON
              <input type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={handleImportFile} />
            </label>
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
                  {authorOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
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
              <strong>雙角色專屬介面：</strong>「長輩模式」精簡為 4 大特大按鈕、防誤刪設計；「家屬看板」提供 KPI、血壓趨勢圖與多長輩檔案管理。
            </li>
            <li>
              <strong>多長輩獨立分倉管理：</strong>支援新增／編輯／刪除多位個案與專屬家屬，所有用藥、血壓、喝水與日誌完全獨立不混雜。
            </li>
            <li>
              <strong>高齡視覺與語音無障礙：</strong>4 色主題＋高對比＋3 種色盲輔助＋14–20px 字級；支援語音辨識關鍵字找東西與純文字過濾朗讀。
            </li>
            <li>
              <strong>自動化照護閉環：</strong>服藥打卡與血壓量測自動同步至家屬交接本，並支援每日自訂時間自動重置用藥打卡、一鍵列印報表與匯出 CSV／JSON。
            </li>
            <li>
              <strong>響應式 RWD 與 PWA 體驗：</strong>支援手機加入主畫面圖示、台灣 17 縣市即時氣溫與穿著提醒、資料自動儲存於 <code>localStorage</code>。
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

      {/* 期末專題設計理念與系統架構總覽簡報彈窗 */}
      {showPresentationModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setShowPresentationModal(false)}>
          <div className="modal-panel" style={{ maxWidth: '760px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--brand-primary)' }}>
                <Presentation size={24} />
                樂齡守護 SilverCare Hub｜期末專題評分亮點總覽
              </h2>
              <button type="button" className="btn btn-secondary" onClick={() => setShowPresentationModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="table-wrap" style={{ marginBottom: '1rem' }}>
              <table>
                <thead>
                  <tr>
                    <th>銀髮照護核心痛點</th>
                    <th>本系統對應解決方案</th>
                    <th>技術與無障礙亮點</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>醫療資料互通與電子病歷整合</td>
                    <td>支援匯出標準 HL7 FHIR R4 JSON Bundle（Patient / AllergyIntolerance / MedicationStatement / Observation）</td>
                    <td>LOINC 臨床編碼（85354-9 / 8867-4 / 2339-0）+ UCUM 計量單位 + TW Core Profile</td>
                  </tr>
                  <tr>
                    <td>居家遠距照護風險判讀與交班</td>
                    <td>RPM 臨床風險分級引擎（低／中／高風險）、脈壓差 PP 與平均動脈壓 MAP 計算、SBAR 標準化臨床交接單</td>
                    <td>臨床決策輔助（CDS）＋服藥／血壓自動同步交接本＋門診列印報表</td>
                  </tr>
                  <tr>
                    <td>用藥安全與隔日誤判防呆</td>
                    <td>單次劑量範圍驗證、藥物交互作用矩陣、通用過敏原衝突攔截、每日自訂時間自動重置打卡</td>
                    <td>臨床安全規則引擎、過敏置頂警訊、慢箋 28 天週期追蹤、實體藥袋照片</td>
                  </tr>
                  <tr>
                    <td>高齡低視力與數位落差無障礙</td>
                    <td>長輩／家屬雙模式分流、側拉無障礙設定（4 色／高對比／3 種色覺輔助／14–20px）、語音辨識與純文字朗讀</td>
                    <td>WCAG 2.1 AA/AAA、Web Speech API（STT + TTS 符號過濾）、PWA 離線主畫面</td>
                  </tr>
                  <tr>
                    <td>多個案隱私隔離與在地環境整合</td>
                    <td>多長輩獨立分倉（新增／編輯／刪除）、台灣 17 縣市即時氣溫穿著提醒、CSV/JSON 完整備份</td>
                    <td>Local-First Privacy 瀏覽器本地儲存、Open-Meteo 即時氣象 API、SVG 趨勢圖</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-primary" onClick={() => setShowPresentationModal(false)}>
                關閉總覽
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
