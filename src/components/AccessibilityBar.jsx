import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  HeartHandshake,
  Palette,
  PhoneCall,
  RotateCcw,
  UserRound,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { fetchTaipeiWeather, getClothingAdvice, mapWeatherCode } from '../utils/weather';

const THEME_OPTIONS = [
  { id: 'pink-blossom', label: '櫻花粉', dotA: '#d14d7f', dotB: '#fbe7ef' },
  { id: 'mint-choco', label: '薄荷綠', dotA: '#1a936f', dotB: '#6f4230' },
  { id: 'warm-milk', label: '奶茶色', dotA: '#c96a2b', dotB: '#f3ede2' },
  { id: 'ocean-calm', label: '海洋藍', dotA: '#1d5fa7', dotB: '#dbeafe' },
];

const CVD_OPTIONS = [
  { id: 'none', label: '一般色覺' },
  { id: 'rg', label: '紅綠色覺輔助（藍/橘）' },
  { id: 'by', label: '藍黃色覺輔助（青/紅）' },
  { id: 'mono', label: '全灰階高辨識' },
];

const FONT_OPTIONS = [
  { id: 'normal', label: '16px' },
  { id: 'large', label: '18px' },
  { id: 'xlarge', label: '20px' },
  { id: 'xxlarge', label: '24px' },
];

export default function AccessibilityBar({
  fontSize,
  setFontSize,
  colorTheme,
  setColorTheme,
  cvdMode,
  setCvdMode,
  speechRate,
  setSpeechRate,
  userRole,
  setUserRole,
  isSpeaking,
  onToggleSpeakSummary,
  onOpenEmergency,
  onResetAccessibility,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [liveWeather, setLiveWeather] = useState({ temp: 19, code: 2, isLive: false });
  const [weatherDemoMode, setWeatherDemoMode] = useState('auto'); // 'auto' | 'cold' | 'hot'

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    fetchTaipeiWeather()
      .then((info) => {
        if (active) setLiveWeather(info);
      })
      .catch(() => {
        // 離線或阻擋時維持預設參考氣溫
      });
    return () => {
      active = false;
    };
  }, []);

  const displayTemp =
    weatherDemoMode === 'cold' ? 13 : weatherDemoMode === 'hot' ? 32 : liveWeather.temp;
  const displayCode =
    weatherDemoMode === 'cold' ? 3 : weatherDemoMode === 'hot' ? 0 : liveWeather.code;
  const weatherMeta = mapWeatherCode(displayCode);
  const dressAdvice = getClothingAdvice(displayTemp);

  const cycleWeatherPreview = () => {
    setWeatherDemoMode((prev) => (prev === 'auto' ? 'cold' : prev === 'cold' ? 'hot' : 'auto'));
  };

  const formattedTime = now.toLocaleString('zh-TW', {
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const isHighContrast = colorTheme === 'high-contrast';

  return (
    <header className="accessibility-bar" role="banner">
      <div className="a11y-top-row">
        <div className="a11y-brand">
          <div className="brand-mark" aria-hidden="true">
            <HeartHandshake size={24} strokeWidth={2.3} />
          </div>
          <div>
            <div className="brand-title">樂齡守護 SilverCare Hub</div>
            <div className="brand-sub">銀髮智慧照護與健康陪伴平台</div>
          </div>
        </div>

        {/* 即時時間、天氣符號、溫度與穿著提醒 */}
        <div className="header-env-strip" aria-label="現在時間與天氣穿著提醒">
          <div className="env-pill">
            <Clock size={16} color="var(--brand-primary)" />
            <span>{formattedTime}</span>
          </div>

          <button
            type="button"
            className="env-pill env-weather-btn"
            onClick={cycleWeatherPreview}
            title="點擊可試看天冷／炎熱時的穿著提醒切換"
            aria-label={`目前天氣 ${weatherMeta.label} ${displayTemp} 度，點擊可試看不同溫度穿著提醒`}
          >
            <span style={{ fontSize: '1.15rem', lineHeight: 1 }} aria-hidden="true">
              {weatherMeta.symbol}
            </span>
            <span>
              台北 {displayTemp}°C {weatherMeta.label}
              {weatherDemoMode !== 'auto' ? '（試看）' : ''}
            </span>
          </button>

          <div className={`dress-pill dress-${dressAdvice.level}`} role="status">
            <span aria-hidden="true">{dressAdvice.icon}</span>
            <span>{dressAdvice.shortText}</span>
          </div>
        </div>
      </div>

      <div className="a11y-controls-row">
        <div className="a11y-controls" aria-label="無障礙與檢視模式設定">
          {/* 雙視角切換：長輩模式 vs 家屬看板 */}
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

          {/* 快速字體大小切換（數字像素） */}
          <div className="pill-group" role="group" aria-label="字體大小切換">
            {FONT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`pill-btn ${fontSize === opt.id ? 'active' : ''}`}
                onClick={() => setFontSize(opt.id)}
                aria-label={`字體大小 ${opt.label}`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* 長輩自選主題顏色（4 種柔和色系） */}
          <div className="pill-group" role="group" aria-label="自選顏色主題">
            {THEME_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`pill-btn ${colorTheme === t.id ? 'active' : ''}`}
                onClick={() => setColorTheme(t.id)}
                aria-pressed={colorTheme === t.id}
              >
                <span
                  className="swatch-dot"
                  style={{ background: `linear-gradient(135deg, ${t.dotA} 55%, ${t.dotB} 55%)` }}
                />
                {t.label}
              </button>
            ))}
          </div>

          {/* 高對比一鍵切換 */}
          <button
            type="button"
            className={`btn ${isHighContrast ? 'btn-primary' : 'btn-secondary'}`}
            style={{ minHeight: '38px', padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
            onClick={() => setColorTheme(isHighContrast ? 'pink-blossom' : 'high-contrast')}
            aria-pressed={isHighContrast}
          >
            <Eye size={16} />
            {isHighContrast ? '恢復預設色' : '高對比'}
          </button>

          {/* 展開更多無障礙設定（色盲輔助、換色、超大字體） */}
          <button
            type="button"
            className={`btn ${drawerOpen || cvdMode !== 'none' ? 'btn-warm' : 'btn-secondary'}`}
            style={{ minHeight: '38px', padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-expanded={drawerOpen}
          >
            <Accessibility size={16} />
            無障礙／換色
            {drawerOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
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
      </div>

      {/* 展開式無障礙與視覺偏好設定面板 */}
      {drawerOpen && (
        <div className="a11y-drawer" role="region" aria-label="進階無障礙與色彩設定面板">
          <div className="a11y-drawer-group">
            <div className="a11y-drawer-label">
              <Palette size={15} style={{ verticalAlign: 'middle', marginRight: '0.3rem' }} />
              網頁配色主題（更改顏色）
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`pill-btn ${colorTheme === t.id ? 'active' : ''}`}
                  style={{ border: '1px solid var(--border-strong)', background: colorTheme === t.id ? undefined : 'var(--bg-surface)' }}
                  onClick={() => setColorTheme(t.id)}
                >
                  <span className="swatch-dot" style={{ background: `linear-gradient(135deg, ${t.dotA} 50%, ${t.dotB} 50%)` }} />
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="a11y-drawer-group">
            <div className="a11y-drawer-label">色盲／色覺障礙友善模式（搭配符號識別）</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {CVD_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`pill-btn ${cvdMode === c.id ? 'active' : ''}`}
                  style={{ border: '1px solid var(--border-strong)', background: cvdMode === c.id ? undefined : 'var(--bg-surface)' }}
                  onClick={() => setCvdMode(c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="a11y-drawer-group">
            <div className="a11y-drawer-label">字體大小（16px – 24px）、語音速度與復原</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
              {FONT_OPTIONS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`pill-btn ${fontSize === f.id ? 'active' : ''}`}
                  style={{ border: '1px solid var(--border-strong)', background: fontSize === f.id ? undefined : 'var(--bg-surface)' }}
                  onClick={() => setFontSize(f.id)}
                >
                  {f.label}
                </button>
              ))}
              <button
                type="button"
                className={`pill-btn ${speechRate <= 0.8 ? 'active' : ''}`}
                style={{ border: '1px solid var(--border-strong)', background: speechRate <= 0.8 ? undefined : 'var(--bg-surface)' }}
                onClick={() => setSpeechRate(0.75)}
              >
                語音慢速 0.75x
              </button>
              <button
                type="button"
                className={`pill-btn ${speechRate > 0.8 ? 'active' : ''}`}
                style={{ border: '1px solid var(--border-strong)', background: speechRate > 0.8 ? undefined : 'var(--bg-surface)' }}
                onClick={() => setSpeechRate(0.92)}
              >
                語音標準 0.92x
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ minHeight: '36px', padding: '0.3rem 0.7rem', fontSize: '0.82rem' }}
                onClick={onResetAccessibility}
              >
                <RotateCcw size={14} />
                恢復預設粉色
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
