import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  RefreshCw,
  Search,
  Utensils,
  Volume2,
} from 'lucide-react';
import mascotHead from '../assets/mascot-head.png';
import mascotHeadHappy from '../assets/mascot-head-happy.png';
import { BRAIN_QUESTIONS, DAILY_QUIZ_SIZE } from '../data/brainQuestions';

function getTodayDateKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadJsonArray(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const FOOD_TRAFFIC_LIST = [
  {
    id: 'food-grapefruit',
    name: '葡萄柚／柚子',
    light: 'red',
    lightLabel: '🔴 服藥禁忌',
    tags: ['降壓藥禁忌', '血脂藥禁忌'],
    drugConflict: '⚠️ 與「脈優 Norvasc」、「冠脂妥 Crestor」有交互作用',
    advice: '含有呋喃香豆素會抑制藥物代謝，導致藥效過強或血壓驟降，服藥期間建議完全避開。',
  },
  {
    id: 'food-noodle',
    name: '市售泡麵／醃漬醬菜',
    light: 'red',
    lightLabel: '🔴 盡量少吃',
    tags: ['高鈉警訊', '高血壓注意'],
    drugConflict: '⚠️ 單碗鈉含量常超過每日建議量，易使血壓飆升',
    advice: '高鈉容易造成水分滯留與血壓升高，若想吃麵建議改吃清湯蔬菜麵且少喝湯。',
  },
  {
    id: 'food-pastry',
    name: '奶油酥餅／含糖手搖飲',
    light: 'red',
    lightLabel: '🔴 盡量少吃',
    tags: ['高糖高油', '血糖波動'],
    drugConflict: '⚠️ 精緻糖與反式脂肪易造成飯後血糖快速上升',
    advice: '建議改用無糖茶飲或低糖豆花取代，保護心血管與血糖穩定。',
  },
  {
    id: 'food-guava',
    name: '芭樂／小番茄',
    light: 'green',
    lightLabel: '🟢 安心吃',
    tags: ['低 GI 水果', '高維生素 C'],
    drugConflict: '✓ 無常見慢性病藥物交互作用',
    advice: '升糖指數低且富含膳食纖維，適合在兩餐之間吃約一個拳頭份量（牙口不好可切薄片）。',
  },
  {
    id: 'food-tofu',
    name: '嫩豆腐／無糖豆漿',
    light: 'green',
    lightLabel: '🟢 安心吃',
    tags: ['優質植物蛋白', '預防肌少症'],
    drugConflict: '✓ 溫和好咀嚼，幫助維持長輩肌力',
    advice: '高齡長輩每餐補充優質蛋白質可預防肌少症，搭配蔬菜與全穀類更均衡。',
  },
  {
    id: 'food-greens',
    name: '深綠色燙青菜（地瓜葉、花椰菜）',
    light: 'green',
    lightLabel: '🟢 安心吃',
    tags: ['高纖穩血糖', '助排便'],
    drugConflict: '✓ 建議先吃菜再吃飯，可延緩飯後血糖上升',
    advice: '水煮或少油清炒並搭配蒜末提味，減少鹽巴與醬油用量（若有服用抗凝血劑 Warfarin 則須固定攝取量）。',
  },
  {
    id: 'food-oats',
    name: '原味燕麥片／糙米飯',
    light: 'green',
    lightLabel: '🟢 安心吃',
    tags: ['全穀雜糧', '幫助降膽固醇'],
    drugConflict: '✓ 富含水溶性膳食纖維，有益心血管健康',
    advice: '可將白米與糙米或燕麥 2:1 混煮，口感較軟嫩且能讓飯後血糖更平穩。',
  },
  {
    id: 'food-porridge',
    name: '地瓜稀飯／白粥',
    light: 'yellow',
    lightLabel: '🟡 適量搭配吃',
    tags: ['易消化', '血糖留意'],
    drugConflict: '▲ 單吃稀飯升糖較快，建議搭配荷包蛋與青菜',
    advice: '長輩喜歡吃粥時，記得配足蛋白質（蛋、魚、豆腐）與青菜，避免只配醬瓜造成血壓與血糖雙高。',
  },
  {
    id: 'food-banana',
    name: '香蕉／木瓜',
    light: 'yellow',
    lightLabel: '🟡 適量吃',
    tags: ['高鉀助排鈉', '每次半根～1份'],
    drugConflict: '▲ 糖尿病友一次建議半根；腎臟病友須留意鉀離子',
    advice: '質地軟好吞嚥且能幫助排便，建議選偏青黃色、每次半根並避免空腹大量食用。',
  },
  {
    id: 'food-nuts',
    name: '無調味綜合堅果',
    light: 'yellow',
    lightLabel: '🟡 適量吃',
    tags: ['好油脂護心', '每日一小把'],
    drugConflict: '✓ 選無鹽烘焙款，避免蜜汁或鹽酥口味',
    advice: '每天約 1 湯匙份量即可補充好油脂與維生素 E，牙口不便可磨粉拌入豆漿或燕麥。',
  },
];

export default function WellnessView({
  elder,
  brainCorrectCount = 0,
  onBrainQuizCorrect,
  onSpeakText,
}) {
  // 栗嘻嘻大腦活化測驗狀態（24 題題庫連續輪替，每天建議 8 題，全答完 24 題才重新循環）
  const todayKey = getTodayDateKey();
  const poolKey = `silvercare_quiz_pool_${elder.id || 'default'}`;
  const todayDoneKey = `silvercare_quiz_today_${elder.id || 'default'}_${todayKey}`;

  const [usedIds, setUsedIds] = useState(() => loadJsonArray(poolKey));
  const [todayDoneIds, setTodayDoneIds] = useState(() => loadJsonArray(todayDoneKey));
  const [qIdx, setQIdx] = useState(() => {
    const used = loadJsonArray(poolKey);
    const firstUnused = BRAIN_QUESTIONS.findIndex((q) => !used.includes(q.id));
    return firstUnused >= 0 ? firstUnused : 0;
  });
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [status, setStatus] = useState('asking'); // 'asking' | 'correct' | 'retry'
  const [autoNextSeconds, setAutoNextSeconds] = useState(null);
  const [keepPlayingAfterGoal, setKeepPlayingAfterGoal] = useState(false);
  const [isQuizFullscreen, setIsQuizFullscreen] = useState(false);

  // 全螢幕模式支援按 ESC 鍵退出並暫停背景捲動
  useEffect(() => {
    if (!isQuizFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsQuizFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isQuizFullscreen]);

  const reachedDailyGoal = todayDoneIds.length >= DAILY_QUIZ_SIZE;
  const currentQ = BRAIN_QUESTIONS[qIdx] || BRAIN_QUESTIONS[0];

  const handleNextQuestion = () => {
    setAutoNextSeconds(null);
    const nextAfterCurrent = BRAIN_QUESTIONS.findIndex(
      (q, idx) => idx > qIdx && !usedIds.includes(q.id)
    );
    const anyUnused =
      nextAfterCurrent >= 0
        ? nextAfterCurrent
        : BRAIN_QUESTIONS.findIndex((q) => !usedIds.includes(q.id));
    setQIdx(anyUnused >= 0 ? anyUnused : (qIdx + 1) % BRAIN_QUESTIONS.length);
    setSelectedOpt(null);
    setStatus('asking');
  };

  const handlePrevQuestion = () => {
    setAutoNextSeconds(null);
    setQIdx((prev) => (prev - 1 + BRAIN_QUESTIONS.length) % BRAIN_QUESTIONS.length);
    setSelectedOpt(null);
    setStatus('asking');
  };

  // 答對後倒數 3 秒自動換下一題（長輩也可手動按「下一題」或「上一題」）
  useEffect(() => {
    if (status !== 'correct' || autoNextSeconds === null) return;
    if (autoNextSeconds <= 0) {
      handleNextQuestion();
      return;
    }
    const timer = setTimeout(() => {
      setAutoNextSeconds((s) => (s !== null ? s - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [status, autoNextSeconds]);

  const handleAnswer = (optIdx) => {
    if (status === 'correct') return;
    setSelectedOpt(optIdx);
    if (optIdx === currentQ.answerIdx) {
      setStatus('correct');
      setAutoNextSeconds(3);
      if (!todayDoneIds.includes(currentQ.id)) {
        const nextToday = [...todayDoneIds, currentQ.id];
        setTodayDoneIds(nextToday);
        try {
          localStorage.setItem(todayDoneKey, JSON.stringify(nextToday));
        } catch {
          // ignore storage quota errors
        }
        if (onBrainQuizCorrect) onBrainQuizCorrect();
      }
      if (!usedIds.includes(currentQ.id)) {
        const nextUsed =
          usedIds.length + 1 >= BRAIN_QUESTIONS.length ? [] : [...usedIds, currentQ.id];
        setUsedIds(nextUsed);
        try {
          localStorage.setItem(poolKey, JSON.stringify(nextUsed));
        } catch {
          // ignore storage quota errors
        }
      }
      onSpeakText(`答對囉！${elder.nickname}真聰明！${currentQ.explain}`);
    } else {
      setStatus('retry');
      onSpeakText(`差一點點沒關係喔！小提示：${currentQ.hint}`);
    }
  };

  // 飲食紅綠燈篩選狀態
  const [lightFilter, setLightFilter] = useState('all');
  const [foodKeyword, setFoodKeyword] = useState('');

  const filteredFoods = useMemo(() => {
    const q = foodKeyword.trim().toLowerCase();
    return FOOD_TRAFFIC_LIST.filter((f) => {
      const lightMatch = lightFilter === 'all' || f.light === lightFilter;
      const kwMatch =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.advice.toLowerCase().includes(q) ||
        f.drugConflict.toLowerCase().includes(q) ||
        f.tags.some((t) => t.toLowerCase().includes(q));
      return lightMatch && kwMatch;
    });
  }, [lightFilter, foodKeyword]);

  const quizCardContent = (
    <>
      <div
        className="card-header"
        style={
          isQuizFullscreen
            ? {
                position: 'sticky',
                top: 0,
                zIndex: 5,
                background: 'var(--bg-surface)',
                paddingBottom: '0.75rem',
                marginBottom: '0.9rem',
                borderBottom: '1px solid var(--border-color)',
              }
            : undefined
        }
      >
        <h1 className="card-title">
          <Brain size={24} color="var(--brand-primary)" />
          栗嘻嘻每日大腦活化小測驗
        </h1>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
          <span className="status-badge status-good">
            今日 {todayDoneIds.length} / {DAILY_QUIZ_SIZE} 題 ・ 累計 {brainCorrectCount} 題
          </span>
          {(!reachedDailyGoal || keepPlayingAfterGoal) && (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: '38px', padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
              onClick={() => onSpeakText(`栗嘻嘻出題囉！${currentQ.question}`)}
            >
              <Volume2 size={16} />
              聽栗嘻嘻唸題目
            </button>
          )}
          <button
            type="button"
            className={`btn ${isQuizFullscreen ? 'btn-primary' : 'btn-secondary'}`}
            style={{ minHeight: '38px', padding: '0.35rem 0.85rem', fontSize: '0.85rem' }}
            onClick={() => setIsQuizFullscreen((prev) => !prev)}
            aria-label={isQuizFullscreen ? '退出題目全螢幕' : '放大題目全螢幕'}
          >
            {isQuizFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            {isQuizFullscreen ? '退出全螢幕' : '全螢幕'}
          </button>
        </div>
      </div>

      {reachedDailyGoal && !keepPlayingAfterGoal && status !== 'correct' ? (
        <div
          style={{
            padding: '1.25rem',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-accent-soft)',
            border: '2px solid var(--status-good)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
            <div className="mascot-avatar-wrap talking" style={{ width: '82px', height: '68px' }}>
              <div className="mascot-hearts" aria-hidden="true">
                <span className="heart-particle h1">♥</span>
                <span className="heart-particle h2">♥</span>
                <span className="heart-particle h3">♥</span>
                <span className="heart-particle h4">♥</span>
              </div>
              <img src={mascotHeadHappy} alt="栗嘻嘻開心慶祝" className="mascot-head-img" />
            </div>
            <div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--status-good)' }}>
                🎉 太棒了！{elder.nickname}已完成今日 {DAILY_QUIZ_SIZE} 題大腦活化測驗！
              </div>
              <div style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                共有 {BRAIN_QUESTIONS.length} 題不重複題庫，明天會接著出新題目，三天都不會重複喔！
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setKeepPlayingAfterGoal(true);
              handleNextQuestion();
            }}
          >
            <RefreshCw size={17} />
            還想再多玩一題
          </button>
        </div>
      ) : (
        <>
          {/* 栗嘻嘻提問氣泡區 */}
          <div className="quiz-mascot-row">
            <div className={`mascot-avatar-wrap ${status === 'correct' ? 'talking' : 'floating'}`} style={{ width: '90px', height: '74px' }}>
              {status === 'correct' && (
                <div className="mascot-hearts" aria-hidden="true">
                  <span className="heart-particle h1">♥</span>
                  <span className="heart-particle h2">♥</span>
                  <span className="heart-particle h3">♥</span>
                  <span className="heart-particle h4">♥</span>
                </div>
              )}
              <img
                src={mascotHead}
                alt="栗嘻嘻出題中"
                className="mascot-head-layer"
                style={{ opacity: status === 'correct' ? 0 : 1 }}
              />
              <img
                src={mascotHeadHappy}
                alt=""
                aria-hidden="true"
                className="mascot-head-layer"
                style={{ opacity: status === 'correct' ? 1 : 0 }}
              />
            </div>

            <div className="quiz-bubble">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.3rem', flexWrap: 'wrap' }}>
                <span className="tag">第 {qIdx + 1} / {BRAIN_QUESTIONS.length} 題</span>
                <span className="tag">{currentQ.topic}</span>
              </div>
              <div style={{ fontSize: isQuizFullscreen ? '1.28rem' : '1.1rem', fontWeight: 800, lineHeight: 1.55 }}>
                「{elder.nickname}～{currentQ.question}」
              </div>
            </div>
          </div>

          {/* 大按鈕選項 */}
          <div style={{ display: 'grid', gap: '0.7rem', marginTop: '1rem' }}>
            {currentQ.options.map((opt, idx) => {
              const isPicked = selectedOpt === idx;
              const isRight = status === 'correct' && idx === currentQ.answerIdx;
              return (
                <button
                  key={opt}
                  type="button"
                  className={`btn ${isRight ? 'btn-primary' : isPicked ? 'btn-warm' : 'btn-secondary'}`}
                  style={{
                    minHeight: isQuizFullscreen ? '60px' : '52px',
                    justifyContent: 'flex-start',
                    fontSize: isQuizFullscreen ? '1.15rem' : '1.02rem',
                    padding: '0.75rem 1.15rem',
                  }}
                  onClick={() => handleAnswer(idx)}
                >
                  <span className="tag" style={{ marginRight: '0.35rem' }}>{idx + 1}</span>
                  {opt}
                  {isRight && <CheckCircle2 size={20} style={{ marginLeft: 'auto' }} />}
                </button>
              );
            })}
          </div>

          {/* 栗嘻嘻即時回饋 */}
          {status === 'correct' && (
            <div
              style={{
                marginTop: '0.9rem',
                padding: '0.9rem 1rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-accent-soft)',
                border: '1.5px solid var(--status-good)',
                fontWeight: 700,
                color: 'var(--status-good)',
              }}
            >
              ♥ 栗嘻嘻誇獎：{currentQ.explain}
            </div>
          )}

          {status === 'retry' && (
            <div
              style={{
                marginTop: '0.9rem',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-warning-soft)',
                border: '1.5px solid var(--status-warning)',
                fontWeight: 700,
                color: 'var(--status-warning)',
              }}
            >
              💡 栗嘻嘻小提示：{currentQ.hint}（可以再選一次喔！）
            </div>
          )}

          {/* 上一題／下一題（含答對 3 秒倒數提示） */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.65rem',
              marginTop: '1rem',
            }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handlePrevQuestion}
            >
              <ChevronLeft size={18} />
              上一題
            </button>
            <button
              type="button"
              className={`btn ${status === 'correct' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={handleNextQuestion}
            >
              {status === 'correct' && autoNextSeconds !== null && autoNextSeconds > 0
                ? `下一題（${autoNextSeconds}秒）`
                : '下一題'}
              <ChevronRight size={18} />
            </button>
          </div>
        </>
      )}
    </>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* 1. 栗嘻嘻每日大腦活化小測驗（支援右上角全螢幕專注模式，使用 Portal 確保不卡住） */}
      {isQuizFullscreen ? (
        <>
          <section className="card" style={{ borderWidth: '2px', borderColor: 'var(--brand-primary)', textAlign: 'center', padding: '1.5rem' }}>
            <p style={{ margin: '0 0 0.75rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
              正在全螢幕專注答題模式中
            </p>
            <button type="button" className="btn btn-primary" onClick={() => setIsQuizFullscreen(false)}>
              <Minimize2 size={16} />
              返回一般視窗
            </button>
          </section>
          {createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="栗嘻嘻大腦活化測驗全螢幕模式"
              onClick={(e) => {
                if (e.target === e.currentTarget) setIsQuizFullscreen(false);
              }}
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 3000,
                background: 'rgba(15, 23, 42, 0.55)',
                backdropFilter: 'blur(4px)',
                overflowY: 'auto',
                WebkitOverflowScrolling: 'touch',
                padding: 'clamp(0.85rem, 2.5vw, 2rem)',
              }}
            >
              <div
                className="card"
                style={{
                  width: '100%',
                  maxWidth: '900px',
                  margin: '0 auto',
                  borderWidth: '2px',
                  borderColor: 'var(--brand-primary)',
                  padding: 'clamp(1.1rem, 2.8vw, 2rem)',
                  boxShadow: 'var(--shadow-lg)',
                }}
              >
                {quizCardContent}
              </div>
            </div>,
            document.body
          )}
        </>
      ) : (
        <section className="card" style={{ borderWidth: '2px', borderColor: 'var(--brand-primary)' }}>
          {quizCardContent}
        </section>
      )}

      {/* 2. 銀髮慢性病飲食紅綠燈（結合藥物禁忌） */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Utensils size={24} color="var(--brand-secondary)" />
            銀髮慢性病飲食紅綠燈（含服藥禁忌）
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', marginBottom: '1rem' }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={18}
              style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
            />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: '2.5rem' }}
              placeholder="搜尋食物或藥名禁忌（例如：葡萄柚、泡麵、地瓜、芭樂、脈優）..."
              value={foodKeyword}
              onChange={(e) => setFoodKeyword(e.target.value)}
            />
          </div>

          <div className="tag-list">
            {[
              { id: 'all', label: '全部食物' },
              { id: 'green', label: '🟢 安心吃' },
              { id: 'yellow', label: '🟡 適量吃' },
              { id: 'red', label: '🔴 少吃／服藥禁忌' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`pill-btn ${lightFilter === tab.id ? 'active' : ''}`}
                style={{ border: '1px solid var(--border-strong)' }}
                onClick={() => setLightFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid-2">
          {filteredFoods.map((food) => {
            const statusClass =
              food.light === 'green' ? 'status-good' : food.light === 'yellow' ? 'status-warning' : 'status-danger';
            return (
              <article
                key={food.id}
                style={{
                  padding: '1rem',
                  borderRadius: 'var(--radius-md)',
                  border: `1.5px solid ${food.light === 'red' ? 'var(--status-danger)' : 'var(--border-color)'}`,
                  background: food.light === 'red' ? 'var(--bg-danger-soft)' : 'var(--bg-page)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '0.6rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>{food.name}</h3>
                    <span className={`status-badge ${statusClass}`}>{food.lightLabel}</span>
                  </div>
                  <div style={{ marginTop: '0.4rem', fontSize: '0.88rem', fontWeight: 700, color: food.light === 'red' ? 'var(--status-danger)' : 'var(--brand-primary)' }}>
                    {food.drugConflict}
                  </div>
                  <p style={{ margin: '0.45rem 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    {food.advice}
                  </p>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.45rem' }}>
                  <div className="tag-list">
                    {food.tags.map((t) => (
                      <span key={t} className="tag">{t}</span>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ minHeight: '36px', padding: '0.25rem 0.65rem', fontSize: '0.82rem' }}
                    onClick={() => onSpeakText(`${food.name}，屬於${food.lightLabel}。${food.drugConflict}。${food.advice}`)}
                  >
                    <Volume2 size={15} />
                    唸給我聽
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
