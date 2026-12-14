import React from 'react';
import { Eye, HeartHandshake, PhoneCall, UserRound, Users, Volume2, VolumeX } from 'lucide-react';

export default function AccessibilityBar({
  fontSize,
  setFontSize,
  highContrast,
  setHighContrast,
  userRole,
  setUserRole,
  isSpeaking,
  onToggleSpeakSummary,
  onOpenEmergency,
}) {
  return (
    <header className="accessibility-bar" role="banner">
      <div className="a11y-brand">
        <div className="brand-mark" aria-hidden="true">
          <HeartHandshake size={24} strokeWidth={2.3} />
        </div>
        <div>
          <div className="brand-title">樂齡守護 SilverCare Hub</div>
          <div className="brand-sub">銀髮智慧照護與健康陪伴平台</div>
        </div>
      </div>

      <div className="a11y-controls" aria-label="無障礙與檢視模式設定">
        {/* 雙視角切換：長輩簡易模式 vs 家屬照護模式 */}
        <div className="pill-group" role="group" aria-label="使用模式切換">
          <button
            type="button"
            className={`pill-btn ${userRole === 'senior' ? 'active' : ''}`}
            onClick={() => setUserRole('senior')}
            aria-pressed={userRole === 'senior'}
          >
            <UserRound size={16} />
            長輩模式
          </button>
          <button
            type="button"
            className={`pill-btn ${userRole === 'caregiver' ? 'active' : ''}`}
            onClick={() => setUserRole('caregiver')}
            aria-pressed={userRole === 'caregiver'}
          >
            <Users size={16} />
            家屬看板
          </button>
        </div>

        {/* 字體大小 3 段調整 */}
        <div className="pill-group" role="group" aria-label="字體大小切換">
          <button
            type="button"
            className={`pill-btn ${fontSize === 'normal' ? 'active' : ''}`}
            onClick={() => setFontSize('normal')}
            aria-label="標準字體"
          >
            A
          </button>
          <button
            type="button"
            className={`pill-btn ${fontSize === 'large' ? 'active' : ''}`}
            onClick={() => setFontSize('large')}
            aria-label="樂齡大字"
          >
            A+
          </button>
          <button
            type="button"
            className={`pill-btn ${fontSize === 'xlarge' ? 'active' : ''}`}
            onClick={() => setFontSize('xlarge')}
            aria-label="特大字體"
          >
            A++
          </button>
        </div>

        {/* 高對比模式 */}
        <button
          type="button"
          className={`btn ${highContrast ? 'btn-primary' : 'btn-secondary'}`}
          style={{ minHeight: '38px', padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
          onClick={() => setHighContrast((prev) => !prev)}
          aria-pressed={highContrast}
        >
          <Eye size={16} />
          {highContrast ? '護眼模式' : '高對比'}
        </button>

        {/* 語音播報按鈕 */}
        <button
          type="button"
          className={`btn ${isSpeaking ? 'btn-warm' : 'btn-secondary'}`}
          style={{ minHeight: '38px', padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
          onClick={onToggleSpeakSummary}
        >
          {isSpeaking ? <VolumeX size={16} /> : <Volume2 size={16} />}
          {isSpeaking ? '停止語音' : '語音播報'}
        </button>

        {/* 緊急 SOS 按鈕 */}
        <button type="button" className="btn btn-sos" onClick={onOpenEmergency}>
          <PhoneCall size={17} />
          緊急 SOS
        </button>
      </div>
    </header>
  );
}
