import React, { useEffect, useState } from 'react';
import { PhoneCall, Volume2, X } from 'lucide-react';
import mascotHead from '../assets/mascot-head.png';
import mascotHeadHappy from '../assets/mascot-head-happy.png';

/**
 * 栗嘻嘻公仔大頭（漂浮伴隨＋小巧置中漫畫雲朵對話框＋小愛心誇獎）
 */
export default function MascotCompanion({
  popup,
  fabHearts,
  onOpenManualTip,
  onClosePopup,
  onSpeak,
  onOpenEmergency,
}) {
  const [happyLoaded, setHappyLoaded] = useState(false);

  // 預先載入笑臉圖片，確保冒愛心切換表情時不會閃爍或短暫消失
  useEffect(() => {
    const img = new Image();
    img.onload = () => setHappyLoaded(true);
    img.src = mascotHeadHappy;
    if (img.complete) setHappyLoaded(true);
  }, []);

  const renderMascotHead = (isHappy, altText) => {
    const showHappy = Boolean(isHappy && happyLoaded);
    return (
      <>
        <img
          src={mascotHead}
          alt={altText}
          className="mascot-head-layer"
          style={{ opacity: showHappy ? 0 : 1 }}
        />
        <img
          src={mascotHeadHappy}
          alt=""
          aria-hidden="true"
          className="mascot-head-layer"
          onLoad={() => setHappyLoaded(true)}
          style={{ opacity: showHappy ? 1 : 0 }}
        />
      </>
    );
  };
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
          {/* 小巧置中漫畫雲朵對話框 */}
          <div className="mascot-cloud-box">
            <svg
              className="mascot-cloud-svg"
              viewBox="0 0 360 220"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {/* 漫畫陰影層 */}
              <path
                d="M 76 28 C 110 8, 175 6, 205 26 C 242 6, 308 16, 322 50 C 350 66, 352 126, 326 154 C 340 184, 294 210, 248 194 C 214 216, 146 216, 114 194 C 68 208, 22 184, 34 148 C 10 120, 14 58, 40 46 C 42 30, 58 24, 76 28 Z"
                transform="translate(5, 5)"
                fill="var(--cloud-shadow, rgba(56, 30, 40, 0.16))"
              />
              {/* 白色雲朵主體與手繪黑框 */}
              <path
                className="cloud-outline"
                d="M 76 28 C 110 8, 175 6, 205 26 C 242 6, 308 16, 322 50 C 350 66, 352 126, 326 154 C 340 184, 294 210, 248 194 C 214 216, 146 216, 114 194 C 68 208, 22 184, 34 148 C 10 120, 14 58, 40 46 C 42 30, 58 24, 76 28 Z"
                fill="var(--bg-surface)"
                stroke="var(--cloud-stroke, #1c1917)"
                strokeWidth="3"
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
              <X size={15} />
            </button>

            <div className="mascot-cloud-content">
              <h3 className="mascot-popup-title">{popup.title}</h3>
              <p className="mascot-cloud-msg">{popup.message}</p>

              {popup.comparisons && popup.comparisons.length > 0 && (
                <div className="mascot-diff-chip">{popup.comparisons[0]}</div>
              )}

              <div className="mascot-popup-actions">
                <button
                  type="button"
                  className="btn btn-secondary mascot-mini-btn"
                  onClick={() =>
                    onSpeak(
                      `${popup.title}。${popup.message}${
                        popup.comparisons?.length ? `。${popup.comparisons[0]}` : ''
                      }`
                    )
                  }
                >
                  <Volume2 size={14} />
                  唸給我聽
                </button>

                {popup.severity === 'high' && (
                  <button
                    type="button"
                    className="btn btn-sos mascot-mini-btn"
                    onClick={onOpenEmergency}
                  >
                    <PhoneCall size={14} />
                    通知家屬
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-primary mascot-mini-btn"
                  onClick={onClosePopup}
                >
                  我知道了
                </button>
              </div>
            </div>
          </div>

          {/* 連向栗嘻嘻大頭的兩顆漫畫小圓氣泡 */}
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
              {renderMascotHead(popup.showHearts, '栗嘻嘻公仔大頭')}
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
          <div className={`mascot-avatar-wrap ${fabHearts ? 'talking' : 'floating'}`}>
            {fabHearts && (
              <div className="mascot-hearts" aria-hidden="true">
                <span className="heart-particle h1">♥</span>
                <span className="heart-particle h2">♥</span>
                <span className="heart-particle h3">♥</span>
                <span className="heart-particle h4">♥</span>
              </div>
            )}
            {renderMascotHead(fabHearts, '漂浮栗嘻嘻公仔大頭')}
          </div>
          <span className="mascot-fab-pill">栗嘻嘻</span>
        </button>
      )}
    </div>
  );
}
