// Web Speech API 國語語音播報工具，協助視力退化或不方便閱讀文字的長輩

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking() {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

/**
 * 過濾所有表情符號與標點／裝飾符號，只保留自然文字與數字供語音播報，
 * 避免朗讀出「愛心、斜線、括號、冒號、波浪號」等符號名稱。
 */
export function sanitizeSpeechText(rawText) {
  if (!rawText) return '';
  return String(rawText)
    // 移除 Emoji 與變體選擇符
    .replace(/\p{Extended_Pictographic}/gu, ' ')
    .replace(/[\uFE0F\u200D]/g, '')
    // 常見單位與時間轉成自然口語
    .replace(/\b0?(\d{1,2}):00\b/g, '$1點')
    .replace(/\b0?(\d{1,2}):0?(\d{1,2})\b/g, '$1點$2分')
    .replace(/°C/gi, '度')
    .replace(/%/g, '趴')
    // 句尾停頓統一轉為逗號停頓，避免唸出驚嘆號／問號／冒號
    .replace(/[。！？!?；;：:]/g, '，')
    // 將括號、引號、斜線、箭頭、愛心、條列點、加減乘除等所有符號轉為空白停頓
    .replace(/[^\u4E00-\u9FFF\u3400-\u4DBFa-zA-Z0-9.，\s]/g, ' ')
    // 只保留數字之間的小數點（例如 0.5），移除其餘孤立句點
    .replace(/(?<!\d)\.(?!\d)/g, ' ')
    // 整理多餘空白與連續逗號
    .replace(/\s*，\s*/g, '，')
    .replace(/，{2,}/g, '，')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[，\s]+|[，\s]+$/g, '')
    .trim();
}

export function speakText(text, { rate = 0.92, onStart, onEnd, onError } = {}) {
  if (!isSpeechSupported()) {
    if (onError) onError('此瀏覽器不支援語音朗讀功能');
    return false;
  }

  const cleanText = sanitizeSpeechText(text);
  if (!cleanText) return false;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = 'zh-TW';
  utterance.rate = rate; // 略慢語速讓長輩更容易聽清楚
  utterance.pitch = 1.0;

  const voices = window.speechSynthesis.getVoices();
  const zhTwVoice =
    voices.find((v) => v.lang.toLowerCase().includes('zh-tw')) ||
    voices.find((v) => v.lang.toLowerCase().includes('zh'));
  if (zhTwVoice) {
    utterance.voice = zhTwVoice;
  }

  utterance.onstart = () => {
    if (onStart) onStart();
  };
  utterance.onend = () => {
    if (onEnd) onEnd();
  };
  utterance.onerror = () => {
    if (onEnd) onEnd();
  };

  window.speechSynthesis.speak(utterance);
  return true;
}
