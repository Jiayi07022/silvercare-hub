import React, { useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckSquare,
  Download,
  HeartPulse,
  MessageSquarePlus,
  Mic,
  MicOff,
  Plus,
  Printer,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  VITAL_LIMITS,
  evaluateBloodPressure,
  evaluateGlucose,
  exportVitalsToCsv,
  validateVitalForm,
} from '../utils/healthHelpers';
import VitalsChart from './VitalsChart';
import ValidationAlertModal from './ValidationAlertModal';

const BLOCKED_NUMBER_KEYS = new Set(['e', 'E', '+', '-']);
const FIELD_INPUT_IDS = {
  systolic: 'bp-sys',
  diastolic: 'bp-dia',
  pulse: 'pulse',
  glucose: 'glucose',
  weight: 'weight',
};

export default function VitalsView({
  elder,
  elders = [],
  elderDataMap = {},
  onSelectElder,
  vitals,
  doctorQuestions = [],
  onAddDoctorQuestion,
  onToggleDoctorQuestion,
  onDeleteDoctorQuestion,
  onAddVital,
  onSpeakText,
  onNotify,
}) {
  const [viewTarget, setViewTarget] = useState(elder.id); // 'overview' | elder.id
  const [chartMode, setChartMode] = useState('bp');
  const [rangeDays, setRangeDays] = useState(7);
  const [errors, setErrors] = useState({});
  const [modalErrors, setModalErrors] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceHint, setVoiceHint] = useState('');
  const [newQuestion, setNewQuestion] = useState('');
  const [form, setForm] = useState({
    systolic: '130',
    diastolic: '80',
    pulse: '72',
    glucose: '105',
    glucoseType: '空腹',
    weight: '55.8',
    mood: '精神不錯',
  });

  const handleVoiceFill = () => {
    const SpeechRec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRec) {
      if (onNotify) onNotify('此瀏覽器不支援語音輸入，建議使用 Chrome 或 Edge 體驗用說的填血壓。');
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = 'zh-TW';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setVoiceHint('請說出數字，例如：「血壓 132 82 心跳 74 血糖 108」');
    };
    recognition.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript || '';
      const nums = text.match(/\d+(?:\.\d+)?/g) || [];
      if (nums.length >= 2) {
        setForm((prev) => ({
          ...prev,
          systolic: nums[0] || prev.systolic,
          diastolic: nums[1] || prev.diastolic,
          pulse: nums[2] || prev.pulse,
          glucose: nums[3] || prev.glucose,
        }));
        setErrors({});
        setVoiceHint(`已辨識「${text}」並自動填入數值，請確認後按下儲存！`);
        if (onNotify) onNotify('語音辨識完成！已自動填入數值。');
      } else {
        setVoiceHint(`聽到「${text}」，但未辨識到足夠數字，請再說一次（例如：130 80）。`);
      }
    };
    recognition.onerror = () => {
      setVoiceHint('語音辨識暫時無法使用，請確認麥克風權限或改用手動輸入。');
    };
    recognition.onend = () => {
      setIsListening(false);
    };
    recognition.start();
  };

  const handleAddQuestionSubmit = (e) => {
    e.preventDefault();
    if (!newQuestion.trim() || !onAddDoctorQuestion) return;
    onAddDoctorQuestion(newQuestion.trim());
    setNewQuestion('');
  };

  const latest = vitals[vitals.length - 1];
  const bpEval = latest ? evaluateBloodPressure(latest.systolic, latest.diastolic) : null;
  const glucoseEval = latest ? evaluateGlucose(latest.glucose, latest.glucoseType) : null;

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key] || ((key === 'systolic' || key === 'diastolic') && (errors.systolic || errors.diastolic))) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        if (key === 'systolic' || key === 'diastolic') {
          delete next.systolic;
          delete next.diastolic;
        }
        return next;
      });
    }
  };

  const handleNumberKeyDown = (e, allowDecimal = false) => {
    if (BLOCKED_NUMBER_KEYS.has(e.key) || (!allowDecimal && e.key === '.')) {
      e.preventDefault();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const validation = validateVitalForm(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      setModalErrors(validation.errors);
      const firstError = Object.values(validation.errors)[0];
      onSpeakText(`數值輸入好像打錯囉！${firstError}`);
      return;
    }

    setErrors({});
    setModalErrors(null);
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
      systolic: validation.parsed.systolic,
      diastolic: validation.parsed.diastolic,
      pulse: validation.parsed.pulse,
      glucose: validation.parsed.glucose,
      glucoseType: form.glucoseType,
      weight: validation.parsed.weight,
      mood: form.mood,
    };

    onAddVital(newRecord);
  };

  const handleCloseErrorModal = () => {
    const firstKey = modalErrors ? Object.keys(modalErrors)[0] : null;
    setModalErrors(null);
    if (firstKey && FIELD_INPUT_IDS[firstKey]) {
      setTimeout(() => {
        const el = document.getElementById(FIELD_INPUT_IDS[firstKey]);
        if (el) el.focus();
      }, 40);
    }
  };

  const chartData = vitals.slice(-rangeDays);
  const isOverview = viewTarget === 'overview';

  const handleViewTargetChange = (nextVal) => {
    setViewTarget(nextVal);
    if (nextVal !== 'overview' && nextVal !== elder.id && onSelectElder) {
      onSelectElder(nextVal);
    }
  };

  // 彙整所有長輩的最新狀態與量測紀錄（供「總覽」模式顯示）
  const overviewElderSummaries = elders.map((item) => {
    const list = elderDataMap[item.id]?.vitals || (item.id === elder.id ? vitals : []);
    const last = list[list.length - 1] || null;
    return {
      elder: item,
      count: list.length,
      latest: last,
      bpEval: last ? evaluateBloodPressure(last.systolic, last.diastolic) : null,
      glucoseEval: last ? evaluateGlucose(last.glucose, last.glucoseType) : null,
    };
  });

  const allOverviewVitals = elders
    .flatMap((item) => {
      const list = elderDataMap[item.id]?.vitals || (item.id === elder.id ? vitals : []);
      return list.map((v) => ({
        ...v,
        elderId: item.id,
        elderName: item.name,
        elderNickname: item.nickname,
      }));
    })
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {modalErrors && (
        <ValidationAlertModal
          errors={modalErrors}
          onClose={handleCloseErrorModal}
          onSpeak={onSpeakText}
        />
      )}
      {/* 標題、長輩下拉選單（含總覽）與列印/匯出報表工具 */}
      <section className="card">
        <div className="card-header" style={{ marginBottom: '0.75rem' }}>
          <h1 className="card-title">
            <HeartPulse size={24} color="var(--brand-primary)" />
            健康紀錄與就醫趨勢報表
          </h1>
          <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <label htmlFor="vitals-elder-select" style={{ fontSize: '0.88rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                檢視對象：
              </label>
              <select
                id="vitals-elder-select"
                className="select"
                style={{ width: 'auto', minWidth: '175px', minHeight: '40px', padding: '0.3rem 0.7rem', fontWeight: 700 }}
                value={viewTarget}
                onChange={(e) => handleViewTargetChange(e.target.value)}
              >
                <option value="overview">📋 全部長輩總覽（{elders.length} 位）</option>
                {elders.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}（{item.nickname}・{item.age} 歲）
                  </option>
                ))}
              </select>
            </div>
            {!isOverview && (
              <>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => exportVitalsToCsv(vitals, elder.name)}
                >
                  <Download size={18} />
                  匯出 CSV
                </button>
                <button type="button" className="btn btn-primary" onClick={() => window.print()}>
                  <Printer size={18} />
                  列印報表
                </button>
              </>
            )}
          </div>
        </div>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
          {isOverview
            ? '一覽所有守護對象的最新血壓與血糖狀態，可於上方下拉選單切換單一長輩進行紀錄或列印報表。'
            : `目前檢視：${elder.name}（${elder.nickname}）｜定期追蹤收縮壓／舒張壓、脈搏與血糖變化，回診時可直接列印或匯出 CSV。`}
        </p>
      </section>

      {isOverview ? (
        <>
          {/* 各長輩最新健康狀態總覽卡片 */}
          <div className="grid-2">
            {overviewElderSummaries.map(({ elder: item, count, latest: last, bpEval: itemBp, glucoseEval: itemGlu }) => (
              <section key={item.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>
                      {item.name}（{item.nickname}・{item.age} 歲）
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      累計 {count} 筆量測紀錄
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ minHeight: '36px', padding: '0.3rem 0.75rem', fontSize: '0.84rem' }}
                    onClick={() => handleViewTargetChange(item.id)}
                  >
                    進入個人紀錄
                  </button>
                </div>

                {last ? (
                  <div style={{ display: 'grid', gap: '0.5rem', padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-page)', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                      <span>
                        <strong>血壓：</strong>{last.systolic}/{last.diastolic} mmHg（脈搏 {last.pulse}）
                      </span>
                      <span className={`status-badge status-${itemBp.level}`}>{itemBp.label}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                      <span>
                        <strong>{last.glucoseType}血糖：</strong>{last.glucose} mg/dL
                      </span>
                      <span className={`status-badge status-${itemGlu.level}`}>{itemGlu.label}</span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      最近量測：{last.date} {last.time} ・ 精神：{last.mood}
                    </div>
                  </div>
                ) : (
                  <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-sm)', border: '1px dashed var(--border-color)', color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.9rem' }}>
                    尚未建立健康量測紀錄，點擊右上角「進入個人紀錄」即可新增。
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* 全部長輩歷史量測彙整表 */}
          <section className="card">
            <h2 className="card-title" style={{ marginBottom: '0.85rem' }}>
              全體長輩量測紀錄總表（共 {allOverviewVitals.length} 筆）
            </h2>
            {allOverviewVitals.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>目前尚無任何量測紀錄。</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>守護對象</th>
                      <th>日期時間</th>
                      <th>收縮/舒張壓</th>
                      <th>脈搏</th>
                      <th>血糖</th>
                      <th>精神狀態</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allOverviewVitals.map((v) => {
                      const rowBp = evaluateBloodPressure(v.systolic, v.diastolic);
                      return (
                        <tr key={`${v.elderId}-${v.id}`}>
                          <td><strong>{v.elderName}</strong></td>
                          <td>{v.date} {v.time}</td>
                          <td>
                            <strong>{v.systolic}/{v.diastolic}</strong> mmHg{' '}
                            <span className={`status-badge status-${rowBp.level}`} style={{ marginLeft: '0.3rem' }}>
                              {rowBp.label}
                            </span>
                          </td>
                          <td>{v.pulse} 次/分</td>
                          <td>{v.glucose} mg/dL（{v.glucoseType}）</td>
                          <td>{v.mood}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        <>

      {/* 新增量測表單 + 即時醫療判讀 */}
      <div className="grid-2">
        <section className="card no-print">
          <div className="card-header" style={{ marginBottom: '0.85rem' }}>
            <h2 className="card-title">新增今日健康量測</h2>
            <button
              type="button"
              className={`btn ${isListening ? 'btn-warm' : 'btn-secondary'}`}
              style={{ minHeight: '38px', padding: '0.35rem 0.8rem', fontSize: '0.84rem' }}
              onClick={handleVoiceFill}
            >
              {isListening ? <MicOff size={16} /> : <Mic size={16} />}
              {isListening ? '聆聽中...' : '用說的填血壓'}
            </button>
          </div>
          {voiceHint && (
            <div style={{ fontSize: '0.84rem', color: 'var(--brand-primary)', fontWeight: 700, marginBottom: '0.65rem' }}>
              🎙️ {voiceHint}
            </div>
          )}
          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {Object.keys(errors).length > 0 && (
              <div className="error-banner" role="alert">
                <AlertCircle size={20} style={{ flexShrink: 0 }} />
                <div>
                  <strong>數值超出合理範圍，已攔截儲存：</strong>
                  <div>{Object.values(errors)[0]}</div>
                </div>
              </div>
            )}

            <div className="form-grid">
              <div className="field">
                <label htmlFor="bp-sys">
                  收縮壓 ({VITAL_LIMITS.systolic.min}-{VITAL_LIMITS.systolic.max} mmHg)
                </label>
                <input
                  id="bp-sys"
                  type="number"
                  inputMode="numeric"
                  min={VITAL_LIMITS.systolic.min}
                  max={VITAL_LIMITS.systolic.max}
                  required
                  aria-invalid={Boolean(errors.systolic)}
                  className={`input ${errors.systolic ? 'input-error' : ''}`}
                  value={form.systolic}
                  onKeyDown={(e) => handleNumberKeyDown(e, false)}
                  onChange={(e) => updateField('systolic', e.target.value)}
                />
                {errors.systolic && <span className="field-error">{errors.systolic}</span>}
              </div>
              <div className="field">
                <label htmlFor="bp-dia">
                  舒張壓 ({VITAL_LIMITS.diastolic.min}-{VITAL_LIMITS.diastolic.max} mmHg)
                </label>
                <input
                  id="bp-dia"
                  type="number"
                  inputMode="numeric"
                  min={VITAL_LIMITS.diastolic.min}
                  max={VITAL_LIMITS.diastolic.max}
                  required
                  aria-invalid={Boolean(errors.diastolic)}
                  className={`input ${errors.diastolic ? 'input-error' : ''}`}
                  value={form.diastolic}
                  onKeyDown={(e) => handleNumberKeyDown(e, false)}
                  onChange={(e) => updateField('diastolic', e.target.value)}
                />
                {errors.diastolic && <span className="field-error">{errors.diastolic}</span>}
              </div>
              <div className="field">
                <label htmlFor="pulse">
                  脈搏 ({VITAL_LIMITS.pulse.min}-{VITAL_LIMITS.pulse.max} 次/分)
                </label>
                <input
                  id="pulse"
                  type="number"
                  inputMode="numeric"
                  min={VITAL_LIMITS.pulse.min}
                  max={VITAL_LIMITS.pulse.max}
                  required
                  aria-invalid={Boolean(errors.pulse)}
                  className={`input ${errors.pulse ? 'input-error' : ''}`}
                  value={form.pulse}
                  onKeyDown={(e) => handleNumberKeyDown(e, false)}
                  onChange={(e) => updateField('pulse', e.target.value)}
                />
                {errors.pulse && <span className="field-error">{errors.pulse}</span>}
              </div>
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="glucose">
                  血糖值 ({VITAL_LIMITS.glucose.min}-{VITAL_LIMITS.glucose.max} mg/dL)
                </label>
                <input
                  id="glucose"
                  type="number"
                  inputMode="numeric"
                  min={VITAL_LIMITS.glucose.min}
                  max={VITAL_LIMITS.glucose.max}
                  required
                  aria-invalid={Boolean(errors.glucose)}
                  className={`input ${errors.glucose ? 'input-error' : ''}`}
                  value={form.glucose}
                  onKeyDown={(e) => handleNumberKeyDown(e, false)}
                  onChange={(e) => updateField('glucose', e.target.value)}
                />
                {errors.glucose && <span className="field-error">{errors.glucose}</span>}
              </div>
              <div className="field">
                <label htmlFor="glucose-type">血糖量測時機</label>
                <select
                  id="glucose-type"
                  className="select"
                  value={form.glucoseType}
                  onChange={(e) => updateField('glucoseType', e.target.value)}
                >
                  <option value="空腹">空腹（飯前）</option>
                  <option value="飯後2小時">飯後 2 小時</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="weight">
                  體重 ({VITAL_LIMITS.weight.min}-{VITAL_LIMITS.weight.max} kg，選填)
                </label>
                <input
                  id="weight"
                  type="number"
                  inputMode="decimal"
                  min={VITAL_LIMITS.weight.min}
                  max={VITAL_LIMITS.weight.max}
                  step="0.1"
                  aria-invalid={Boolean(errors.weight)}
                  className={`input ${errors.weight ? 'input-error' : ''}`}
                  value={form.weight}
                  onKeyDown={(e) => handleNumberKeyDown(e, true)}
                  onChange={(e) => updateField('weight', e.target.value)}
                />
                {errors.weight && <span className="field-error">{errors.weight}</span>}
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

      {/* 回診想問醫師的問題清單（列印報表時會一併印出） */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <MessageSquarePlus size={22} color="var(--brand-primary)" />
            回診想問醫師的問題清單（列印就醫報表會同步附上）
          </h2>
        </div>

        <form onSubmit={handleAddQuestionSubmit} className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', marginBottom: '0.9rem' }}>
          <input
            className="input"
            style={{ flex: '1 1 260px' }}
            placeholder="例如：早上吃完血壓藥偶爾微暈正常嗎？膝蓋痠可貼貼布嗎？"
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            <Plus size={18} />
            加入問題
          </button>
        </form>

        {doctorQuestions.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>目前尚未記錄看診問題。</p>
        ) : (
          <div style={{ display: 'grid', gap: '0.55rem' }}>
            {doctorQuestions.map((q) => (
              <div key={q.id} className={`med-item ${q.asked ? 'taken' : ''}`} style={{ padding: '0.75rem 0.95rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flex: 1 }}>
                  <button
                    type="button"
                    className="btn btn-secondary no-print"
                    style={{ minHeight: '36px', minWidth: '36px', padding: '0.25rem' }}
                    onClick={() => onToggleDoctorQuestion && onToggleDoctorQuestion(q.id)}
                    aria-label="標記是否已詢問醫師"
                  >
                    {q.asked ? <CheckSquare size={18} color="var(--brand-primary)" /> : <Square size={18} />}
                  </button>
                  <span style={{ fontWeight: 700, textDecoration: q.asked ? 'line-through' : 'none' }}>
                    {q.text}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary no-print"
                  style={{ minHeight: '36px', minWidth: '36px', padding: '0.25rem' }}
                  onClick={() => onDeleteDoctorQuestion && onDeleteDoctorQuestion(q.id)}
                  aria-label="刪除此問題"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
}
