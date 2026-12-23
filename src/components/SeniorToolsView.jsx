import React, { useEffect, useState } from 'react';
import {
  BookmarkCheck,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  Trash2,
  Volume2,
} from 'lucide-react';

const TIMER_PRESETS = [
  { label: '量血壓前靜坐', minutes: 5 },
  { label: '眼藥水間隔', minutes: 5 },
  { label: '泡茶計時', minutes: 3 },
  { label: '膝蓋熱敷', minutes: 15 },
];

function formatSeconds(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export default function SeniorToolsView({
  memoryNotes,
  onAddMemoryNote,
  onDeleteMemoryNote,
  onTimerFinished,
  onSpeakText,
}) {
  // 1. 一鍵倒數計時器狀態（支援預設與自訂時間）
  const [timerLabel, setTimerLabel] = useState('量血壓前靜坐');
  const [durationSeconds, setDurationSeconds] = useState(300);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [running, setRunning] = useState(false);
  const [customLabel, setCustomLabel] = useState('');
  const [customMinutes, setCustomMinutes] = useState('10');
  const [customSeconds, setCustomSeconds] = useState('0');
  const [timerError, setTimerError] = useState('');

  useEffect(() => {
    if (!running) return;
    if (secondsLeft <= 0) {
      setRunning(false);
      onTimerFinished(timerLabel);
      return;
    }
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onTimerFinished(timerLabel);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, secondsLeft, timerLabel, onTimerFinished]);

  const startPreset = (label, minutes) => {
    const total = minutes * 60;
    setTimerLabel(label);
    setDurationSeconds(total);
    setSecondsLeft(total);
    setRunning(true);
    setTimerError('');
  };

  const handleStartCustomTimer = (e) => {
    e.preventDefault();
    const mins = Math.max(0, Math.min(180, Math.floor(Number(customMinutes) || 0)));
    const secs = Math.max(0, Math.min(59, Math.floor(Number(customSeconds) || 0)));
    const total = mins * 60 + secs;
    if (total <= 0) {
      setTimerError('請輸入至少 1 秒以上的計時時間喔！');
      return;
    }
    setTimerError('');
    setTimerLabel(customLabel.trim() || '自訂計時');
    setDurationSeconds(total);
    setSecondsLeft(total);
    setRunning(true);
  };

  // 2. 東西放哪裡記憶小本本
  const [itemInput, setItemInput] = useState('');
  const [placeInput, setPlaceInput] = useState('');
  const [searchMemo, setSearchMemo] = useState('');

  const handleMemoSubmit = (e) => {
    e.preventDefault();
    if (!itemInput.trim() || !placeInput.trim()) return;
    onAddMemoryNote({ item: itemInput.trim(), place: placeInput.trim() });
    setItemInput('');
    setPlaceInput('');
  };

  const filteredMemos = memoryNotes.filter((m) => {
    const q = searchMemo.trim().toLowerCase();
    return !q || m.item.toLowerCase().includes(q) || m.place.toLowerCase().includes(q);
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* 1. 一鍵倒數計時器 */}
      <section className="card">
          <h1 className="card-title" style={{ marginBottom: '0.85rem' }}>
            <Timer size={24} color="var(--brand-primary)" />
            靜坐／熱敷／眼藥水計時器
          </h1>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '1rem' }}>
            {TIMER_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                className="btn btn-secondary"
                style={{ minHeight: '42px', padding: '0.35rem 0.75rem', fontSize: '0.88rem' }}
                onClick={() => startPreset(p.label, p.minutes)}
              >
                {p.label}（{p.minutes}分）
              </button>
            ))}
          </div>

          <div
            style={{
              textAlign: 'center',
              padding: '1.25rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-accent-soft)',
              border: '2px solid var(--brand-primary)',
              marginBottom: '0.9rem',
            }}
          >
            <div style={{ fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
              目前計時項目：{timerLabel}
            </div>
            <div style={{ fontSize: '2.8rem', fontWeight: 800, letterSpacing: '0.06em', color: 'var(--brand-primary)' }}>
              {formatSeconds(secondsLeft)}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ minWidth: '130px' }}
              onClick={() => setRunning((r) => !r)}
              disabled={secondsLeft === 0}
            >
              {running ? <Pause size={18} /> : <Play size={18} />}
              {running ? '暫停' : '開始倒數'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(durationSeconds);
              }}
            >
              <RotateCcw size={18} />
              重設時間
            </button>
          </div>

          {/* 自訂計時時間區塊 */}
          <form
            onSubmit={handleStartCustomTimer}
            style={{
              marginTop: '1rem',
              padding: '0.9rem',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-page)',
              border: '1px solid var(--border-color)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
            }}
          >
            <div style={{ fontWeight: 800, fontSize: '0.94rem', color: 'var(--brand-primary)' }}>
              ⏱️ 自訂計時時間
            </div>
            <div className="form-grid" style={{ alignItems: 'end' }}>
              <div className="field">
                <label htmlFor="custom-timer-label">計時名稱（選填）</label>
                <input
                  id="custom-timer-label"
                  className="input"
                  placeholder="例如：午休、燉湯、熱敷"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div className="field">
                  <label htmlFor="custom-timer-min">分鐘（0–180）</label>
                  <input
                    id="custom-timer-min"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="180"
                    className="input"
                    value={customMinutes}
                    onKeyDown={(e) => {
                      if (['e', 'E', '+', '-', '.'].includes(e.key)) e.preventDefault();
                    }}
                    onChange={(e) => {
                      setCustomMinutes(e.target.value);
                      setTimerError('');
                    }}
                  />
                </div>
                <div className="field">
                  <label htmlFor="custom-timer-sec">秒數（0–59）</label>
                  <input
                    id="custom-timer-sec"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="59"
                    className="input"
                    value={customSeconds}
                    onKeyDown={(e) => {
                      if (['e', 'E', '+', '-', '.'].includes(e.key)) e.preventDefault();
                    }}
                    onChange={(e) => {
                      setCustomSeconds(e.target.value);
                      setTimerError('');
                    }}
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-primary">
                <Play size={17} />
                開始自訂計時
              </button>
            </div>
            {timerError && (
              <div style={{ color: 'var(--status-danger)', fontWeight: 700, fontSize: '0.88rem' }}>
                {timerError}
              </div>
            )}
          </form>
        </section>

      {/* 2. 東西放哪裡？記憶備忘小本本 */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <BookmarkCheck size={24} color="var(--brand-primary)" />
            「東西放哪裡？」記憶小本本
          </h2>
          <input
            type="search"
            className="input"
            style={{ maxWidth: '280px' }}
            placeholder="快速找物品（如：眼鏡、健保卡）..."
            value={searchMemo}
            onChange={(e) => setSearchMemo(e.target.value)}
          />
        </div>

        <form onSubmit={handleMemoSubmit} className="form-grid" style={{ marginBottom: '1rem', alignItems: 'end' }}>
          <div className="field">
            <label htmlFor="memo-item">物品名稱</label>
            <input
              id="memo-item"
              className="input"
              required
              placeholder="例如：老花眼鏡、備用鑰匙"
              value={itemInput}
              onChange={(e) => setItemInput(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="memo-place">放在哪裡？</label>
            <input
              id="memo-place"
              className="input"
              required
              placeholder="例如：客廳電視櫃左邊抽屜"
              value={placeInput}
              onChange={(e) => setPlaceInput(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            <Plus size={18} />
            記下來
          </button>
        </form>

        <div className="grid-2">
          {filteredMemos.map((memo) => (
            <div key={memo.id} className="med-item">
              <div>
                <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{memo.item}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>位置：{memo.place}</div>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ minHeight: '40px', padding: '0.35rem 0.65rem' }}
                  onClick={() => onSpeakText(`${memo.item}，放在${memo.place}。`)}
                  aria-label={`朗讀 ${memo.item} 位置`}
                >
                  <Volume2 size={17} />
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ minHeight: '40px', padding: '0.35rem 0.65rem' }}
                  onClick={() => onDeleteMemoryNote(memo.id)}
                  aria-label={`刪除 ${memo.item}`}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
