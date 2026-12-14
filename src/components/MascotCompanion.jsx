import React from 'react';
import { PhoneCall, Sparkles, Volume2, X } from 'lucide-react';
import mascotHead from '../assets/mascot-head.png';

/**
 * 栗嘻嘻公仔大頭（漂浮伴隨＋漫畫雲朵對話框＋小愛心誇獎＋異常提醒）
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
          className={`mascot-cloud-stage ${popup.severity === 'high' ? 'mascot-popup-high' : ''} ${
            popup.severity === 'notice' ? 'mascot-popup-notice' : ''
          }`}
          role="dialog"
          aria-label="栗嘻嘻語音與健康提醒"
        >
          {/* 漫畫雲朵對話框 */}
          <div className="mascot-cloud-box">
            <svg
              className="mascot-cloud-svg"
              viewBox="0 0 400 240"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {/* 漫畫風格陰影雲朵 */}
              <path
                d="M 68 72 C 52 38, 108 16, 152 36 C 180 12, 258 14, 286 44 C 332 32, 378 66, 366 108 C 392 138, 372 192, 322 194 C 298 226, 224 230, 186 210 C 142 232, 74 218, 62 184 C 16 176, 12 118, 44 96 C 34 76, 48 64, 68 72 Z"
                transform="translate(6, 6)"
                fill="var(--cloud-shadow, rgba(56, 30, 40, 0.16))"
              />
              {/* 白色雲朵主體與手繪黑框 */}
              <path
                className="cloud-outline"
                d="M 68 72 C 52 38, 108 16, 152 36 C 180 12, 258 14, 286 44 C 332 32, 378 66, 366 108 C 392 138, 372 192, 322 194 C 298 226, 224 230, 186 210 C 142 232, 74 218, 62 184 C 16 176, 12 118, 44 96 C 34 76, 48 64, 68 72 Z"
                fill="var(--bg-surface)"
                stroke="var(--cloud-stroke, #1c1917)"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            <button
              type="button"
              className="mascot-cloud-close"
              onClick={onClosePopup}
              aria-label="關閉栗嘻嘻對話框"
            >
              <X size={17} />
            </button>

            <div className="mascot-cloud-content">
              <div className="mascot-name-tag">
                <Sparkles size={14} />
                栗嘻嘻說：
              </div>
              <h3 className="mascot-popup-title">{popup.title}</h3>

              <p className="mascot-cloud-msg">{popup.message}</p>

              {popup.comparisons && popup.comparisons.length > 0 && (
                <ul className="mascot-diff-list">
                  {popup.comparisons.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              )}

              <div className="mascot-popup-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ minHeight: '38px', padding: '0.35rem 0.75rem', fontSize: '0.84rem' }}
                  onClick={() =>
                    onSpeak(
                      `${popup.title}。${popup.message}${
                        popup.comparisons?.length ? `比對結果：${popup.comparisons.join('；')}` : ''
                      }`
                    )
                  }
                >
                  <Volume2 size={15} />
                  聽栗嘻嘻說
                </button>

                {popup.severity === 'high' && (
                  <button
                    type="button"
                    className="btn btn-sos"
                    style={{ minHeight: '38px', padding: '0.35rem 0.8rem', fontSize: '0.84rem' }}
                    onClick={onOpenEmergency}
                  >
                    <PhoneCall size={14} />
                    通知家屬
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ minHeight: '38px', padding: '0.35rem 0.9rem', fontSize: '0.85rem' }}
                  onClick={onClosePopup}
                >
                  {popup.showHearts ? '謝謝栗嘻嘻 ♥' : '我知道了'}
                </button>
              </div>
            </div>
          </div>

          {/* 連向栗嘻嘻大頭的兩顆漫畫小圓泡泡 */}
          <div className="cloud-trail" aria-hidden="true">
            <span className="cloud-dot cloud-dot-lg" />
            <span className="cloud-dot cloud-dot-sm" />
          </div>

          {/* 漂浮栗嘻嘻大頭＋小愛心 */}
          <div className="mascot-stage-avatar">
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
