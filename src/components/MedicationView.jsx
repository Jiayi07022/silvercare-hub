import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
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
} from 'lucide-react';
import { COMMON_ELDER_DRUGS } from '../data/initialData';
import {
  checkMedicationConflicts,
  evaluateMedicationDosage,
  getMedAdherence,
  scanMedicationListSafety,
} from '../utils/healthHelpers';

const DRUG_INFO_URL = 'https://www.drug.healthinfo.tw/';

const SLOT_OPTIONS = [
  { key: 'morning', label: '早飯後', defaultTime: '08:00' },
  { key: 'noon', label: '午飯後', defaultTime: '12:30' },
  { key: 'evening', label: '晚飯後', defaultTime: '18:30' },
  { key: 'bedtime', label: '睡前', defaultTime: '21:30' },
];

const DRUG_CATEGORIES = [...new Set(COMMON_ELDER_DRUGS.map((d) => d.category))];

export default function MedicationView({
  elder,
  medications,
  onToggleMed,
  onAddMed,
  onDeleteMed,
  onResetTodayMeds,
  onSpeakText,
  onNotify,
  onMascotWarn,
}) {
  const [showForm, setShowForm] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState('');
  const [pendingSubmit, setPendingSubmit] = useState(null);
  const [form, setForm] = useState({
    name: '',
    dosage: '',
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

  const liveDoseEval = useMemo(
    () => (form.name.trim() || form.dosage.trim() ? evaluateMedicationDosage(form.name, form.dosage) : null),
    [form.name, form.dosage]
  );

  const liveConflicts = useMemo(
    () => (form.name.trim() ? checkMedicationConflicts(form, medications, elder) : { hasConflict: false, items: [] }),
    [form, medications, elder]
  );

  const handleSelectPresetDrug = (presetId) => {
    setSelectedPresetId(presetId);
    if (!presetId) {
      setForm({ name: '', dosage: '', slot: 'morning', time: '08:00', purpose: '', note: '' });
      return;
    }
    if (presetId === '__custom__') {
      setForm((prev) => ({ ...prev, name: '', purpose: '', dosage: '', note: '' }));
      return;
    }
    const drug = COMMON_ELDER_DRUGS.find((d) => d.id === presetId);
    if (!drug) return;
    const matchedSlot = SLOT_OPTIONS.find((s) => s.key === drug.slot);
    setForm({
      name: drug.name,
      dosage: drug.dosage,
      slot: drug.slot,
      time: matchedSlot ? matchedSlot.defaultTime : '08:00',
      purpose: drug.purpose,
      note: drug.note,
    });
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
    setForm({ name: '', dosage: '', slot: 'morning', time: '08:00', purpose: '', note: '' });
    setSelectedPresetId('');
    setPendingSubmit(null);
    setShowForm(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const matched = SLOT_OPTIONS.find((s) => s.key === form.slot);
    const payload = {
      ...form,
      name: form.name.trim(),
      dosage: form.dosage.trim() || '1 顆',
      slotLabel: matched ? matched.label : '早飯後',
      purpose: form.purpose.trim() || '日常醫囑用藥',
      note: form.note.trim() || '請搭配溫開水服用',
    };

    const doseCheck = evaluateMedicationDosage(payload.name, payload.dosage);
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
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

      {/* 新增藥物表單 */}
      {showForm && (
        <section className="card" style={{ borderColor: 'var(--brand-primary)', borderWidth: '2px' }}>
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
                    placeholder="請輸入自訂藥品名稱，例如：血壓藥"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  />
                )}
              </div>
              <div className="field">
                <label htmlFor="med-purpose">主要用途（選藥後自動填入，亦可微調）</label>
                <input
                  id="med-purpose"
                  className="input"
                  placeholder="選取藥品後將自動帶入主要用途"
                  value={form.purpose}
                  onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="med-dosage">劑量／顆數（自動偵測是否正常）</label>
                <input
                  id="med-dosage"
                  className={`input ${liveDoseEval?.level === 'danger' ? 'input-error' : ''}`}
                  placeholder="例如：5mg（半顆）"
                  value={form.dosage}
                  onChange={(e) => setForm((p) => ({ ...p, dosage: e.target.value }))}
                />
                {liveDoseEval && form.dosage.trim() && (
                  <span className={`status-badge status-${liveDoseEval.level}`} style={{ alignSelf: 'flex-start', marginTop: '0.15rem' }}>
                    {liveDoseEval.label}：{liveDoseEval.message}
                  </span>
                )}
              </div>
            </div>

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
                const doseEval = evaluateMedicationDosage(med.name, med.dosage);
                return (
                <div key={med.id} className={`med-item ${med.takenToday ? 'taken' : ''}`}>
                  <div style={{ flex: '1 1 260px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                      <strong style={{ fontSize: '1.1rem' }}>{med.name}</strong>
                      <span className="tag">{med.dosage}</span>
                      <span className="tag">建議 {med.time}</span>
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

                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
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
