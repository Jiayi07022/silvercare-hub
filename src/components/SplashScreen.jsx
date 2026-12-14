import React, { useEffect, useRef, useState } from 'react';
import mascotHead from '../assets/mascot-head.png';

/**
 * 開啟網頁時的歡迎入場動畫（去背公仔大頭歡迎進場）
 */
export default function SplashScreen({ elderNickname, onFinish }) {
  const [fadingOut, setFadingOut] = useState(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFadingOut(true), 1750);
    const doneTimer = setTimeout(() => onFinishRef.current(), 2250);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  const handleSkip = () => {
    setFadingOut(true);
    setTimeout(() => onFinishRef.current(), 220);
  };

  return (
    <div
      className={`splash-overlay ${fadingOut ? 'splash-exit' : ''}`}
      role="status"
      aria-label="樂齡守護載入歡迎畫面"
    >
      <div className="splash-card">
        <div className="splash-mascot-float">
          <img
            src={mascotHead}
            alt="栗嘻嘻公仔"
            className="splash-mascot-img"
          />
        </div>
        <h1 className="splash-title">樂齡守護 SilverCare Hub</h1>
        <p className="splash-subtitle">
          栗嘻嘻正在為 <strong>{elderNickname}</strong> 準備今天的健康與用藥提醒⋯
        </p>
        <div className="splash-loader" aria-hidden="true">
          <div className="splash-loader-bar" />
        </div>
        <button type="button" className="btn btn-secondary splash-skip-btn" onClick={handleSkip}>
          立即進入首頁
        </button>
      </div>
    </div>
  );
}
