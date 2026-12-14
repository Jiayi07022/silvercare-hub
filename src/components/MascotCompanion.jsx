import React from 'react';
import { PhoneCall, Sparkles, Volume2, X } from 'lucide-react';
import mascotHead from '../assets/mascot-head.png';

/**
 * 栗嘻嘻公仔大頭（漂浮伴隨＋小愛心誇獎＋異常數值提醒彈窗）
 */
export default function MascotCompanion({
  popup,
  onOpenManualTip,
  onClosePopup,
  onSpeak,
  onOpenEmergency,
}) {
  return (
    <div className="mascot-dock no-print" aria-live="polite">
      {popup ? (
        <div
          className={`mascot-popup ${popup.severity === 'high' ? 'mascot-popup-high' : ''} ${
            popup.severity === 'notice' ? 'mascot-popup-notice' : ''
          }`}
          role="dialog"
          aria-label="栗嘻嘻語音與健康提醒"
        >
          <div className="mascot-popup-header">
            <div className="mascot-avatar-wrap talking">
              {popup.showHearts && (
                <div className="mascot-hearts" aria-hidden="true">
                  <span className="heart-particle h1">♥</span>
                  <span className="heart-particle h2">♥</span>
                  <span className="heart-particle h3">♥</span>
                  <span className="heart-particle h4">♥</span>
                </div>
              )}
              <img src={mascotHead} alt="栗嘻嘻公仔大頭" className="mascot-head-img" />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="mascot-name-tag">
                <Sparkles size={14} />
                栗嘻嘻說話中
              </div>
              <h3 className="mascot-popup-title">{popup.title}</h3>
            </div>
            <button
              type="button"
              className="mascot-close-btn"
              onClick={onClosePopup}
              aria-label="關閉栗嘻嘻提醒"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mascot-speech-bubble">
            <p style={{ margin: 0, lineHeight: 1.6 }}>{popup.message}</p>
            {popup.comparisons && popup.comparisons.length > 0 && (
              <ul className="mascot-diff-list">
                {popup.comparisons.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="mascot-popup-actions">
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: '40px', padding: '0.4rem 0.8rem', fontSize: '0.86rem' }}
              onClick={() =>
                onSpeak(
                  `${popup.title}。${popup.message}${
                    popup.comparisons?.length ? `比對結果：${popup.comparisons.join('；')}` : ''
                  }`
                )
              }
            >
              <Volume2 size={16} />
              聽栗嘻嘻說話
            </button>

            {popup.severity === 'high' && (
              <button
                type="button"
                className="btn btn-sos"
                style={{ minHeight: '40px', padding: '0.4rem 0.85rem', fontSize: '0.86rem' }}
                onClick={onOpenEmergency}
              >
                <PhoneCall size={15} />
                聯絡家屬 / SOS
              </button>
            )}

            <button
              type="button"
              className="btn btn-primary"
              style={{ minHeight: '40px', padding: '0.4rem 0.95rem', fontSize: '0.88rem' }}
              onClick={onClosePopup}
            >
              {popup.showHearts ? '謝謝栗嘻嘻 ♥' : '我知道了'}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="mascot-fab"
          onClick={onOpenManualTip}
          title="點我聽栗嘻嘻說話"
          aria-label="點選開啟栗嘻嘻守護提醒"
        >
          <div className="mascot-avatar-wrap floating">
            <img src={mascotHead} alt="漂浮栗嘻嘻公仔大頭" className="mascot-head-img" />
          </div>
          <span className="mascot-fab-pill">栗嘻嘻</span>
        </button>
      )}
    </div>
  );
}
