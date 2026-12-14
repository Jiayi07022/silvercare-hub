import React, { useState } from 'react';
import { CheckCircle2, Clock, Pill, Plus, Trash2, Volume2 } from 'lucide-react';
import { getMedAdherence } from '../utils/healthHelpers';

const SLOT_OPTIONS = [
  { key: 'morning', label: '早飯後', defaultTime: '08:00' },
  { key: 'noon', label: '午飯後', defaultTime: '12:30' },
  { key: 'evening', label: '晚飯後', defaultTime: '18:30' },
  { key: 'bedtime', label: '睡前', defaultTime: '21:30' },
];

export default function MedicationView({ medications, onToggleMed, onAddMed, onDeleteMed, onResetTodayMeds, onSpeakText }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    dosage: '',
    slot: 'morning',
    time: '08:00',
    purpose: '',
    note: '',
  });

  const adherence = getMedAdherence(medications);

  const handleSlotChange = (slotKey) => {
    const matched = SLOT_OPTIONS.find((s) => s.key === slotKey);
    setForm((prev) => ({
      ...prev,
      slot: slotKey,
      time: matched ? matched.defaultTime : prev.time,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const matched = SLOT_OPTIONS.find((s) => s.key === form.slot);
    onAddMed({
      ...form,
      name: form.name.trim(),
      dosage: form.dosage.trim() || '1 顆',
      slotLabel: matched ? matched.label : '早飯後',
      purpose: form.purpose.trim() || '日常醫囑用藥',
      note: form.note.trim() || '請搭配溫開水服用',
    });
    setForm({ name: '', dosage: '', slot: 'morning', time: '08:00', purpose: '', note: '' });
    setShowForm(false);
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
      </section>

      {/* 新增藥物表單 */}
      {showForm && (
        <section className="card" style={{ borderColor: 'var(--brand-primary)', borderWidth: '2px' }}>
          <h2 className="card-title" style={{ marginBottom: '0.9rem' }}>新增用藥提醒項目</h2>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="med-name">藥物名稱 *</label>
                <input
                  id="med-name"
                  className="input"
                  required
                  placeholder="例如：脈優 Norvasc"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="med-dosage">劑量／顆數</label>
                <input
                  id="med-dosage"
                  className="input"
                  placeholder="例如：半顆 / 5mg"
                  value={form.dosage}
                  onChange={(e) => setForm((p) => ({ ...p, dosage: e.target.value }))}
                />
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
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="med-purpose">主要用途</label>
                <input
                  id="med-purpose"
                  className="input"
                  placeholder="例如：血壓控制、護心保養"
                  value={form.purpose}
                  onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value }))}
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
              {items.map((med) => (
                <div key={med.id} className={`med-item ${med.takenToday ? 'taken' : ''}`}>
                  <div style={{ flex: '1 1 260px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                      <strong style={{ fontSize: '1.1rem' }}>{med.name}</strong>
                      <span className="tag">{med.dosage}</span>
                      <span className="tag">建議 {med.time}</span>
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

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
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
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
