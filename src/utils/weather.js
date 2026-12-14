// 即時天氣符號轉換與高齡長輩氣溫穿著提醒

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

export function getClothingAdvice(tempC) {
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
      shortText: '微涼防著涼，建議加件薄外套',
    };
  }
  if (tempC <= 27) {
    return {
      level: 'comfort',
      icon: '👕',
      shortText: '溫度舒適，穿透氣棉質衣物即可',
    };
  }
  return {
    level: 'hot',
    icon: '👒',
    shortText: '氣溫偏高！穿淺色透氣衣並多喝水',
  };
}

export async function fetchTaipeiWeather() {
  const url =
    'https://api.open-meteo.com/v1/forecast?latitude=25.026&longitude=121.543&current=temperature_2m,weather_code&timezone=Asia%2FTaipei';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Weather fetch failed');
  const data = await res.json();
  const temp = Math.round(data?.current?.temperature_2m);
  const code = Number(data?.current?.weather_code ?? 2);
  if (!Number.isFinite(temp)) throw new Error('Invalid temperature');
  return { temp, code, isLive: true };
}
