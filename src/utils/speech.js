// Web Speech API 國語語音播報工具，協助視力退化或不方便閱讀文字的長輩

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking() {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(text, { rate = 0.92, onStart, onEnd, onError } = {}) {
  if (!isSpeechSupported()) {
    if (onError) onError('此瀏覽器不支援語音朗讀功能');
    return false;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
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
