import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Copy, Phone, QrCode, ShieldAlert, Trash2, UserPlus, X } from 'lucide-react';
import AddFamilyForm from './AddFamilyForm';

export default function EmergencyModal({
  elder,
  onClose,
  onSendEmergencyLog,
  onAddFamilyContact,
  onDeleteFamilyContact,
}) {
  const [alertSent, setAlertSent] = useState(false);
  const [showAddFamily, setShowAddFamily] = useState(false);
  const [qrFailed, setQrFailed] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);

  const medicalCardText = useMemo(() => {
    const contacts = (elder.emergencyContacts || [])
      .slice(0, 2)
      .map((c) => `${c.name}(${c.relation}) ${c.phone}`)
      .join(' / ');
    return [
      '【樂齡守護 急救醫療卡】',
      `姓名：${elder.name}（${elder.age}歲）`,
      `血型：${elder.bloodType || '未填寫'}`,
      `過敏：${elder.allergies?.length ? elder.allergies.join('、') : '無已知過敏'}`,
      `病史：${elder.chronicConditions?.length ? elder.chronicConditions.join('、') : '無'}`,
      `醫院：${elder.primaryHospital || '未填寫'}`,
      `聯絡人：${contacts || '未設定'}`,
    ].join('\n');
  }, [elder]);

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=6&data=${encodeURIComponent(medicalCardText)}`;

  const handleCopyMedicalCard = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(medicalCardText);
      }
      setCopiedCard(true);
      window.setTimeout(() => setCopiedCard(false), 2200);
    } catch {
      setCopiedCard(true);
      window.setTimeout(() => setCopiedCard(false), 2200);
    }
  };

  const handleDispatchAlert = () => {
    setAlertSent(true);
    onSendEmergencyLog();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="sos-title">
      <div className="modal-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 id="sos-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--status-danger)' }}>
            <ShieldAlert size={26} />
            緊急救援與醫療資訊卡
          </h2>
          <button type="button" className="btn btn-secondary" onClick={onClose} aria-label="關閉視窗">
            <X size={20} />
          </button>
        </div>

        {/* 一鍵模擬發送家屬緊急通知 */}
        <div
          style={{
            background: 'var(--bg-danger-soft)',
            border: '2px solid var(--status-danger)',
            borderRadius: 'var(--radius-md)',
            padding: '1rem',
            marginBottom: '1rem',
          }}
        >
          {alertSent ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontWeight: 700, color: 'var(--status-good)' }}>
              <CheckCircle2 size={22} />
              已模擬發送「緊急求助定位通知」給主要聯絡人（{elder.emergencyContacts[0]?.name || '家屬聯絡人'}），並寫入照護日誌！
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
              <div>
                <div style={{ fontWeight: 800, color: 'var(--status-danger)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <AlertTriangle size={18} />
                  需要立即協助嗎？
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  點擊按鈕將立即通知家屬與居家照護員並留下紀錄。
                </div>
              </div>
              <button type="button" className="btn btn-sos" onClick={handleDispatchAlert}>
                發送家屬求助通知
              </button>
            </div>
          )}
        </div>

        {/* 公共急救與長照專線 */}
        <div className="grid-2" style={{ marginBottom: '1rem' }}>
          <a href="tel:119" className="btn btn-sos" style={{ borderRadius: 'var(--radius-md)', justifyContent: 'center' }}>
            <Phone size={18} />
            撥打 119 救護車
          </a>
          <a href="tel:1966" className="btn btn-primary" style={{ justifyContent: 'center' }}>
            <Phone size={18} />
            撥打 1966 長照專線
          </a>
        </div>

        {/* 長輩緊急醫療識別卡 + 自動產生 QR Code（提供救護人員第一時間掃描閱讀） */}
        <div className="card" style={{ background: 'var(--bg-page)', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.7rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <QrCode size={18} color="var(--brand-primary)" />
              個案急救醫療卡（救護／門診掃碼即讀）
            </h3>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: '34px', padding: '0.25rem 0.65rem', fontSize: '0.8rem' }}
              onClick={handleCopyMedicalCard}
            >
              <Copy size={14} />
              {copiedCard ? '已複製醫療卡 ✓' : '複製醫療卡文字'}
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ flex: '1 1 260px', display: 'grid', gap: '0.42rem', fontSize: '0.92rem' }}>
              <div><strong>姓名 / 年齡：</strong>{elder.name}（{elder.age} 歲）</div>
              <div><strong>血型：</strong>{elder.bloodType}</div>
              <div><strong>居住區域：</strong>{elder.residence}</div>
              <div><strong>主要就診醫院：</strong>{elder.primaryHospital}</div>
              <div>
                <strong>慢性病史：</strong>
                {elder.chronicConditions.join('、')}
              </div>
              <div style={{ color: 'var(--status-danger)', fontWeight: 700 }}>
                <strong>藥物／食物過敏：</strong>
                {elder.allergies && elder.allergies.length > 0 ? elder.allergies.join('、') : '目前無過敏紀錄'}
              </div>
            </div>

            <div
              style={{
                flex: '0 0 auto',
                background: '#ffffff',
                border: '1.5px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                padding: '0.6rem',
                textAlign: 'center',
                minWidth: '154px',
              }}
            >
              {!qrFailed ? (
                <img
                  src={qrImageUrl}
                  alt={`${elder.name} 急救醫療卡 QR Code`}
                  width={136}
                  height={136}
                  style={{ display: 'block', margin: '0 auto', borderRadius: '6px' }}
                  onError={() => setQrFailed(true)}
                />
              ) : (
                <div style={{ width: '136px', height: '136px', display: 'grid', placeItems: 'center', fontSize: '0.78rem', color: 'var(--text-muted)', padding: '0.5rem' }}>
                  離線模式無法載入 QR 圖片，請使用上方「複製醫療卡文字」
                </div>
              )}
              <div style={{ marginTop: '0.35rem', fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                救護人員掃描即讀
              </div>
            </div>
          </div>
        </div>

        {/* 家屬緊急聯絡人 */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem', marginBottom: '0.65rem' }}>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>「{elder.nickname}」的家屬與照護團隊聯絡</h3>
            {onAddFamilyContact && (
              <button
                type="button"
                className="btn btn-primary"
                style={{ minHeight: '36px', padding: '0.3rem 0.75rem', fontSize: '0.85rem' }}
                onClick={() => setShowAddFamily((prev) => !prev)}
              >
                <UserPlus size={16} />
                {showAddFamily ? '收起表單' : '新增家人'}
              </button>
            )}
          </div>

          {showAddFamily && onAddFamilyContact && (
            <AddFamilyForm
              onAddFamily={(contact) => {
                onAddFamilyContact(contact);
                setShowAddFamily(false);
              }}
              onCancel={() => setShowAddFamily(false)}
            />
          )}

          <div style={{ display: 'grid', gap: '0.55rem' }}>
            {elder.emergencyContacts.length === 0 ? (
              <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-sm)', border: '1px dashed var(--border-color)', color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.92rem' }}>
                此個案尚未新增家人聯絡人，請點擊上方「新增家人」按鈕建立。
              </div>
            ) : (
              elder.emergencyContacts.map((contact) => (
                <div
                  key={contact.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    padding: '0.75rem 0.9rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-surface)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{contact.name}</div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      {contact.relation} ・ {contact.phone}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <a href={`tel:${contact.phone.replace(/-/g, '')}`} className="btn btn-secondary">
                      <Phone size={16} />
                      撥打
                    </a>
                    {onDeleteFamilyContact && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '0.45rem 0.55rem' }}
                        onClick={() => onDeleteFamilyContact(contact.id)}
                        aria-label={`移除 ${contact.name}`}
                        title="移除此聯絡人"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
