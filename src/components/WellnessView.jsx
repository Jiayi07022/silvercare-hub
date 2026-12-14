import React, { useMemo, useState } from 'react';
import { Brain, CheckCircle2, RefreshCw, Search, Utensils, Volume2 } from 'lucide-react';
import mascotHead from '../assets/mascot-head.png';
import mascotHeadHappy from '../assets/mascot-head-happy.png';

const BRAIN_QUESTIONS = [
  {
    id: 'q1',
    topic: '生活算數',
    question: '去市場買一把青菜 35 元、一盒豆腐 25 元，付給老闆 100 元，應該找回多少元呢？',
    options: ['30 元', '40 元', '45 元'],
    answerIdx: 1,
    hint: '35 加 25 等於 60 元，100 減 60 就是答案囉！',
    explain: '35 + 25 = 60 元，付 100 元找回 40 元，奶奶算數超快！',
  },
  {
    id: 'q2',
    topic: '用藥常識',
    question: '服用「脈優」這類降血壓藥期間，請問哪一種水果千萬不能一起吃呢？',
    options: ['芭樂', '蘋果', '葡萄柚'],
    answerIdx: 2,
    hint: '這種柑橘類水果會影響肝臟代謝血壓藥喔！',
    explain: '沒錯！葡萄柚（與柚子）會影響降壓藥與血脂藥代謝，吃藥期間要避開！',
  },
  {
    id: 'q3',
    topic: '防跌安全',
    question: '冬天氣溫降到 14 度，早上剛睡醒時哪一個動作最安全？',
    options: ['馬上快速站起來去刷牙', '先坐床邊 30 秒穿保暖外套再起身', '光腳踩冰涼地板走去開窗'],
    answerIdx: 1,
    hint: '慢慢起身可以預防姿勢性低血壓頭暈喔！',
    explain: '太棒了！先坐床邊 30 秒讓血壓穩定、穿上外套再下床最安全！',
  },
  {
    id: 'q4',
    topic: '日常記憶',
    question: '今天目標喝 8 杯 250ml 溫開水，下午已經喝了 5 杯，還差幾杯就達標了呢？',
    options: ['2 杯', '3 杯', '4 杯'],
    answerIdx: 1,
    hint: '8 減 5 等於多少呢？',
    explain: '答對了！再喝 3 杯溫開水就達成 2000ml 滿分目標囉！',
  },
  {
    id: 'q5',
    topic: '長照常識',
    question: '在台灣如果想申請長照 2.0 居家服務或輔具補助，可以直撥哪一支專線？',
    options: ['1966', '1999', '165'],
    answerIdx: 0,
    hint: '諧音記法：「依舊溜溜」長照專線！',
    explain: '完全正確！撥打 1966 長照專線（前 5 分鐘免費）就能申請照管中心評估！',
  },
  {
    id: 'q6',
    topic: '健康飲食',
    question: '下午肚子有點餓，哪一樣點心對血壓與血糖控制最友善？',
    options: ['鹹酥雞配珍珠奶茶', '無糖豆漿配一小把原味堅果', '泡麵加醃漬脆瓜'],
    answerIdx: 1,
    hint: '挑選低糖、低鈉又有優質蛋白質的食物最棒！',
    explain: '好厲害！無糖豆漿與原味堅果低鈉又穩血糖，是非常棒的樂齡點心！',
  },
];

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
  // 栗嘻嘻大腦活化測驗狀態
  const [qIdx, setQIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [status, setStatus] = useState('asking'); // 'asking' | 'correct' | 'retry'

  const currentQ = BRAIN_QUESTIONS[qIdx];

  const handleAnswer = (optIdx) => {
    setSelectedOpt(optIdx);
    if (optIdx === currentQ.answerIdx) {
      setStatus('correct');
      if (onBrainQuizCorrect) onBrainQuizCorrect();
      onSpeakText(`答對囉！${elder.nickname}真聰明！${currentQ.explain}`);
    } else {
      setStatus('retry');
      onSpeakText(`差一點點沒關係喔！小提示：${currentQ.hint}`);
    }
  };

  const handleNextQuestion = () => {
    setQIdx((prev) => (prev + 1) % BRAIN_QUESTIONS.length);
    setSelectedOpt(null);
    setStatus('asking');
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* 1. 栗嘻嘻每日 1 分鐘大腦活化小測驗 */}
      <section className="card" style={{ borderWidth: '2px', borderColor: 'var(--brand-primary)' }}>
        <div className="card-header">
          <h1 className="card-title">
            <Brain size={24} color="var(--brand-primary)" />
            栗嘻嘻每日大腦活化小測驗
          </h1>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
            <span className="status-badge status-good">累計答對 {brainCorrectCount} 題</span>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: '38px', padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
              onClick={() => onSpeakText(`栗嘻嘻出題囉！${currentQ.question}`)}
            >
              <Volume2 size={16} />
              聽栗嘻嘻唸題目
            </button>
          </div>
        </div>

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
              src={status === 'correct' ? mascotHeadHappy : mascotHead}
              alt="栗嘻嘻出題中"
              className="mascot-head-img"
            />
          </div>

          <div className="quiz-bubble">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.3rem' }}>
              <span className="tag">第 {qIdx + 1} / {BRAIN_QUESTIONS.length} 題</span>
              <span className="tag">{currentQ.topic}</span>
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, lineHeight: 1.5 }}>
              「{elder.nickname}～{currentQ.question}」
            </div>
          </div>
        </div>

        {/* 大按鈕選項 */}
        <div style={{ display: 'grid', gap: '0.6rem', marginTop: '1rem' }}>
          {currentQ.options.map((opt, idx) => {
            const isPicked = selectedOpt === idx;
            const isRight = status === 'correct' && idx === currentQ.answerIdx;
            return (
              <button
                key={opt}
                type="button"
                className={`btn ${isRight ? 'btn-primary' : isPicked ? 'btn-warm' : 'btn-secondary'}`}
                style={{ minHeight: '52px', justifyContent: 'flex-start', fontSize: '1.02rem', padding: '0.7rem 1.1rem' }}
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
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.65rem',
            }}
          >
            <div style={{ fontWeight: 700, color: 'var(--status-good)' }}>
              ♥ 栗嘻嘻誇獎：{currentQ.explain}
            </div>
            <button type="button" className="btn btn-primary" onClick={handleNextQuestion}>
              <RefreshCw size={17} />
              再玩下一題
            </button>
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
      </section>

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
