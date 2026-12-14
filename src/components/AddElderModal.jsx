import React, { useState } from 'react';
import { ShieldPlus, X } from 'lucide-react';

export default function AddElderModal({ onClose, onAddElder }) {
  const [form, setForm] = useState({
    name: '',
    nickname: '',
    age: '75',
    bloodType: 'O 型',
    residence: '',
    primaryHospital: '',
    chronicText: '',
    allergyText: '',
  });
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      setErrorMsg('請填寫守護對象姓名喔！');
      return;
    }

    const parsedAge = Number(form.age);
    const safeAge = Number.isFinite(parsedAge) && parsedAge >= 1 && parsedAge <= 120 ? Math.round(parsedAge) : 75;

    const splitList = (str) =>
      str
        .split(/[、,，\n]/)
        .map((s) => s.trim())
        .filter(Boolean);

    const chronicConditions = splitList(form.chronicText);
    const allergies = splitList(form.allergyText);

    onAddElder({
      id: `elder-${Date.now()}`,
      name: trimmedName,
      nickname: form.nickname.trim() || trimmedName,
      age: safeAge,
      bloodType: form.bloodType || '未知',
      residence: form.residence.trim() || '未填寫居住區域',
      primaryHospital: form.primaryHospital.trim() || '尚未設定主要就診醫院',
      chronicConditions: chronicConditions.length > 0 ? chronicConditions : ['一般健康保養'],
      allergies,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="add-elder-title">
      <div className="modal-panel" style={{ maxWidth: '580px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
          <h2
            id="add-elder-title"
            style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--brand-primary)' }}
          >
            <ShieldPlus size={24} />
            新增守護對象檔案
          </h2>
          <button type="button" className="btn btn-secondary" onClick={onClose} aria-label="關閉視窗">
            <X size={20} />
          </button>
        </div>

        <p style={{ margin: '0 0 1rem', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
          可為家中多位長輩建立獨立檔案，新增後可隨時於左側選單或首頁切換守護對象。
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="elder-name">長輩姓名 *</label>
              <input
                id="elder-name"
                className="input"
                placeholder="例如：陳大明"
                value={form.name}
                onChange={(e) => {
                  setForm((p) => ({ ...p, name: e.target.value }));
                  setErrorMsg('');
                }}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="elder-nickname">平時稱呼／暱稱</label>
              <input
                id="elder-nickname"
                className="input"
                placeholder="例如：大明爺爺（留空則同姓名）"
                value={form.nickname}
                onChange={(e) => setForm((p) => ({ ...p, nickname: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="elder-age">年齡（歲）</label>
              <input
                id="elder-age"
                type="number"
                min="1"
                max="120"
                className="input"
                value={form.age}
                onChange={(e) => setForm((p) => ({ ...p, age: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="elder-blood">血型</label>
              <select
                id="elder-blood"
                className="select"
                value={form.bloodType}
                onChange={(e) => setForm((p) => ({ ...p, bloodType: e.target.value }))}
              >
                <option value="O 型">O 型</option>
                <option value="A 型">A 型</option>
                <option value="B 型">B 型</option>
                <option value="AB 型">AB 型</option>
                <option value="未知">未知</option>
              </select>
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="elder-residence">居住區域</label>
              <input
                id="elder-residence"
                className="input"
                placeholder="例如：新北市板橋區"
                value={form.residence}
                onChange={(e) => setForm((p) => ({ ...p, residence: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="elder-hospital">主要就診醫院</label>
              <input
                id="elder-hospital"
                className="input"
                placeholder="例如：亞東醫院 心臟內科"
                value={form.primaryHospital}
                onChange={(e) => setForm((p) => ({ ...p, primaryHospital: e.target.value }))}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="elder-chronic">慢性病史（多項請用「、」或逗號隔開）</label>
            <input
              id="elder-chronic"
              className="input"
              placeholder="例如：高血壓、糖尿病、退化性關節炎"
              value={form.chronicText}
              onChange={(e) => setForm((p) => ({ ...p, chronicText: e.target.value }))}
            />
          </div>

          <div className="field">
            <label htmlFor="elder-allergies">過敏藥物／過敏原（將自動顯示於用藥頁最上方提醒）</label>
            <input
              id="elder-allergies"
              className="input"
              placeholder="例如：阿斯匹靈、盤尼西林、花生（無過敏可留空）"
              value={form.allergyText}
              onChange={(e) => setForm((p) => ({ ...p, allergyText: e.target.value }))}
            />
          </div>

          {errorMsg && (
            <div style={{ color: 'var(--status-danger)', fontWeight: 700, fontSize: '0.92rem' }}>
              {errorMsg}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.25rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              取消
            </button>
            <button type="submit" className="btn btn-primary">
              <ShieldPlus size={18} />
              儲存並切換為此守護對象
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
