import React, { useState } from 'react';
import { UserPlus } from 'lucide-react';

const RELATION_PRESETS = ['主要聯絡人', '子女', '配偶', '孫輩', '居家照護', '鄰居親友'];

export default function AddFamilyForm({ onAddFamily, onCancel }) {
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('子女');
  const [phone, setPhone] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    if (!trimmedName || !trimmedPhone) {
      setErrorMsg('請填寫家人姓名與聯絡電話喔！');
      return;
    }
    onAddFamily({
      id: `c-${Date.now()}`,
      name: trimmedName,
      relation: relation.trim() || '家人聯絡人',
      phone: trimmedPhone,
    });
    setName('');
    setPhone('');
    setRelation('子女');
    setErrorMsg('');
    if (onCancel) onCancel();
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        padding: '0.9rem',
        borderRadius: 'var(--radius-md)',
        background: 'var(--bg-page)',
        border: '1.5px solid var(--brand-primary)',
        marginBottom: '0.85rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
      }}
    >
      <div style={{ fontWeight: 800, color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
        <UserPlus size={18} />
        新增家人／常用聯絡人
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="family-name">姓名與稱謂 *</label>
          <input
            id="family-name"
            className="input"
            placeholder="例如：陳小華（孫女）"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setErrorMsg('');
            }}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="family-phone">聯絡電話 *</label>
          <input
            id="family-phone"
            type="tel"
            className="input"
            placeholder="例如：0911-222-333"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setErrorMsg('');
            }}
            required
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="family-relation">身分／關係</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.35rem' }}>
          {RELATION_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`btn ${relation === preset ? 'btn-primary' : 'btn-secondary'}`}
              style={{ minHeight: '32px', padding: '0.2rem 0.65rem', fontSize: '0.82rem' }}
              onClick={() => setRelation(preset)}
            >
              {preset}
            </button>
          ))}
        </div>
        <input
          id="family-relation"
          className="input"
          placeholder="可自訂關係，例如：備援聯絡人"
          value={relation}
          onChange={(e) => setRelation(e.target.value)}
        />
      </div>

      {errorMsg && (
        <div style={{ color: 'var(--status-danger)', fontWeight: 700, fontSize: '0.88rem' }}>
          {errorMsg}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            取消
          </button>
        )}
        <button type="submit" className="btn btn-primary">
          <UserPlus size={16} />
          儲存家人聯絡人
        </button>
      </div>
    </form>
  );
}
