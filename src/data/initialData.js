// 預設範例資料：提供立即可展示的銀髮照護情境（可於系統內隨時重置或清除）

export const ELDER_PROFILE = {
  name: '陳美惠',
  nickname: '美惠奶奶',
  age: 78,
  bloodType: 'O 型',
  residence: '台北市大安區',
  chronicConditions: ['高血壓（第二期控制中）', '輕度退化性關節炎', '第二型糖尿病前期'],
  allergies: ['盤尼西林類抗生素 (Penicillin)', '蝦蟹類海鮮輕微過敏'],
  primaryHospital: '台大醫院 老年醫學門診（週四上午）',
  emergencyContacts: [
    { id: 'c1', name: '林志明（長子）', phone: '0912-345-678', relation: '主要聯絡人' },
    { id: 'c2', name: '林淑芬（次女）', phone: '0928-765-432', relation: '備援聯絡人' },
    { id: 'c3', name: '大安居服員－王護理師', phone: '0933-112-233', relation: '居家照護' },
  ],
};

export const INITIAL_MEDICATIONS = [
  {
    id: 'med-1',
    name: '脈優 Norvasc',
    dosage: '5mg（半顆）',
    slot: 'morning',
    slotLabel: '早飯後',
    time: '08:00',
    purpose: '血壓穩定控制',
    note: '配合溫開水服用，避免配葡萄柚汁',
    takenToday: true,
    takenAt: '08:15',
  },
  {
    id: 'med-2',
    name: '維生素 D3 + 鈣片',
    dosage: '1 錠',
    slot: 'morning',
    slotLabel: '早飯後',
    time: '08:00',
    purpose: '骨骼保健與預防骨鬆',
    note: '飯後吸收效果較佳',
    takenToday: true,
    takenAt: '08:15',
  },
  {
    id: 'med-3',
    name: '庫魯化 Glucophage',
    dosage: '500mg（1 顆）',
    slot: 'noon',
    slotLabel: '午飯後',
    time: '12:30',
    purpose: '飯後血糖調節',
    note: '若未進食午餐請先暫停並詢問醫師',
    takenToday: false,
    takenAt: null,
  },
  {
    id: 'med-4',
    name: '活血舒絡保膝膠囊',
    dosage: '1 顆',
    slot: 'evening',
    slotLabel: '晚飯後',
    time: '18:30',
    purpose: '減緩膝蓋關節僵硬',
    note: '搭配溫水吞服',
    takenToday: false,
    takenAt: null,
  },
  {
    id: 'med-5',
    name: '冠脂妥 Crestor',
    dosage: '10mg（半顆）',
    slot: 'bedtime',
    slotLabel: '睡前',
    time: '21:30',
    purpose: '血脂與心血管保護',
    note: '每日固定睡前時間服用',
    takenToday: false,
    takenAt: null,
  },
];

// 生成近 10 天的健康量測紀錄（相對於當天日期）
function daysAgoLabel(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${mm}/${dd}`;
}

function isoDateDaysAgo(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
}

export const INITIAL_VITALS = [
  { id: 'v1', date: isoDateDaysAgo(9), label: daysAgoLabel(9), time: '08:10', systolic: 138, diastolic: 86, pulse: 74, glucose: 112, glucoseType: '空腹', weight: 56.4, mood: '精神不錯' },
  { id: 'v2', date: isoDateDaysAgo(8), label: daysAgoLabel(8), time: '08:05', systolic: 134, diastolic: 82, pulse: 72, glucose: 108, glucoseType: '空腹', weight: 56.2, mood: '平穩' },
  { id: 'v3', date: isoDateDaysAgo(7), label: daysAgoLabel(7), time: '08:20', systolic: 142, diastolic: 88, pulse: 78, glucose: 118, glucoseType: '空腹', weight: 56.3, mood: '略感疲倦' },
  { id: 'v4', date: isoDateDaysAgo(6), label: daysAgoLabel(6), time: '08:00', systolic: 131, diastolic: 80, pulse: 71, glucose: 105, glucoseType: '空腹', weight: 56.1, mood: '精神不錯' },
  { id: 'v5', date: isoDateDaysAgo(5), label: daysAgoLabel(5), time: '08:15', systolic: 129, diastolic: 79, pulse: 70, glucose: 103, glucoseType: '空腹', weight: 56.0, mood: '開心散步' },
  { id: 'v6', date: isoDateDaysAgo(4), label: daysAgoLabel(4), time: '08:30', systolic: 136, diastolic: 84, pulse: 75, glucose: 110, glucoseType: '空腹', weight: 56.0, mood: '平穩' },
  { id: 'v7', date: isoDateDaysAgo(3), label: daysAgoLabel(3), time: '08:10', systolic: 145, diastolic: 91, pulse: 80, glucose: 124, glucoseType: '空腹', weight: 56.2, mood: '睡眠較淺' },
  { id: 'v8', date: isoDateDaysAgo(2), label: daysAgoLabel(2), time: '08:05', systolic: 133, diastolic: 82, pulse: 73, glucose: 109, glucoseType: '空腹', weight: 55.9, mood: '精神不錯' },
  { id: 'v9', date: isoDateDaysAgo(1), label: daysAgoLabel(1), time: '08:12', systolic: 128, diastolic: 78, pulse: 69, glucose: 104, glucoseType: '空腹', weight: 55.8, mood: '食慾良好' },
  { id: 'v10', date: isoDateDaysAgo(0), label: daysAgoLabel(0), time: '08:20', systolic: 132, diastolic: 81, pulse: 72, glucose: 107, glucoseType: '空腹', weight: 55.8, mood: '精神不錯' },
];

export const INITIAL_SCHEDULES = [
  {
    id: 'sch-1',
    title: '社區樂齡伸展與太極養生班',
    category: '健康促進',
    date: isoDateDaysAgo(0),
    time: '14:30',
    location: '大安區樂齡學習中心 2F（有電梯）',
    companion: '志工王阿姨陪同',
    completed: false,
  },
  {
    id: 'sch-2',
    title: '台大醫院 老年醫學科定期回診',
    category: '醫療回診',
    date: isoDateDaysAgo(-2),
    time: '09:30',
    location: '台大醫院東址 2 樓 12 診',
    companion: '長子林志明開車接送',
    completed: false,
  },
  {
    id: 'sch-3',
    title: '居家復健師到府關節活動訓練',
    category: '居家復健',
    date: isoDateDaysAgo(-4),
    time: '10:00',
    location: '家中客廳',
    companion: '張物理治療師',
    completed: false,
  },
  {
    id: 'sch-4',
    title: '長輩共餐與懷舊音樂下午茶',
    category: '社交陪伴',
    date: isoDateDaysAgo(0),
    time: '11:30',
    location: '錦安里社區關懷據點',
    companion: '鄰居陳伯伯同行',
    completed: true,
  },
];

export const INITIAL_CARE_LOGS = [
  {
    id: 'log-1',
    author: '林志明（長子）',
    createdAt: '今天 08:30',
    mood: '良好',
    appetite: '正常（吃完一碗地瓜粥與荷包蛋）',
    sleep: '熟睡約 7 小時，夜尿 1 次',
    note: '早上量完血壓 132/81，已確認服用早飯後血壓藥與鈣片，奶奶今天心情很不錯，準備中午去社區共餐。',
  },
  {
    id: 'log-2',
    author: '王護理師（居服員）',
    createdAt: '昨天 16:40',
    mood: '平穩',
    appetite: '正常',
    sleep: '午睡 40 分鐘',
    note: '協助完成下肢肌力伸展 20 分鐘與居家環境防滑檢查（浴室防滑墊已重新壓平），膝蓋無紅腫不適。',
  },
  {
    id: 'log-3',
    author: '林淑芬（次女）',
    createdAt: '3 天前 20:15',
    mood: '略疲倦',
    appetite: '稍減（晚餐吃七分飽）',
    sleep: '前晚較晚入睡',
    note: '晚上血壓微偏高（145/91），已請媽媽靜坐休息並減少睡前看電視時間，隔日早上追蹤已恢復平穩。',
  },
];

export const SENIOR_RESOURCES = [
  {
    id: 'res-1',
    name: '大安區樂齡日照與失智友善據點',
    category: '日間照顧',
    district: '大安區',
    address: '台北市大安區和平東路二段 118 巷 12 號',
    phone: '02-2732-8899',
    hours: '週一至週五 08:00 - 17:30',
    tags: ['長照 2.0 特約', '失智友善', '無障礙電梯', '交通車接送'],
    description: '提供日間生活照顧、認知促進課程、營養午餐與復能運動，減輕家庭白天照護壓力。',
  },
  {
    id: 'res-2',
    name: '台北市南區輔具中心（大安分站）',
    category: '輔具資源',
    district: '大安區',
    address: '台北市大安區辛亥路三段 15 號 1 樓',
    phone: '02-2738-9012',
    hours: '週一至週六 09:00 - 17:00',
    tags: ['免費輔具評估', '輪椅/助行器租借', '居家無障礙諮詢'],
    description: '可預約物理治療師進行輔具適配評估，協助申請長照輔具補助與居家扶手改善。',
  },
  {
    id: 'res-3',
    name: '台大醫院 老年醫學與高齡友善門診',
    category: '友善醫療',
    district: '中正區',
    address: '台北市中正區中山南路 7 號',
    phone: '02-2312-3456',
    hours: '週一至週五 08:30 - 17:00',
    tags: ['整合門診', '藥事整合諮詢', '輪椅借用服務', '敬老優先櫃檯'],
    description: '整合多科慢性病用藥，避免重複用藥風險，並提供高齡衰弱評估與營養衛教。',
  },
  {
    id: 'res-4',
    name: '錦安里社區關懷據點暨共餐食堂',
    category: '社區共餐',
    district: '大安區',
    address: '台北市大安區金山南路二段 203 巷 8 號',
    phone: '02-2391-5566',
    hours: '週一、三、五 10:00 - 14:00',
    tags: ['長輩共餐', '血壓量測站', '懷舊桌遊', '平緩坡道'],
    description: '鼓勵長輩走出家門與鄰里互動，提供低鹽軟質健康餐食及志工電話問安服務。',
  },
  {
    id: 'res-5',
    name: '信義銀髮智慧復能運動館',
    category: '健康促進',
    district: '信義區',
    address: '台北市信義區松德路 168 號 2 樓',
    phone: '02-2727-6611',
    hours: '週二至週日 09:00 - 18:00',
    tags: ['油壓肌力設備', '跌倒預防班', '無障礙廁所', '物理治療師駐點'],
    description: '專為 65 歲以上設計的安全油壓器材，依長輩關節狀況客製防跌與肌少症預防課程。',
  },
  {
    id: 'res-6',
    name: '衛福部 1966 長照服務專線暨喘息媒合',
    category: '政府補助',
    district: '全區適用',
    address: '手機或市話直撥 1966（前 5 分鐘免費）',
    phone: '1966',
    hours: '週一至週五 08:30 - 17:30',
    tags: ['長照等級評估', '居家服務申請', '家庭照顧者喘息', '交通接送補助'],
    description: '由各縣市照管中心派員到府評估失能等級（CMS 2-8 級），媒合居家照服、喘息服務與補助。',
  },
];
