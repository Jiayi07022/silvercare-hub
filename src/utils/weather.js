// 即時天氣符號轉換、當日高低氣溫抓取與高齡長輩氣溫穿著提醒

export const TAIWAN_CITIES = [
  { id: 'taipei', keywords: ['台北', '臺北'], name: '台北市', lat: 25.033, lon: 121.565 },
  { id: 'new-taipei', keywords: ['新北', '板橋', '中和', '永和', '新店', '淡水', '三重'], name: '新北市', lat: 25.012, lon: 121.465 },
  { id: 'keelung', keywords: ['基隆'], name: '基隆市', lat: 25.128, lon: 121.741 },
  { id: 'taoyuan', keywords: ['桃園', '中壢'], name: '桃園市', lat: 24.993, lon: 121.301 },
  { id: 'hsinchu', keywords: ['新竹'], name: '新竹市', lat: 24.804, lon: 120.971 },
  { id: 'miaoli', keywords: ['苗栗'], name: '苗栗縣', lat: 24.56, lon: 120.821 },
  { id: 'taichung', keywords: ['台中', '臺中'], name: '台中市', lat: 24.147, lon: 120.674 },
  { id: 'changhua', keywords: ['彰化'], name: '彰化縣', lat: 24.051, lon: 120.516 },
  { id: 'nantou', keywords: ['南投'], name: '南投縣', lat: 23.915, lon: 120.686 },
  { id: 'yunlin', keywords: ['雲林'], name: '雲林縣', lat: 23.709, lon: 120.431 },
  { id: 'chiayi', keywords: ['嘉義'], name: '嘉義市', lat: 23.48, lon: 120.449 },
  { id: 'tainan', keywords: ['台南', '臺南'], name: '台南市', lat: 22.999, lon: 120.227 },
  { id: 'kaohsiung', keywords: ['高雄'], name: '高雄市', lat: 22.627, lon: 120.301 },
  { id: 'pingtung', keywords: ['屏東'], name: '屏東縣', lat: 22.676, lon: 120.492 },
  { id: 'yilan', keywords: ['宜蘭'], name: '宜蘭縣', lat: 24.757, lon: 121.753 },
  { id: 'hualien', keywords: ['花蓮'], name: '花蓮縣', lat: 23.987, lon: 121.601 },
  { id: 'taitung', keywords: ['台東', '臺東'], name: '台東縣', lat: 22.758, lon: 121.144 },
];

export function getCityById(cityId = 'taipei') {
  return TAIWAN_CITIES.find((c) => c.id === cityId) || TAIWAN_CITIES[0];
}

export function resolveCityFromResidence(residence = '') {
  const matched = TAIWAN_CITIES.find((c) =>
    c.keywords.some((k) => String(residence).includes(k))
  );
  return matched || TAIWAN_CITIES[0]; // 預設台北市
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
