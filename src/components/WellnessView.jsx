import React, { useMemo, useState } from 'react';
import { Search, Utensils, Volume2 } from 'lucide-react';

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

export default function WellnessView({ onSpeakText }) {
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
      {/* 銀髮慢性病飲食紅綠燈（結合藥物禁忌） */}
      <section className="card">
        <div className="card-header">
          <h1 className="card-title">
            <Utensils size={24} color="var(--brand-secondary)" />
            銀髮慢性病飲食紅綠燈（含服藥禁忌）
          </h1>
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
