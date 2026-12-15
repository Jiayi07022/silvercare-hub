import React, { useEffect, useMemo, useState } from 'react';
import { ClipboardList, Copy, Download, Info, Presentation, RotateCcw, Send, Upload, UserRound, Users, X } from 'lucide-react';
import { buildFamilyLineSummary, evaluateBloodPressure, getMedAdherence } from '../utils/healthHelpers';

function classifyCareLog(log) {
  const id = String(log?.id || '');
  const author = String(log?.author || '');
  if (id.startsWith('log-vital-') || author.includes('血壓量測')) return 'vital';
  if (id.startsWith('log-med-') || author.includes('服藥打卡')) return 'med';
  if (id.startsWith('log-sos-') || id.startsWith('log-feel-') || author.includes('SOS') || author.includes('體感')) {
    return 'sos_feeling';
  }
  return 'handover';
}

const LOG_CATEGORY_LABELS = {
  all: '全部類別',
  handover: '家屬交接留言',
  vital: '血壓量測上傳',
  med: '服藥打卡上傳',
  sos_feeling: '體感與緊急 SOS',
};

export default function CareLogView({
  elder,
  elders = [],
  elderDataMap = {},
  onSelectElder,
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
  const [scopeMode, setScopeMode] = useState('personal'); // 'personal' | 'overview'
  const [categoryFilter, setCategoryFilter] = useState('all');

  const filteredPersonalLogs = useMemo(() => {
    if (categoryFilter === 'all') return careLogs;
    return careLogs.filter((log) => classifyCareLog(log) === categoryFilter);
  }, [careLogs, categoryFilter]);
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
            <button type="button" className="btn btn-warm" onClick={() => setShowPresentationModal(true)}>
              <Presentation size={18} />
              專題架構簡報總覽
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

      {/* 歷史交接列表（支援「個人」與「全部長輩總覽」切換 + 分類篩選選單） */}
      <section className="card">
        <div
          className="card-header"
          style={{ marginBottom: '0.9rem', alignItems: 'center', gap: '0.75rem' }}
        >
          <h2 className="card-title">
            {scopeMode === 'personal'
              ? `「${elder.name}」個人交接紀錄（${filteredPersonalLogs.length} 則）`
              : `全部長輩照護總覽（共 ${elders.length} 位個案）`}
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <div className="pill-group" role="group" aria-label="檢視範圍切換">
              <button
                type="button"
                className={`pill-btn ${scopeMode === 'personal' ? 'active' : ''}`}
                onClick={() => setScopeMode('personal')}
              >
                <UserRound size={15} />
                個人（{elder.nickname}）
              </button>
              <button
                type="button"
                className={`pill-btn ${scopeMode === 'overview' ? 'active' : ''}`}
                onClick={() => setScopeMode('overview')}
              >
                <Users size={15} />
                總覽（{elders.length} 位）
              </button>
            </div>

            <select
              aria-label="篩選紀錄類別"
              className="select"
              style={{ width: 'auto', minHeight: '38px', padding: '0.25rem 0.7rem', fontSize: '0.88rem', fontWeight: 700 }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              {Object.entries(LOG_CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  分類：{label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {scopeMode === 'personal' ? (
          filteredPersonalLogs.length === 0 ? (
            <div
              style={{
                padding: '1.1rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px dashed var(--border-color)',
                color: 'var(--text-muted)',
                textAlign: 'center',
              }}
            >
              「{elder.name}」目前在此分類尚無交接紀錄。
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              {filteredPersonalLogs.map((log) => (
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
                    <span className="tag">{LOG_CATEGORY_LABELS[classifyCareLog(log)]}</span>
                    <span className="tag">狀態：{log.mood}</span>
                    <span className="tag">{log.appetite}</span>
                    <span className="tag">{log.sleep}</span>
                  </div>
                  <p style={{ margin: 0, lineHeight: 1.65 }}>{log.note}</p>
                </article>
              ))}
            </div>
          )
        ) : (
          <div style={{ display: 'grid', gap: '1rem' }}>
            {elders.map((person) => {
              const data = elderDataMap[person.id] || {};
              const personMeds = data.medications || [];
              const personVitals = data.vitals || [];
              const personLogs = (data.careLogs || []).filter(
                (log) => categoryFilter === 'all' || classifyCareLog(log) === categoryFilter
              );
              const adherence = getMedAdherence(personMeds);
              const latestVital = personVitals[personVitals.length - 1];
              const bpEval = latestVital
                ? evaluateBloodPressure(latestVital.systolic, latestVital.diastolic)
                : null;

              return (
                <div
                  key={person.id}
                  style={{
                    padding: '1rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-page)',
                    border: person.id === elder.id ? '2px solid var(--brand-primary)' : '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', marginBottom: '0.7rem' }}>
                    <div>
                      <div style={{ fontSize: '1.08rem', fontWeight: 800 }}>
                        {person.name}（{person.age} 歲 ・ {person.residence}）
                      </div>
                      <div className="tag-list" style={{ marginTop: '0.35rem' }}>
                        <span className="tag">今日用藥 {adherence.taken}/{adherence.total}</span>
                        <span className="tag">
                          最新血壓：{latestVital ? `${latestVital.systolic}/${latestVital.diastolic}` : '尚未量測'}
                          {bpEval ? `（${bpEval.label}）` : ''}
                        </span>
                        <span className="tag">紀錄 {personLogs.length} 則</span>
                      </div>
                    </div>
                    {onSelectElder && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ minHeight: '36px', padding: '0.25rem 0.75rem', fontSize: '0.84rem' }}
                        onClick={() => {
                          onSelectElder(person.id);
                          setScopeMode('personal');
                        }}
                      >
                        切換查看個人
                      </button>
                    )}
                  </div>

                  {personLogs.length === 0 ? (
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                      此分類尚無紀錄。
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gap: '0.55rem' }}>
                      {personLogs.slice(0, 3).map((log) => (
                        <article
                          key={log.id}
                          style={{
                            padding: '0.75rem 0.9rem',
                            borderRadius: 'var(--radius-sm)',
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border-color)',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', fontSize: '0.84rem', marginBottom: '0.25rem' }}>
                            <strong>{log.author}</strong>
                            <span style={{ color: 'var(--text-muted)' }}>{log.createdAt}</span>
                          </div>
                          <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.55 }}>{log.note}</p>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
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
                    <td>老花、低視力與色覺退化</td>
                    <td>側拉無障礙設定（4 色、高對比、3 種色盲輔助、16–24px）</td>
                    <td>CSS Custom Properties + 符號前綴 + WCAG 觸控目標</td>
                  </tr>
                  <tr>
                    <td>長輩不會打字、怕填錯血壓</td>
                    <td>生理合理範圍攔截彈窗＋語音輸入填血壓＋雙向語音播報</td>
                    <td>Web Speech API（語音合成＋語音辨識＋語速調整）</td>
                  </tr>
                  <tr>
                    <td>慢性病藥多、易吃錯或重複用藥</td>
                    <td>下拉自動帶入藥丸外觀／用途、固定 mg/顆、劑量與衝突偵測</td>
                    <td>臨床劑量範圍檢查、交互作用／過敏比對、慢箋倒數、藥袋照</td>
                  </tr>
                  <tr>
                    <td>不知道飲食禁忌與缺乏動腦互動</td>
                    <td>銀髮慢性病飲食紅綠燈＋栗嘻嘻每日動腦小測驗</td>
                    <td>食物／藥物交互作用標示、語音出題與正向愛心回饋</td>
                  </tr>
                  <tr>
                    <td>日常記憶忘記、回診漏問醫師</td>
                    <td>栗嘻嘻漂浮伴隨＋計時器／記憶本／大字計算機／看診問題清單</td>
                    <td>SVG 趨勢圖表、就醫列印樣式、CSV/JSON 匯出匯入</td>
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
