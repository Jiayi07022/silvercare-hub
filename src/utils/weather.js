// 即時天氣符號轉換、當日高低氣溫抓取與高齡長輩氣溫穿著提醒

const TAIWAN_CITY_COORDS = [
  { keywords: ['基隆'], name: '基隆', lat: 25.128, lon: 121.741 },
  { keywords: ['台北', '臺北'], name: '台北', lat: 25.033, lon: 121.565 },
  { keywords: ['新北', '板橋', '中和', '永和', '新店', '淡水', '三重'], name: '新北', lat: 25.012, lon: 121.465 },
  { keywords: ['桃園', '中壢'], name: '桃園', lat: 24.993, lon: 121.301 },
  { keywords: ['新竹'], name: '新竹', lat: 24.804, lon: 120.971 },
  { keywords: ['苗栗'], name: '苗栗', lat: 24.56, lon: 120.821 },
  { keywords: ['台中', '臺中'], name: '台中', lat: 24.147, lon: 120.674 },
  { keywords: ['彰化'], name: '彰化', lat: 24.051, lon: 120.516 },
  { keywords: ['南投'], name: '南投', lat: 23.915, lon: 120.686 },
  { keywords: ['雲林'], name: '雲林', lat: 23.709, lon: 120.431 },
  { keywords: ['嘉義'], name: '嘉義', lat: 23.48, lon: 120.449 },
  { keywords: ['台南', '臺南'], name: '台南', lat: 22.999, lon: 120.227 },
  { keywords: ['高雄'], name: '高雄', lat: 22.627, lon: 120.301 },
  { keywords: ['屏東'], name: '屏東', lat: 22.676, lon: 120.492 },
  { keywords: ['宜蘭'], name: '宜蘭', lat: 24.757, lon: 121.753 },
  { keywords: ['花蓮'], name: '花蓮', lat: 23.987, lon: 121.601 },
  { keywords: ['台東', '臺東'], name: '台東', lat: 22.758, lon: 121.144 },
];

export function resolveCityFromResidence(residence = '') {
  const matched = TAIWAN_CITY_COORDS.find((c) =>
    c.keywords.some((k) => String(residence).includes(k))
  );
  return matched || TAIWAN_CITY_COORDS[1]; // 預設台北
}

export function mapWeatherCode(code) {
  if (code === 0) return { symbol: '☀️', label: '晴朗' };
  if (code === 1 || code === 2) return { symbol: '🌤️', label: '晴時多雲' };
  if (code === 3) return { symbol: '☁️', label: '多雲陰天' };
  if (code === 45 || code === 48) return { symbol: '🌫️', label: '有霧' };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { symbol: '🌧️', label: '有雨' };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { symbol: '❄️', label: '寒冷' };
  }
  if (code >= 95) return { symbol: '⛈️', label: '雷陣雨' };
  return { symbol: '🌤️', label: '多雲' };
}

export function getClothingAdvice(tempC, minTemp = null, maxTemp = null) {
  const bigSwing =
    typeof minTemp === 'number' && typeof maxTemp === 'number' && maxTemp - minTemp >= 7;

  if (tempC <= 15) {
    return {
      level: 'cold',
      icon: '🧣',
      shortText: '偏冷注意保暖！請穿厚外套與圍巾',
    };
  }
  if (tempC <= 20) {
    return {
      level: 'cool',
      icon: '🧥',
      shortText: bigSwing
        ? '微涼且日夜溫差大，建議洋蔥式加外套'
        : '微涼防著涼，建議加件薄外套',
    };
  }
  if (tempC <= 27) {
    return {
      level: 'comfort',
      icon: '👕',
      shortText: bigSwing
        ? '目前舒適但早晚溫差大，出門帶件薄外套'
        : '溫度舒適，穿透氣棉質衣物即可',
    };
  }
  return {
    level: 'hot',
    icon: '👒',
    shortText: '氣溫偏高！穿淺色透氣衣並多喝水',
  };
}

export async function fetchDailyWeather({ lat, lon, cityName = '台北' } = {}) {
  const targetLat = typeof lat === 'number' ? lat : 25.033;
  const targetLon = typeof lon === 'number' ? lon : 121.565;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${targetLat}&longitude=${targetLon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=Asia%2FTaipei`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('Weather fetch failed');
  const data = await res.json();
  const temp = Math.round(data?.current?.temperature_2m);
  const code = Number(data?.current?.weather_code ?? 2);
  const minRaw = data?.daily?.temperature_2m_min?.[0];
  const maxRaw = data?.daily?.temperature_2m_max?.[0];
  const minTemp = Number.isFinite(Number(minRaw)) ? Math.round(Number(minRaw)) : null;
  const maxTemp = Number.isFinite(Number(maxRaw)) ? Math.round(Number(maxRaw)) : null;

  if (!Number.isFinite(temp)) throw new Error('Invalid temperature');
  return { temp, minTemp, maxTemp, code, cityName, isLive: true };
}
