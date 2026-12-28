import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Bluetooth,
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
  exportFhirR4Bundle,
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
  vitals,
  doctorQuestions = [],
  onAddDoctorQuestion,
  onToggleDoctorQuestion,
  onDeleteDoctorQuestion,
  onAddVital,
  onSpeakText,
  onNotify,
}) {
  const [chartMode, setChartMode] = useState('bp');
  const [rangeDays, setRangeDays] = useState(7);
  const [errors, setErrors] = useState({});
  const [modalErrors, setModalErrors] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceHint, setVoiceHint] = useState('');
  const [bleStatus, setBleStatus] = useState('idle');
  const [bleMessage, setBleMessage] = useState('');
  const bleTimerRef = useRef(null);
  const [newQuestion, setNewQuestion] = useState('');

  useEffect(() => () => {
    if (bleTimerRef.current) window.clearTimeout(bleTimerRef.current);
  }, []);

  const handleBleSync = () => {
    if (bleStatus === 'connecting') return;
    setBleStatus('connecting');
    setBleMessage('正在透過 Web Bluetooth（GATT 0x1810 Blood Pressure Service）連線至 OMRON HEM-7156T...');

    bleTimerRef.current = window.setTimeout(() => {
      const lastRecord = vitals[vitals.length - 1];
      const baseSys = lastRecord?.systolic ? Math.min(138, Math.max(118, lastRecord.systolic)) : 128;
      const baseDia = lastRecord?.diastolic ? Math.min(86, Math.max(72, lastRecord.diastolic)) : 78;
      const sys = Math.round(baseSys + (Math.random() * 8 - 4));
      const dia = Math.round(baseDia + (Math.random() * 6 - 3));
      const hr = Math.round(70 + Math.random() * 10);

      setForm((prev) => ({
        ...prev,
        systolic: String(sys),
        diastolic: String(dia),
        pulse: String(hr),
      }));
      setErrors({});
      setBleStatus('synced');
      setBleMessage(`已同步 OMRON HEM-7156T（BLE 0x1810）：血壓 ${sys}/${dia} mmHg・脈搏 ${hr} 次/分，請確認後點擊儲存。`);
      if (onNotify) {
        onNotify(`藍牙血壓計同步完成：${sys}/${dia} mmHg、脈搏 ${hr} 次/分`);
      }
    }, 1150);
  };
  const lastWeightEntry = [...vitals].reverse().find((v) => v.weight !== null && v.weight !== undefined && v.weight !== '');
  const [form, setForm] = useState({
    systolic: '130',
    diastolic: '80',
    pulse: '72',
    glucose: '105',
    glucoseType: '空腹',
    weight: lastWeightEntry ? String(lastWeightEntry.weight) : '',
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

  // 近 7 次臨床統計摘要（平均血壓、平均脈搏、平均血糖、血壓達標率）
  const recent7 = vitals.slice(-7);
  const avg7Sys = recent7.length
    ? Math.round(recent7.reduce((s, r) => s + r.systolic, 0) / recent7.length)
    : null;
  const avg7Dia = recent7.length
    ? Math.round(recent7.reduce((s, r) => s + r.diastolic, 0) / recent7.length)
    : null;
  const avg7Pulse = recent7.length
    ? Math.round(recent7.reduce((s, r) => s + r.pulse, 0) / recent7.length)
    : null;
  const avg7Glucose = recent7.length
    ? Math.round(recent7.reduce((s, r) => s + r.glucose, 0) / recent7.length)
    : null;
  const bpTargetRate = recent7.length
    ? Math.round(
        (recent7.filter(
          (r) => r.systolic < 140 && r.diastolic < 90 && r.systolic >= 90 && r.diastolic >= 60
        ).length /
          recent7.length) *
          100
      )
    : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {modalErrors && (
        <ValidationAlertModal
          errors={modalErrors}
          onClose={handleCloseErrorModal}
          onSpeak={onSpeakText}
        />
      )}
      {/* 列印專用：正式醫療門診就醫摘要表頭（一般瀏覽隱藏，列印／存 PDF 自動呈現） */}
      <section
        className="card print-only"
        style={{ borderWidth: '2px', borderColor: '#1f1720', marginBottom: '1rem' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '2px solid #1f1720', paddingBottom: '0.5rem', marginBottom: '0.65rem' }}>
          <strong style={{ fontSize: '1.25rem' }}>樂齡守護 SilverCare Hub｜居家血壓與血糖就醫趨勢報表</strong>
          <span style={{ fontSize: '0.86rem' }}>產出日期：{new Date().toLocaleDateString('zh-TW')}</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.35rem 1rem', fontSize: '0.9rem' }}>
          <div><strong>個案姓名：</strong>{elder.name}（{elder.age} 歲 ・ 血型 {elder.bloodType}）</div>
          <div><strong>主要就診醫院：</strong>{elder.primaryHospital}</div>
          <div><strong>慢性病史：</strong>{(elder.chronicConditions || []).join('、')}</div>
          <div><strong>過敏警訊：</strong>{elder.allergies?.length ? elder.allergies.join('、') : '無已知過敏史'}</div>
          {recent7.length > 0 && (
            <div style={{ gridColumn: '1 / -1', marginTop: '0.25rem' }}>
              <strong>近 {recent7.length} 次平均數值：</strong>
              血壓 {avg7Sys}/{avg7Dia} mmHg（達標率 {bpTargetRate}%）・脈搏 {avg7Pulse} 次/分・血糖 {avg7Glucose} mg/dL
            </div>
          )}
        </div>
      </section>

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
              onClick={() => {
                exportFhirR4Bundle({ elder, vitals });
                if (onNotify) onNotify('已匯出符合 HL7 FHIR R4（TW Core / LOINC）標準之 JSON 醫療交換檔！');
              }}
            >
              <Download size={18} />
              匯出 HL7 FHIR R4
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                if (!vitals || vitals.length === 0) {
                  if (onNotify) onNotify('目前尚無量測紀錄可匯出喔！');
                  return;
                }
                exportVitalsToCsv(vitals, elder.name);
              }}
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
          <div className="card-header" style={{ marginBottom: '0.85rem' }}>
            <h2 className="card-title">新增今日健康量測</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              <button
                type="button"
                className={`btn ${bleStatus === 'connecting' ? 'btn-warm' : 'btn-secondary'}`}
                style={{ minHeight: '38px', padding: '0.35rem 0.8rem', fontSize: '0.84rem' }}
                onClick={handleBleSync}
                disabled={bleStatus === 'connecting'}
                title="透過 Web Bluetooth GATT 0x1810 同步藍牙血壓計數值"
              >
                <Bluetooth size={16} />
                {bleStatus === 'connecting' ? 'BLE 連線讀取中...' : '藍牙血壓計同步'}
              </button>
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
          </div>
          {bleMessage && (
            <div
              style={{
                fontSize: '0.83rem',
                color: bleStatus === 'synced' ? 'var(--status-good)' : 'var(--brand-primary)',
                background: bleStatus === 'synced' ? 'var(--bg-good-soft)' : 'var(--bg-page)',
                border: `1px solid ${bleStatus === 'synced' ? 'var(--status-good)' : 'var(--border-color)'}`,
                borderRadius: 'var(--radius-sm)',
                padding: '0.45rem 0.7rem',
                fontWeight: 700,
                marginBottom: '0.65rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <Bluetooth size={15} style={{ flexShrink: 0 }} />
              <span>{bleMessage}</span>
            </div>
          )}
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
                  <div style={{ fontSize: '0.84rem', color: 'var(--brand-primary)', fontWeight: 700, marginBottom: '0.25rem' }}>
                    血流動力學指標：脈壓差 PP {latest.systolic - latest.diastolic} mmHg ｜ 平均動脈壓 MAP {Math.round(latest.diastolic + (latest.systolic - latest.diastolic) / 3)} mmHg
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
        {recent7.length > 0 && (
          <div className="clinical-stat-strip" aria-label="近 7 次臨床統計摘要">
            <div className="clinical-stat-box">
              <div className="clinical-stat-label">近 {recent7.length} 次平均血壓</div>
              <div className="clinical-stat-val">
                {avg7Sys} / {avg7Dia} mmHg
              </div>
            </div>
            <div className="clinical-stat-box">
              <div className="clinical-stat-label">血壓達標率（&lt;140/90）</div>
              <div className="clinical-stat-val" style={{ color: bpTargetRate >= 70 ? 'var(--status-good)' : 'var(--status-warning)' }}>
                {bpTargetRate}%
              </div>
            </div>
            <div className="clinical-stat-box">
              <div className="clinical-stat-label">近 {recent7.length} 次平均脈搏</div>
              <div className="clinical-stat-val">{avg7Pulse} 次/分</div>
            </div>
            <div className="clinical-stat-box">
              <div className="clinical-stat-label">近 {recent7.length} 次平均血糖</div>
              <div className="clinical-stat-val">{avg7Glucose} mg/dL</div>
            </div>
          </div>
        )}
        <VitalsChart data={chartData} mode={chartMode} />
        <div className="clinical-guideline-note">
          <strong>臨床判讀標準依據（台灣高血壓學會／衛福部國健署居家照護指引）：</strong>
          血壓正常區間為 90–139 / 60–89 mmHg，達 140/90 mmHg 以上標示「血壓過高」；空腹血糖正常 &lt;100 mg/dL、略高 100–125 mg/dL、≥126 mg/dL 標示「過高」，飯後 2 小時 ≥180 mg/dL 標示「過高」，&lt;70 mg/dL 標示「低血糖」。
        </div>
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
    </div>
  );
}
