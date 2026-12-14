import React, { useState } from 'react';
import { Phone, Plus, Trash2, UserPlus, Users, X } from 'lucide-react';

/**
 * 新增守護對象 與 新增家人／聯絡人 統一管理彈窗
 */
export default function ProfileManageModal({
  initialTab = 'elder',
  activeElder,
  onAddElder,
  onAddFamilyContact,
  onDeleteFamilyContact,
  onClose,
}) {
  const [tab, setTab] = useState(initialTab);

  // 新增守護對象表單
  const [elderForm, setElderForm] = useState({
    name: '',
    nickname: '',
    age: '75',
    bloodType: 'A 型',
    residence: '台北市大安區',
    chronicConditions: '高血壓',
    allergies: '',
    primaryHospital: '台大醫院 老年醫學門診',
  });

  // 新增家人／聯絡人表單
  const [familyForm, setFamilyForm] = useState({
    name: '',
    phone: '',
    relation: '家屬聯絡人',
  });

  const handleElderSubmit = (e) => {
    e.preventDefault();
    if (!elderForm.name.trim()) return;
    const conditions = elderForm.chronicConditions
      .split(/[、,，]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const allergies = elderForm.allergies
      .split(/[、,，]/)
      .map((s) => s.trim())
      .filter(Boolean);

    onAddElder({
      id: `elder-${Date.now()}`,
      name: elderForm.name.trim(),
      nickname: elderForm.nickname.trim() || `${elderForm.name.trim()}長輩`,
      age: Number(elderForm.age) || 75,
      bloodType: elderForm.bloodType,
      residence: elderForm.residence.trim() || '台北市',
      chronicConditions: conditions.length > 0 ? conditions : ['日常健康保健'],
      allergies,
      primaryHospital: elderForm.primaryHospital.trim() || '住家附近診所',
      emergencyContacts: activeElder?.emergencyContacts ? [...activeElder.emergencyContacts] : [],
    });
    onClose();
  };

  const handleFamilySubmit = (e) => {
    e.preventDefault();
    if (!familyForm.name.trim() || !familyForm.phone.trim()) return;
    onAddFamilyContact({
      id: `c-${Date.now()}`,
      name: familyForm.name.trim(),
      phone: familyForm.phone.trim(),
      relation: familyForm.relation.trim() || '家屬聯絡人',
    });
    setFamilyForm({ name: '', phone: '', relation: '家屬聯絡人' });
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="profile-modal-title" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: '600px' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
          <h2 id="profile-modal-title" style={{ margin: 0, fontSize: '1.2rem', color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <UserPlus size={22} />
            新增守護對象與家人聯絡人
          </h2>
          <button type="button" className="btn btn-secondary" onClick={onClose} aria-label="關閉視窗">
            <X size={18} />
          </button>
        </div>

        {/* 切換頁籤 */}
        <div className="pill-group" style={{ marginBottom: '1rem' }}>
          <button
            type="button"
            className={`pill-btn ${tab === 'elder' ? 'active' : ''}`}
            onClick={() => setTab('elder')}
          >
            <UserPlus size={15} />
            新增守護對象
          </button>
          <button
            type="button"
            className={`pill-btn ${tab === 'family' ? 'active' : ''}`}
            onClick={() => setTab('family')}
          >
            <Users size={15} />
            新增家人聯絡人（{activeElder?.name}）
          </button>
        </div>

        {tab === 'elder' ? (
          <form onSubmit={handleElderSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="elder-name">長輩姓名 *</label>
                <input
                  id="elder-name"
                  className="input"
                  required
                  placeholder="例如：陳大明"
                  value={elderForm.name}
                  onChange={(e) => setElderForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="elder-nick">親切稱呼（栗嘻嘻問候用）</label>
                <input
                  id="elder-nick"
                  className="input"
                  placeholder="例如：大明爺爺"
                  value={elderForm.nickname}
                  onChange={(e) => setElderForm((p) => ({ ...p, nickname: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="elder-age">年齡 *</label>
                <input
                  id="elder-age"
                  type="number"
                  min="40"
                  max="120"
                  required
                  className="input"
                  value={elderForm.age}
                  onChange={(e) => setElderForm((p) => ({ ...p, age: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="elder-blood">血型</label>
                <select
                  id="elder-blood"
                  className="select"
                  value={elderForm.bloodType}
                  onChange={(e) => setElderForm((p) => ({ ...p, bloodType: e.target.value }))}
                >
                  <option value="O 型">O 型</option>
                  <option value="A 型">A 型</option>
                  <option value="B 型">B 型</option>
                  <option value="AB 型">AB 型</option>
                  <option value="待確認">待確認</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="elder-res">居住區域</label>
                <input
                  id="elder-res"
                  className="input"
                  placeholder="例如：新北市板橋區"
                  value={elderForm.residence}
                  onChange={(e) => setElderForm((p) => ({ ...p, residence: e.target.value }))}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="elder-chronic">慢性病史（多項可用頓號、逗號隔開）</label>
              <input
                id="elder-chronic"
                className="input"
                placeholder="例如：高血壓、糖尿病"
                value={elderForm.chronicConditions}
                onChange={(e) => setElderForm((p) => ({ ...p, chronicConditions: e.target.value }))}
              />
            </div>

            <div className="field">
              <label htmlFor="elder-allergy">過敏藥物／過敏原（會自動顯示在用藥頁最上方提醒）</label>
              <input
                id="elder-allergy"
                className="input"
                placeholder="例如：盤尼西林、阿斯匹靈（無過敏可留空）"
                value={elderForm.allergies}
                onChange={(e) => setElderForm((p) => ({ ...p, allergies: e.target.value }))}
              />
            </div>

            <div className="field">
              <label htmlFor="elder-hosp">主要就診醫院</label>
              <input
                id="elder-hosp"
                className="input"
                placeholder="例如：榮總 高齡醫學門診"
                value={elderForm.primaryHospital}
                onChange={(e) => setElderForm((p) => ({ ...p, primaryHospital: e.target.value }))}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                取消
              </button>
              <button type="submit" className="btn btn-primary">
                <Plus size={18} />
                建立並切換此守護對象
              </button>
            </div>
          </form>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <form onSubmit={handleFamilySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="fam-name">家人姓名與稱謂 *</label>
                  <input
                    id="fam-name"
                    className="input"
                    required
                    placeholder="例如：林大華（孫子）"
                    value={familyForm.name}
                    onChange={(e) => setFamilyForm((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label htmlFor="fam-phone">聯絡電話 *</label>
                  <input
                    id="fam-phone"
                    type="tel"
                    className="input"
                    required
                    placeholder="例如：0918-888-999"
                    value={familyForm.phone}
                    onChange={(e) => setFamilyForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label htmlFor="fam-rel">角色／關係</label>
                  <select
                    id="fam-rel"
                    className="select"
                    value={familyForm.relation}
                    onChange={(e) => setFamilyForm((p) => ({ ...p, relation: e.target.value }))}
                  >
                    <option value="主要聯絡人">主要聯絡人</option>
                    <option value="備援聯絡人">備援聯絡人</option>
                    <option value="家屬聯絡人">家屬聯絡人</option>
                    <option value="居家照護">居家照護</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="btn btn-primary">
                <Plus size={18} />
                新增至 {activeElder?.name} 的家人名單
              </button>
            </form>

            <div>
              <div style={{ fontWeight: 800, fontSize: '0.92rem', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                目前已登記家人與照護聯絡人（共 {activeElder?.emergencyContacts?.length || 0} 位）：
              </div>
              <div style={{ display: 'grid', gap: '0.45rem' }}>
                {(activeElder?.emergencyContacts || []).map((c) => (
                  <div
                    key={c.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      padding: '0.65rem 0.85rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-page)',
                    }}
                  >
                    <div>
                      <strong>{c.name}</strong>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {c.relation} ・ {c.phone}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <a
                        href={`tel:${c.phone.replace(/-/g, '')}`}
                        className="btn btn-secondary"
                        style={{ minHeight: '36px', padding: '0.25rem 0.65rem', fontSize: '0.82rem' }}
                      >
                        <Phone size={14} />
                        撥打
                      </a>
                      {(activeElder?.emergencyContacts?.length || 0) > 1 && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ minHeight: '36px', minWidth: '36px', padding: '0.25rem' }}
                          onClick={() => onDeleteFamilyContact(c.id)}
                          aria-label={`移除 ${c.name}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
