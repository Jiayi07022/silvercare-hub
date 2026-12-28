import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  Pill,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { COMMON_ELDER_DRUGS } from '../data/initialData';
import {
  checkMedicationConflicts,
  evaluateMedicationDosage,
  getMedAdherence,
  getMedicationTimingStatus,
  scanMedicationListSafety,
} from '../utils/healthHelpers';
import PillGraphic, { PILL_STYLE_OPTIONS, inferPillAppearance } from './PillGraphic';

const DRUG_INFO_URL = 'https://www.drug.healthinfo.tw/';

const SLOT_OPTIONS = [
  { key: 'morning', label: '早飯後', defaultTime: '08:00' },
  { key: 'noon', label: '午飯後', defaultTime: '12:30' },
  { key: 'evening', label: '晚飯後', defaultTime: '18:30' },
  { key: 'bedtime', label: '睡前', defaultTime: '21:30' },
];

const DRUG_CATEGORIES = [...new Set(COMMON_ELDER_DRUGS.map((d) => d.category))];
const BLOCKED_NUMBER_KEYS = new Set(['e', 'E', '+', '-']);

function formatDosageDisplay(dosageMg, dosageCount) {
  const parts = [];
  if (dosageMg !== '' && dosageMg !== null && dosageMg !== undefined && Number(dosageMg) > 0) {
    parts.push(`${Number(dosageMg)} mg`);
  }
  if (dosageCount !== '' && dosageCount !== null && dosageCount !== undefined && Number(dosageCount) > 0) {
    parts.push(`${Number(dosageCount)} 顆`);
  }
  return parts.join(' ・ ') || '1 顆';
}

function compressImageToDataUrl(file, maxEdge = 360) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function getDaysUntil(isoDate) {
  if (!isoDate) return null;
  const target = new Date(`${isoDate}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export default function MedicationView({
  elder,
  medications,
  medResetTime = '00:00',
  onUpdateMedResetTime,
  refillInfo,
  onCompleteRefill,
  onUpdateRefillDate,
  onUploadMedPhoto,
  onToggleMed,
  onAddMed,
  onDeleteMed,
  onResetTodayMeds,
  onSpeakText,
  onNotify,
  onMascotWarn,
}) {
  const [showForm, setShowForm] = useState(false);
  const addFormRef = useRef(null);
  const [selectedPresetId, setSelectedPresetId] = useState('');
  const [nowTick, setNowTick] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (showForm && addFormRef.current) {
      addFormRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [showForm]);
  const [manualAppearance, setManualAppearance] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState(null);
  const [previewPhoto, setPreviewPhoto] = useState(null);

  const refillDaysLeft = getDaysUntil(refillInfo?.nextDate);

  const handlePhotoFileChange = async (medId, e) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadMedPhoto) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      onUploadMedPhoto(medId, dataUrl);
    } catch {
      if (onNotify) onNotify('照片讀取失敗，請選擇一般 JPG 或 PNG 圖片。');
    }
    e.target.value = '';
  };
  const [form, setForm] = useState({
    name: '',
    dosageMg: '',
    dosageCount: '1',
    pillAppearance: 'round-white',
    slot: 'morning',
    time: '08:00',
    purpose: '',
    note: '',
  });

  const adherence = getMedAdherence(medications);
  const listSafetyIssues = useMemo(
    () => scanMedicationListSafety(medications, elder),
    [medications, elder]
  );

  const liveDoseEval = useMemo(() => {
    if (!form.name.trim() && !form.dosageMg && !form.dosageCount) return null;
    return evaluateMedicationDosage(form.name, {
      dosageMg: form.dosageMg,
      dosageCount: form.dosageCount,
    });
  }, [form.name, form.dosageMg, form.dosageCount]);

  const liveConflicts = useMemo(
    () => (form.name.trim() ? checkMedicationConflicts(form, medications, elder) : { hasConflict: false, items: [] }),
    [form, medications, elder]
  );

  const handleSelectPresetDrug = (presetId) => {
    setSelectedPresetId(presetId);
    setManualAppearance(false);
    if (!presetId) {
      setForm({
        name: '',
        dosageMg: '',
        dosageCount: '1',
        pillAppearance: 'round-white',
        slot: 'morning',
        time: '08:00',
        purpose: '',
        note: '',
      });
      return;
    }
    if (presetId === '__custom__') {
      setForm((prev) => ({
        ...prev,
        name: '',
        dosageMg: '',
        dosageCount: '1',
        pillAppearance: 'round-white',
        purpose: '',
        note: '',
      }));
      return;
    }
    const drug = COMMON_ELDER_DRUGS.find((d) => d.id === presetId);
    if (!drug) return;
    const matchedSlot = SLOT_OPTIONS.find((s) => s.key === drug.slot);
    setForm({
      name: drug.name,
      dosageMg: drug.dosageMg ? String(drug.dosageMg) : '',
      dosageCount: drug.dosageCount ? String(drug.dosageCount) : '1',
      pillAppearance: drug.pillAppearance || inferPillAppearance(drug.name),
      slot: drug.slot,
      time: matchedSlot ? matchedSlot.defaultTime : '08:00',
      purpose: drug.purpose,
      note: drug.note,
    });
  };

  const handleCustomNameChange = (value) => {
    setForm((prev) => ({
      ...prev,
      name: value,
      pillAppearance: manualAppearance ? prev.pillAppearance : inferPillAppearance(value),
    }));
  };

  const handleLookupDrug = async (drugName) => {
    const keyword = (drugName || '').split('(')[0].trim();
    if (keyword && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(keyword);
        if (onNotify) {
          onNotify(`已複製「${keyword}」，已為您開啟全國藥品查詢網站可直接貼上搜尋！`);
        }
      } catch {
        // ignore clipboard block
      }
    }
    window.open(DRUG_INFO_URL, '_blank', 'noopener,noreferrer');
  };

  const handleSlotChange = (slotKey) => {
    const matched = SLOT_OPTIONS.find((s) => s.key === slotKey);
    setForm((prev) => ({
      ...prev,
      slot: slotKey,
      time: matched ? matched.defaultTime : prev.time,
    }));
  };

  const finalizeAddMed = (payload) => {
    onAddMed(payload);
    setForm({
      name: '',
      dosageMg: '',
      dosageCount: '1',
      pillAppearance: 'round-white',
      slot: 'morning',
      time: '08:00',
      purpose: '',
      note: '',
    });
    setSelectedPresetId('');
    setManualAppearance(false);
    setPendingSubmit(null);
    setShowForm(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const matched = SLOT_OPTIONS.find((s) => s.key === form.slot);
    const dosageMgNum = form.dosageMg !== '' ? Number(form.dosageMg) : null;
    const dosageCountNum = form.dosageCount !== '' ? Number(form.dosageCount) : 1;

    const payload = {
      name: form.name.trim(),
      dosageMg: dosageMgNum,
      dosageCount: dosageCountNum,
      dosage: formatDosageDisplay(dosageMgNum, dosageCountNum),
      pillAppearance: form.pillAppearance || inferPillAppearance(form.name),
      slot: form.slot,
      slotLabel: matched ? matched.label : '早飯後',
      time: form.time,
      purpose: form.purpose.trim() || '日常醫囑用藥',
      note: form.note.trim() || '請搭配溫開水服用',
    };

    const doseCheck = evaluateMedicationDosage(payload.name, {
      dosageMg: form.dosageMg,
      dosageCount: form.dosageCount,
    });
    const conflictCheck = checkMedicationConflicts(payload, medications, elder);

    if (doseCheck.level === 'danger' || conflictCheck.hasConflict || doseCheck.level === 'warning') {
      setPendingSubmit({ payload, doseCheck, conflictCheck });
      const warnTitle =
        doseCheck.level === 'danger'
          ? '用藥劑量異常警報！'
          : conflictCheck.hasConflict
            ? '偵測到用藥重複或衝突'
            : '用藥劑量提醒';
      const firstMsg =
        doseCheck.level === 'danger'
          ? doseCheck.message
          : conflictCheck.items[0]?.detail || doseCheck.message;
      if (onMascotWarn) {
        onMascotWarn({
          severity: doseCheck.level === 'danger' || conflictCheck.maxSeverity === 'danger' ? 'high' : 'notice',
          title: warnTitle,
          message: firstMsg,
        });
      }
      onSpeakText(`請注意！${warnTitle}。${firstMsg}`);
      return;
    }

    finalizeAddMed(payload);
  };

  const handleSpeakMeds = () => {
    const pending = medications.filter((m) => !m.takenToday);
    if (pending.length === 0) {
      onSpeakText('太棒了，今天的藥都已經全部吃完了。');
      return;
    }
    const listText = pending.map((m) => `${m.slotLabel}${m.time}的${m.name}`).join('、');
    onSpeakText(`今天還有 ${pending.length} 項藥物還沒服用，分別是：${listText}。`);
  };

  const handleNumericKeyDown = (e) => {
    if (BLOCKED_NUMBER_KEYS.has(e.key)) {
      e.preventDefault();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
      {/* 最上方過敏藥物／過敏原小驚嘆號提醒 */}
      {elder?.allergies && elder.allergies.length > 0 && (
        <section
          role="alert"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            padding: '0.85rem 1.1rem',
            borderRadius: 'var(--radius-md)',
            border: '2px solid var(--status-danger)',
            background: 'var(--bg-danger-soft)',
            color: 'var(--status-danger)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: '1 1 260px' }}>
            <AlertCircle size={24} strokeWidth={2.5} style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.98rem' }}>
                過敏藥物與過敏原提醒（開藥／領藥請務必留意！）
              </div>
              <div style={{ fontSize: '0.92rem', fontWeight: 700, marginTop: '0.15rem' }}>
                {elder.allergies.join('　｜　')}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ minHeight: '38px', padding: '0.3rem 0.75rem', fontSize: '0.84rem', borderColor: 'var(--status-danger)', color: 'var(--status-danger)' }}
            onClick={() => onSpeakText(`請注意過敏提醒：${elder.name}對${elder.allergies.join('、')}過敏，開藥與領藥時請務必告知醫師和藥師。`)}
          >
            <Volume2 size={16} />
            語音提醒
          </button>
        </section>
      )}

      {/* 服藥進度條摘要 */}
      <section className="card">
        <div className="card-header">
          <h1 className="card-title">
            <Pill size={24} color="var(--brand-secondary)" />
            用藥提醒與服藥打卡
          </h1>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={handleSpeakMeds}>
              <Volume2 size={18} />
              語音提醒未服藥物
            </button>
            <a
              href={DRUG_INFO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              <ExternalLink size={18} />
              全國藥品查詢網站
            </a>
            <button type="button" className="btn btn-secondary" onClick={onResetTodayMeds}>
              重置今日打卡
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
              <Plus size={18} />
              {showForm ? '收合表單' : '新增藥物'}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', fontWeight: 700 }}>
          <span>今日完成度：{adherence.taken} / {adherence.total} 項</span>
          <span style={{ color: 'var(--brand-primary)' }}>{adherence.percent}%</span>
        </div>
        <div
          style={{
            height: '14px',
            borderRadius: '999px',
            background: 'var(--bg-surface-alt)',
            overflow: 'hidden',
            border: '1px solid var(--border-color)',
          }}
        >
          <div
            style={{
              width: `${adherence.percent}%`,
              height: '100%',
              background: 'var(--brand-primary)',
              transition: 'width 0.25s ease',
            }}
          />
        </div>

        {/* 每日規定時間自動重置打卡設定 */}
        {onUpdateMedResetTime && (
          <div
            style={{
              marginTop: '0.85rem',
              padding: '0.7rem 0.9rem',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-page)',
              border: '1px solid var(--border-color)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.6rem',
              fontSize: '0.88rem',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
              <Clock size={17} color="var(--brand-primary)" />
              <label htmlFor="med-reset-time" style={{ fontWeight: 700 }}>
                每日自動重置打卡時間：
              </label>
              <input
                id="med-reset-time"
                type="time"
                className="input"
                style={{ width: 'auto', minHeight: '34px', padding: '0.2rem 0.55rem', fontWeight: 700 }}
                value={medResetTime}
                onChange={(e) => onUpdateMedResetTime(e.target.value)}
              />
              <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                {[
                  { time: '00:00', label: '午夜 00:00' },
                  { time: '05:00', label: '清晨 05:00' },
                  { time: '06:00', label: '早上 06:00' },
                ].map((preset) => (
                  <button
                    key={preset.time}
                    type="button"
                    className={`btn ${medResetTime === preset.time ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ minHeight: '32px', padding: '0.15rem 0.6rem', fontSize: '0.78rem' }}
                    onClick={() => onUpdateMedResetTime(preset.time)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
              每天 {medResetTime} 自動清空服藥紀錄，不會把昨天吃過的藥誤算成今天！
            </span>
          </div>
        )}

        {/* 用藥逾時紅燈警訊列 */}
        {(() => {
          const overdueMeds = medications.filter((m) => getMedicationTimingStatus(m, nowTick).state === 'overdue');
          if (overdueMeds.length === 0) return null;
          return (
            <div
              style={{
                marginTop: '0.85rem',
                padding: '0.75rem 0.95rem',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-danger-soft)',
                border: '1.5px solid var(--status-danger)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--status-danger)', fontWeight: 800, fontSize: '0.9rem' }}>
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <span>
                  目前有 {overdueMeds.length} 項藥物已逾時未服：{overdueMeds.map((m) => `${m.name}（${m.time}）`).join('、')}
                </span>
              </div>
              <span className="status-badge status-danger">逾時紅燈提醒</span>
            </div>
          );
        })()}

        {/* 即時用藥安全與交互作用掃描列 */}
        <div
          style={{
            marginTop: '0.9rem',
            padding: '0.75rem 0.95rem',
            borderRadius: 'var(--radius-sm)',
            border: `1.5px solid ${listSafetyIssues.length > 0 ? 'var(--status-warning)' : 'var(--status-good)'}`,
            background: listSafetyIssues.length > 0 ? 'var(--bg-warning-soft)' : 'var(--bg-accent-soft)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, fontSize: '0.94rem' }}>
            {listSafetyIssues.length > 0 ? (
              <>
                <AlertTriangle size={18} color="var(--status-warning)" />
                用藥安全掃描：發現 {listSafetyIssues.length} 項劑量或交互作用提醒
              </>
            ) : (
              <>
                <ShieldCheck size={18} color="var(--status-good)" />
                用藥安全掃描：目前藥單劑量皆在合理範圍，無重複或藥物衝突
              </>
            )}
          </div>
          {listSafetyIssues.length > 0 && (
            <ul style={{ margin: '0.45rem 0 0', paddingLeft: '1.2rem', fontSize: '0.88rem', display: 'grid', gap: '0.25rem' }}>
              {listSafetyIssues.map((issue) => (
                <li key={issue.id}>
                  <strong>{issue.title}：</strong>
                  {issue.detail}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* 慢性病連續處方箋領藥倒數提醒 */}
      {refillInfo && (
        <section
          className="card"
          style={{
            borderWidth: '2px',
            borderColor: refillDaysLeft !== null && refillDaysLeft <= 5 ? 'var(--status-warning)' : 'var(--border-strong)',
            background: refillDaysLeft !== null && refillDaysLeft <= 5 ? 'var(--bg-warning-soft)' : 'var(--bg-surface)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, fontSize: '1.02rem' }}>
                <CalendarClock size={20} color="var(--brand-primary)" />
                慢性病連續處方箋領藥提醒（{refillInfo.hospital}）
              </div>
              <div style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                下次領藥日：<strong>{refillInfo.nextDate}</strong>
                {refillDaysLeft !== null && (
                  <span
                    className={`status-badge ${refillDaysLeft <= 5 ? 'status-warning' : 'status-good'}`}
                    style={{ marginLeft: '0.5rem' }}
                  >
                    {refillDaysLeft <= 0 ? '已到領藥期間，請儘速領藥' : `還有 ${refillDaysLeft} 天`}
                  </span>
                )}
                {' ・ '}剩餘可領次數：<strong>{refillInfo.remainingCount} 次</strong>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
              <input
                type="date"
                className="input"
                aria-label="修改慢箋下次領藥日期"
                style={{ width: 'auto', minHeight: '40px', padding: '0.3rem 0.6rem' }}
                value={refillInfo.nextDate}
                onChange={(e) => onUpdateRefillDate && onUpdateRefillDate(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-primary"
                style={{ minHeight: '40px', padding: '0.35rem 0.85rem', fontSize: '0.86rem' }}
                onClick={onCompleteRefill}
              >
                <CheckCircle2 size={16} />
                已完成領藥（+28天）
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 新增藥物表單 */}
      {showForm && (
        <section
          ref={addFormRef}
          className="card"
          style={{
            borderColor: 'var(--brand-primary)',
            borderWidth: '2px',
            scrollMarginTop: 'calc(var(--header-height, 100px) + 1rem)',
          }}
        >
          <div className="card-header" style={{ marginBottom: '0.75rem' }}>
            <h2 className="card-title">新增用藥提醒項目</h2>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: '38px', padding: '0.35rem 0.8rem', fontSize: '0.85rem' }}
              onClick={() => handleLookupDrug(form.name)}
            >
              <Search size={16} />
              前往 drug.healthinfo.tw 查藥品
            </button>
          </div>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="med-name-select">藥品名稱 *（選取後自動帶入主要用途）</label>
                <select
                  id="med-name-select"
                  className="select"
                  required
                  value={selectedPresetId}
                  onChange={(e) => handleSelectPresetDrug(e.target.value)}
                >
                  <option value="">-- 請選擇藥品名稱 --</option>
                  {DRUG_CATEGORIES.map((category) => (
                    <optgroup key={category} label={category}>
                      {COMMON_ELDER_DRUGS.filter((d) => d.category === category).map((drug) => (
                        <option key={drug.id} value={drug.id}>
                          {drug.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                  <option value="__custom__">＋ 自行輸入其他藥品名稱</option>
                </select>
                {selectedPresetId === '__custom__' && (
                  <input
                    id="med-name-custom"
                    className="input"
                    required
                    placeholder="請輸入自訂藥品名稱，例如：阿斯匹靈、胃藥、維生素"
                    value={form.name}
                    onChange={(e) => handleCustomNameChange(e.target.value)}
                  />
                )}
              </div>

              <div className="field">
                <label htmlFor="med-purpose">主要用途（選藥後自動填入）</label>
                <input
                  id="med-purpose"
                  className="input"
                  placeholder="選取藥品後將自動帶入主要用途"
                  value={form.purpose}
                  onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value }))}
                />
              </div>

              <div className="field">
                <label htmlFor="med-pill-style">藥物外觀（選藥後自動帶出）</label>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    padding: '0.45rem 0.65rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-accent-soft)',
                    border: '1.5px solid var(--border-strong)',
                  }}
                >
                  <PillGraphic name={form.name} appearance={form.pillAppearance} size={48} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>
                      {PILL_STYLE_OPTIONS.find((o) => o.id === form.pillAppearance)?.label || '白色圓形錠'}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {form.name ? '已依藥名自動匹配外觀' : '選藥後自動顯示'}
                    </div>
                  </div>
                  <select
                    id="med-pill-style"
                    aria-label="手動微調藥物外觀"
                    className="select"
                    style={{ width: 'auto', minHeight: '36px', padding: '0.25rem 0.45rem', fontSize: '0.82rem' }}
                    value={form.pillAppearance}
                    onChange={(e) => {
                      setManualAppearance(true);
                      setForm((p) => ({ ...p, pillAppearance: e.target.value }));
                    }}
                  >
                    {PILL_STYLE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* 固定單位數字輸入：mg ＆ 顆數 */}
            <div className="form-grid">
              <div className="field">
                <label htmlFor="med-mg">單次劑量數字（固定 mg）</label>
                <div className={`unit-input-group ${liveDoseEval?.level === 'danger' ? 'input-error' : ''}`}>
                  <input
                    id="med-mg"
                    type="number"
                    inputMode="decimal"
                    step="0.25"
                    min="0"
                    placeholder="例如：5（無則留空）"
                    value={form.dosageMg}
                    onKeyDown={handleNumericKeyDown}
                    onChange={(e) => setForm((p) => ({ ...p, dosageMg: e.target.value }))}
                  />
                  <span className="unit-badge">mg</span>
                </div>
              </div>

              <div className="field">
                <label htmlFor="med-count">每次服用顆數（固定顆／半顆輸 0.5）</label>
                <div className={`unit-input-group ${liveDoseEval?.level === 'danger' ? 'input-error' : ''}`}>
                  <input
                    id="med-count"
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min="0.5"
                    max="20"
                    required
                    placeholder="例如：1 或 0.5"
                    value={form.dosageCount}
                    onKeyDown={handleNumericKeyDown}
                    onChange={(e) => setForm((p) => ({ ...p, dosageCount: e.target.value }))}
                  />
                  <span className="unit-badge">顆</span>
                </div>
              </div>

              <div className="field">
                <label htmlFor="med-slot">服用時段</label>
                <select
                  id="med-slot"
                  className="select"
                  value={form.slot}
                  onChange={(e) => handleSlotChange(e.target.value)}
                >
                  {SLOT_OPTIONS.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {liveDoseEval && (
              <div>
                <span className={`status-badge status-${liveDoseEval.level}`}>
                  {liveDoseEval.label}：{liveDoseEval.message}
                </span>
              </div>
            )}

            {liveConflicts.hasConflict && (
              <div className="error-banner" role="alert">
                <ShieldAlert size={20} style={{ flexShrink: 0 }} />
                <div>
                  <strong>偵測到與現有用藥可能衝突：</strong>
                  {liveConflicts.items.map((c, idx) => (
                    <div key={idx}>• {c.title}：{c.detail}</div>
                  ))}
                </div>
              </div>
            )}

            <div className="form-grid">
              <div className="field">
                <label htmlFor="med-time">提醒時間</label>
                <input
                  id="med-time"
                  type="time"
                  className="input"
                  value={form.time}
                  onChange={(e) => setForm((p) => ({ ...p, time: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="med-note">注意事項</label>
                <input
                  id="med-note"
                  className="input"
                  placeholder="例如：飯後配溫開水服用"
                  value={form.note}
                  onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>
                取消
              </button>
              <button type="submit" className="btn btn-primary">
                儲存並加入提醒
              </button>
            </div>
          </form>
        </section>
      )}

      {/* 分時段藥單卡片 */}
      {SLOT_OPTIONS.map((slot) => {
        const items = medications.filter((m) => m.slot === slot.key);
        if (items.length === 0) return null;
        return (
          <section key={slot.key} className="card">
            <h2 className="card-title" style={{ marginBottom: '0.9rem' }}>
              <Clock size={20} color="var(--brand-primary)" />
              {slot.label}
            </h2>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {items.map((med) => {
                const doseEval = evaluateMedicationDosage(
                  med.name,
                  med.dosageMg !== undefined || med.dosageCount !== undefined
                    ? { dosageMg: med.dosageMg, dosageCount: med.dosageCount }
                    : med.dosage
                );
                const timing = getMedicationTimingStatus(med, nowTick);
                const isOverdue = timing.state === 'overdue';
                return (
                  <div
                    key={med.id}
                    className={`med-item ${med.takenToday ? 'taken' : ''}`}
                    style={
                      isOverdue
                        ? { borderColor: 'var(--status-danger)', background: 'var(--bg-danger-soft)' }
                        : undefined
                    }
                  >
                    <div style={{ flex: '1 1 260px', display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                      {med.photoDataUrl ? (
                        <button
                          type="button"
                          onClick={() => setPreviewPhoto({ name: med.name, src: med.photoDataUrl })}
                          title="點擊放大檢視實體藥袋／藥丸照片"
                          style={{
                            border: '2px solid var(--brand-primary)',
                            borderRadius: '12px',
                            padding: 0,
                            overflow: 'hidden',
                            width: '56px',
                            height: '56px',
                            flexShrink: 0,
                            cursor: 'pointer',
                            background: '#fff',
                          }}
                        >
                          <img src={med.photoDataUrl} alt={`${med.name} 實體照片`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                        </button>
                      ) : (
                        <PillGraphic name={med.name} appearance={med.pillAppearance} size={52} />
                      )}
                      <div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
                          <strong style={{ fontSize: '1.1rem' }}>{med.name}</strong>
                          <span className="tag">{med.dosage}</span>
                          <span className="tag">建議 {med.time}</span>
                          <span className={`status-badge ${timing.badgeClass}`}>
                            {timing.label}
                          </span>
                          <span className={`status-badge status-${doseEval.level}`} title={doseEval.message}>
                            {doseEval.label}
                          </span>
                        </div>
                        <div style={{ marginTop: '0.25rem', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                          用途：{med.purpose} ・ 提醒：{med.note}
                        </div>
                        {med.takenToday && (
                          <div style={{ marginTop: '0.3rem', fontSize: '0.86rem', fontWeight: 700, color: 'var(--status-good)' }}>
                            ✓ 已於 {med.takenAt} 完成服藥打卡
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                      <label
                        className="btn btn-secondary"
                        title="上傳實體藥丸或藥袋照片方便長輩對照"
                        style={{ minHeight: '42px', padding: '0.4rem 0.75rem', fontSize: '0.84rem', cursor: 'pointer' }}
                      >
                        <Camera size={16} />
                        {med.photoDataUrl ? '換藥袋照' : '傳藥袋照'}
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => handlePhotoFileChange(med.id, e)}
                        />
                      </label>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        title="複製藥名並開啟全國藥品查詢 (drug.healthinfo.tw)"
                        style={{ minHeight: '42px', padding: '0.4rem 0.75rem', fontSize: '0.84rem' }}
                        onClick={() => handleLookupDrug(med.name)}
                      >
                        <ExternalLink size={16} />
                        查仿單
                      </button>
                      <button
                        type="button"
                        className={`btn ${med.takenToday ? 'btn-secondary' : 'btn-primary'}`}
                        onClick={() => onToggleMed(med.id)}
                      >
                        <CheckCircle2 size={18} />
                        {med.takenToday ? '取消打卡' : '確認已服藥'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        aria-label={`刪除 ${med.name}`}
                        onClick={() => onDeleteMed(med.id)}
                        style={{ minWidth: '44px', padding: '0.5rem' }}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* 實體藥袋／藥丸照片放大預覽彈窗 */}
      {previewPhoto && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setPreviewPhoto(null)}>
          <div className="modal-panel" style={{ maxWidth: '460px', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h3 style={{ margin: 0 }}>{previewPhoto.name}（實體藥丸／藥袋對照）</h3>
              <button type="button" className="btn btn-secondary" onClick={() => setPreviewPhoto(null)} aria-label="關閉預覽">
                <X size={18} />
              </button>
            </div>
            <img
              src={previewPhoto.src}
              alt={previewPhoto.name}
              style={{ width: '100%', maxHeight: '60vh', objectFit: 'contain', borderRadius: 'var(--radius-md)' }}
            />
          </div>
        </div>
      )}

      {/* 藥物劑量異常／用藥衝突確認彈窗 */}
      {pendingSubmit && (
        <div className="modal-backdrop" role="alertdialog" aria-modal="true" aria-labelledby="med-safety-title">
          <div className="modal-panel" style={{ borderColor: 'var(--status-danger)', borderWidth: '3px' }}>
            <h2 id="med-safety-title" style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--status-danger)' }}>
              <ShieldAlert size={26} />
              {pendingSubmit.doseCheck.level === 'danger' ? '劑量數值異常，已暫停加入！' : '用藥安全與衝突確認'}
            </h2>

            <div style={{ display: 'grid', gap: '0.65rem', marginBottom: '1.15rem' }}>
              {(pendingSubmit.doseCheck.level === 'danger' || pendingSubmit.doseCheck.level === 'warning') && (
                <div className="error-banner">
                  <AlertTriangle size={18} style={{ flexShrink: 0 }} />
                  <div>
                    <strong>{pendingSubmit.doseCheck.label}：</strong>
                    {pendingSubmit.doseCheck.message}
                  </div>
                </div>
              )}

              {pendingSubmit.conflictCheck.items.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '0.8rem 0.95rem',
                    borderRadius: 'var(--radius-sm)',
                    border: `1.5px solid ${item.severity === 'danger' ? 'var(--status-danger)' : 'var(--status-warning)'}`,
                    background: item.severity === 'danger' ? 'var(--bg-danger-soft)' : 'var(--bg-warning-soft)',
                  }}
                >
                  <strong>{item.title}</strong>
                  <div style={{ fontSize: '0.9rem', marginTop: '0.2rem' }}>{item.detail}</div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setPendingSubmit(null)}
              >
                返回修改／取消加入
              </button>
              {pendingSubmit.doseCheck.level !== 'danger' && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => finalizeAddMed(pendingSubmit.payload)}
                >
                  醫師已開立處方，仍要加入
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
