import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  Clock,
  Eye,
  HeartHandshake,
  MapPin,
  Mic,
  Palette,
  PhoneCall,
  RotateCcw,
  SlidersHorizontal,
  Type,
  UserRound,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  TAIWAN_CITIES,
  fetchDailyWeather,
  getCityById,
  getClothingAdvice,
  mapWeatherCode,
} from '../utils/weather';

const WEATHER_CITY_STORAGE_KEY = 'silvercare_weather_city_v1';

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
  elderResidence = '台北市大安區',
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
  onOpenVoiceAssistant,
  onOpenEmergency,
  onResetAccessibility,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [weatherModalOpen, setWeatherModalOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [selectedCityId, setSelectedCityId] = useState(() => {
    try {
      return localStorage.getItem(WEATHER_CITY_STORAGE_KEY) || 'taipei';
    } catch {
      return 'taipei';
    }
  });
  const cityInfo = getCityById(selectedCityId);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [liveWeather, setLiveWeather] = useState({
    temp: null,
    minTemp: null,
    maxTemp: null,
    code: 2,
    cityName: cityInfo.name,
    isLive: false,
  });
  const [weatherDemoMode, setWeatherDemoMode] = useState('auto');

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(WEATHER_CITY_STORAGE_KEY, selectedCityId);
    } catch {
      // ignore storage errors
    }
  }, [selectedCityId]);

  useEffect(() => {
    let active = true;
    const loadWeather = () => {
      setLoadingWeather(true);
      fetchDailyWeather({
        lat: cityInfo.lat,
        lon: cityInfo.lon,
        cityName: cityInfo.name,
      })
        .then((info) => {
          if (active) setLiveWeather(info);
        })
        .catch(() => {
          // 離線或連線受限時保留先前數值
        })
        .finally(() => {
          if (active) setLoadingWeather(false);
        });
    };
    loadWeather();
    const refreshTimer = setInterval(loadWeather, 15 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(refreshTimer);
    };
  }, [cityInfo.lat, cityInfo.lon, cityInfo.name]);

  const currentTemp = liveWeather.temp ?? 22;
  const displayTemp =
    weatherDemoMode === 'cold' ? 13 : weatherDemoMode === 'hot' ? 32 : currentTemp;
  const displayCode =
    weatherDemoMode === 'cold' ? 3 : weatherDemoMode === 'hot' ? 0 : liveWeather.code;
  const weatherMeta = mapWeatherCode(displayCode);
  const dressAdvice = getClothingAdvice(displayTemp);

  const handleSelectCity = (cityId) => {
    setSelectedCityId(cityId);
    setWeatherDemoMode('auto');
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
    <>
      <header className="accessibility-bar" role="banner">
        <div className="a11y-top-row">
          <div className="a11y-brand">
            <div className="brand-mark" aria-hidden="true">
              <HeartHandshake size={24} strokeWidth={2.3} />
            </div>
            <div>
              <div className="brand-title">樂齡守護 SilverCare Hub</div>
              <div className="brand-sub">銀髮智慧健康照護平台</div>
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
              onClick={() => setWeatherModalOpen(true)}
              title="點擊可查看並切換台灣各縣市即時氣溫"
              aria-label={`目前 ${cityInfo.name} ${displayTemp} 度 ${weatherMeta.label}，點擊可選擇各縣市氣溫`}
            >
              <span style={{ fontSize: '1.15rem', lineHeight: 1 }} aria-hidden="true">
                {weatherMeta.symbol}
              </span>
              <span>
                {cityInfo.name} {displayTemp}°C {weatherMeta.label}
                {weatherDemoMode !== 'auto' ? '（試看）' : ''}
              </span>
              <ChevronDown size={15} aria-hidden="true" />
            </button>

            <div className={`dress-pill dress-${dressAdvice.level}`} role="status">
              <span aria-hidden="true">{dressAdvice.icon}</span>
              <span>{dressAdvice.shortText}</span>
            </div>
          </div>
        </div>

        <div className="a11y-controls-row">
          <div className="a11y-controls" aria-label="主要檢視與快捷工具">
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

            {/* 側拉選單按鈕（集中收納顏色、字體大小、高對比、色盲模式、語速） */}
            <button
              type="button"
              className={`btn ${drawerOpen ? 'btn-primary' : 'btn-secondary'}`}
              style={{ minHeight: '38px', padding: '0.35rem 0.85rem', fontSize: '0.86rem' }}
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
            >
              <SlidersHorizontal size={16} />
              顏色／字體設定
            </button>

            {/* 語音辨識小幫手按鈕 */}
            <button
              type="button"
              className="btn btn-primary"
              style={{ minHeight: '38px', padding: '0.35rem 0.85rem', fontSize: '0.86rem' }}
              onClick={onOpenVoiceAssistant}
            >
              <Mic size={16} />
              語音找東西
            </button>

            {/* 語音播報按鈕 */}
            <button
              type="button"
              className={`btn ${isSpeaking ? 'btn-warm' : 'btn-secondary'}`}
              style={{ minHeight: '38px', padding: '0.35rem 0.85rem', fontSize: '0.86rem' }}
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
      </header>

      {/* 側拉設定抽屜（點擊「顏色／字體設定」後從右側滑出） */}
      {drawerOpen && (
        <div
          className="side-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="顏色與字體無障礙側拉設定選單"
          onClick={() => setDrawerOpen(false)}
        >
          <aside className="side-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="side-drawer-header">
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <SlidersHorizontal size={20} color="var(--brand-primary)" />
                顏色與字體設定
              </h2>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ minHeight: '38px', padding: '0.35rem 0.65rem' }}
                onClick={() => setDrawerOpen(false)}
                aria-label="關閉側拉選單"
              >
                <X size={18} />
              </button>
            </div>

            <div className="side-drawer-body">
              <div className="a11y-drawer-group">
                <div className="a11y-drawer-label">
                  <Palette size={15} style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
                  自選顏色主題
                </div>
                <div className="drawer-option-grid">
                  {THEME_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`btn ${colorTheme === t.id ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ minHeight: '42px', justifyContent: 'flex-start', padding: '0.4rem 0.75rem' }}
                      onClick={() => setColorTheme(t.id)}
                    >
                      <span
                        className="swatch-dot"
                        style={{ background: `linear-gradient(135deg, ${t.dotA} 55%, ${t.dotB} 55%)` }}
                      />
                      {t.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className={`btn ${isHighContrast ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ marginTop: '0.25rem', justifyContent: 'flex-start' }}
                  onClick={() => setColorTheme(isHighContrast ? 'pink-blossom' : 'high-contrast')}
                >
                  <Eye size={16} />
                  {isHighContrast ? '已開啟高對比黑金（點此恢復）' : '高對比黑金模式'}
                </button>
              </div>

              <div className="a11y-drawer-group">
                <div className="a11y-drawer-label">
                  <Type size={15} style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
                  字體大小（數字像素）
                </div>
                <div className="drawer-option-grid">
                  {FONT_OPTIONS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`btn ${fontSize === f.id ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ minHeight: '42px' }}
                      onClick={() => setFontSize(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="a11y-drawer-group">
                <div className="a11y-drawer-label">色盲／色覺障礙輔助</div>
                <div style={{ display: 'grid', gap: '0.4rem' }}>
                  {CVD_OPTIONS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`btn ${cvdMode === c.id ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ minHeight: '40px', justifyContent: 'flex-start', fontSize: '0.88rem' }}
                      onClick={() => setCvdMode(c.id)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="a11y-drawer-group">
                <div className="a11y-drawer-label">語音朗讀語速</div>
                <div className="drawer-option-grid">
                  <button
                    type="button"
                    className={`btn ${speechRate <= 0.8 ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ minHeight: '40px', fontSize: '0.86rem' }}
                    onClick={() => setSpeechRate(0.75)}
                  >
                    慢速 0.75x
                  </button>
                  <button
                    type="button"
                    className={`btn ${speechRate > 0.8 ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ minHeight: '40px', fontSize: '0.86rem' }}
                    onClick={() => setSpeechRate(0.92)}
                  >
                    標準 0.92x
                  </button>
                </div>
              </div>

              <button type="button" className="btn btn-secondary" onClick={onResetAccessibility}>
                <RotateCcw size={16} />
                恢復預設設定（櫻花粉 16px）
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* 各縣市即時氣溫查詢與設定彈窗 */}
      {weatherModalOpen &&
        createPortal(
          <div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="weather-city-modal-title"
            style={{ zIndex: 3100 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setWeatherModalOpen(false);
            }}
          >
            <div className="modal-panel" style={{ maxWidth: '560px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                <h2
                  id="weather-city-modal-title"
                  style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--brand-primary)' }}
                >
                  <MapPin size={22} />
                  選擇縣市查看即時氣溫
                </h2>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setWeatherModalOpen(false)}
                  aria-label="關閉縣市氣溫視窗"
                >
                  <X size={20} />
                </button>
              </div>

              {/* 目前選定縣市即時氣溫預覽 */}
              <div
                style={{
                  padding: '0.95rem 1.1rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-page)',
                  border: '2px solid var(--brand-primary)',
                  marginBottom: '1rem',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <span style={{ fontSize: '2rem', lineHeight: 1 }} aria-hidden="true">
                    {weatherMeta.symbol}
                  </span>
                  <div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>
                      {cityInfo.name} {loadingWeather ? '更新中...' : `${displayTemp}°C ${weatherMeta.label}`}
                      {weatherDemoMode !== 'auto' ? '（試看模式）' : ''}
                    </div>
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                      {dressAdvice.icon} {dressAdvice.shortText}
                    </div>
                  </div>
                </div>
              </div>

              {/* 台灣各縣市選單 */}
              <div style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                點選縣市即可即時查詢並設為上方顯示城市（預設台北市）：
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))',
                  gap: '0.45rem',
                  marginBottom: '1rem',
                }}
              >
                {TAIWAN_CITIES.map((city) => {
                  const isActive = city.id === selectedCityId && weatherDemoMode === 'auto';
                  return (
                    <button
                      key={city.id}
                      type="button"
                      className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ minHeight: '42px', padding: '0.35rem 0.5rem', fontSize: '0.9rem', justifyContent: 'center' }}
                      onClick={() => handleSelectCity(city.id)}
                    >
                      {city.name}
                    </button>
                  );
                })}
              </div>

              {/* 報告示範用：試看天冷／炎熱穿著提醒 */}
              <div
                style={{
                  paddingTop: '0.75rem',
                  borderTop: '1px solid var(--border-color)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  <button
                    type="button"
                    className={`btn ${weatherDemoMode === 'auto' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ minHeight: '34px', padding: '0.2rem 0.65rem', fontSize: '0.82rem' }}
                    onClick={() => setWeatherDemoMode('auto')}
                  >
                    即時氣溫
                  </button>
                  <button
                    type="button"
                    className={`btn ${weatherDemoMode === 'cold' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ minHeight: '34px', padding: '0.2rem 0.65rem', fontSize: '0.82rem' }}
                    onClick={() => setWeatherDemoMode('cold')}
                  >
                    試看天冷 13°C
                  </button>
                  <button
                    type="button"
                    className={`btn ${weatherDemoMode === 'hot' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ minHeight: '34px', padding: '0.2rem 0.65rem', fontSize: '0.82rem' }}
                    onClick={() => setWeatherDemoMode('hot')}
                  >
                    試看炎熱 32°C
                  </button>
                </div>
                <button type="button" className="btn btn-primary" onClick={() => setWeatherModalOpen(false)}>
                  完成
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
