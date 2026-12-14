import React, { useMemo, useState } from 'react';
import { ArrowRight, Mic, MicOff, Search, Volume2, X } from 'lucide-react';
import mascotHeadHappy from '../assets/mascot-head-happy.png';
import { searchVoiceMatches } from '../utils/voiceSearch';

const QUICK_EXAMPLES = ['健保卡', '血壓', '脈優', '眼鏡', '回診', '長照補助', '計時器'];

/**
 * 全站語音辨識小幫手：
 * 長輩說出關鍵字（例如「健保卡」），自動列出所有相關項目並詢問長輩需要哪一個
 */
export default function VoiceAssistantModal({
  stateBundle,
  onSelectResult,
  onSpeakText,
  onClose,
}) {
  const [query, setQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [statusHint, setStatusHint] = useState('按下大麥克風說出關鍵字（例如：「健保卡」、「眼鏡」、「血壓」），栗嘻嘻會幫您找出來！');

  const matches = useMemo(
    () => searchVoiceMatches(query, stateBundle),
    [query, stateBundle]
  );

  const runSearchAndAsk = (spokenText) => {
    const cleaned = String(spokenText || '').trim();
    setQuery(cleaned);
    const found = searchVoiceMatches(cleaned, stateBundle);
    if (found.length > 0) {
      setStatusHint(`我聽到「${cleaned}」，找到 ${found.length} 個相關項目，請問您需要哪一個？`);
      onSpeakText(`我聽到您說${cleaned}，找到 ${found.length} 個相關項目，請問您需要哪一個？可以直接點選畫面上的大按鈕喔！`);
    } else if (cleaned) {
      setStatusHint(`我聽到「${cleaned}」，暫時沒有直接對應的項目，可以試試說「健保卡」、「血壓」或「吃藥」。`);
      onSpeakText(`不好意思，沒有找到和${cleaned}直接相關的項目，可以試試說健保卡、血壓或吃藥喔。`);
    }
  };

  const handleStartVoice = () => {
    const SpeechRec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRec) {
      setStatusHint('此瀏覽器不支援麥克風語音辨識，您可直接點擊下方範例詞彙或輸入文字測試！');
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = 'zh-TW';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setStatusHint('🎙️ 栗嘻嘻正在仔細聽您說話，請直接講出想找的東西...');
    };
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      runSearchAndAsk(transcript);
    };
    recognition.onerror = () => {
      setStatusHint('無法啟動麥克風（請確認瀏覽器麥克風權限），您也可以直接點下方範例詞或打字搜尋。');
    };
    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="voice-assistant-title" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <img src={mascotHeadHappy} alt="栗嘻嘻語音幫手" style={{ width: '48px', height: '40px', objectFit: 'contain' }} />
            <div>
              <h2 id="voice-assistant-title" style={{ margin: 0, fontSize: '1.22rem', color: 'var(--brand-primary)' }}>
                栗嘻嘻語音辨識小幫手
              </h2>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>用說的找物品、找藥單、找功能</div>
            </div>
          </div>
          <button type="button" className="btn btn-secondary" onClick={onClose} aria-label="關閉語音幫手">
            <X size={18} />
          </button>
        </div>

        {/* 大麥克風按鈕＋文字輔助輸入 */}
        <div
          style={{
            padding: '1rem',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-accent-soft)',
            border: '2px solid var(--brand-primary)',
            textAlign: 'center',
            marginBottom: '1rem',
          }}
        >
          <button
            type="button"
            className={`btn ${isListening ? 'btn-sos' : 'btn-primary'}`}
            style={{ minHeight: '56px', padding: '0.8rem 1.7rem', fontSize: '1.08rem', borderRadius: '999px' }}
            onClick={handleStartVoice}
          >
            {isListening ? <MicOff size={22} /> : <Mic size={22} />}
            {isListening ? '正在聆聽中，請說話...' : '點我開始說話'}
          </button>

          <p style={{ margin: '0.7rem 0 0.65rem', fontWeight: 700, fontSize: '0.94rem', color: 'var(--text-primary)' }}>
            {statusHint}
          </p>

          <div style={{ display: 'flex', gap: '0.45rem', maxWidth: '460px', margin: '0 auto' }}>
            <input
              type="search"
              className="input"
              placeholder="也可以直接輸入關鍵字（例如：健保卡）"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => runSearchAndAsk(query)}
              aria-label="搜尋關鍵字"
            >
              <Search size={18} />
            </button>
          </div>

          <div className="tag-list" style={{ justifyContent: 'center', marginTop: '0.75rem' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', alignSelf: 'center', fontWeight: 700 }}>
              試說範例：
            </span>
            {QUICK_EXAMPLES.map((word) => (
              <button
                key={word}
                type="button"
                className="pill-btn"
                style={{ border: '1px solid var(--border-strong)', background: 'var(--bg-surface)', minHeight: '32px' }}
                onClick={() => runSearchAndAsk(word)}
              >
                「{word}」
              </button>
            ))}
          </div>
        </div>

        {/* 辨識結果選項卡片：詢問長輩需要哪一個 */}
        {query.trim() && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
              <strong style={{ fontSize: '1rem' }}>
                {matches.length > 0
                  ? `與「${query}」相關的項目，請問您需要哪一個？`
                  : `找不到與「${query}」相關的項目`}
              </strong>
              {matches.length > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ minHeight: '34px', padding: '0.25rem 0.65rem', fontSize: '0.82rem' }}
                  onClick={() =>
                    onSpeakText(
                      `找到 ${matches.length} 個項目：${matches.map((m, i) => `第${i + 1}個，${m.title}`).join('；')}。`
                    )
                  }
                >
                  <Volume2 size={15} />
                  唸出全部選項
                </button>
              )}
            </div>

            <div style={{ display: 'grid', gap: '0.6rem' }}>
              {matches.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="med-item"
                  style={{ width: '100%', textAlign: 'left', cursor: 'pointer' }}
                  onClick={() => onSelectResult(item)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
                    <span style={{ fontSize: '1.55rem', lineHeight: 1 }} aria-hidden="true">
                      {item.icon}
                    </span>
                    <div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}>
                        <span className="tag">{item.category}</span>
                        <strong style={{ fontSize: '1.02rem' }}>{item.title}</strong>
                      </div>
                      <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                        {item.desc}
                      </div>
                    </div>
                  </div>
                  <ArrowRight size={20} color="var(--brand-primary)" style={{ flexShrink: 0 }} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
