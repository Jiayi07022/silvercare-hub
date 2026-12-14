import { SENIOR_RESOURCES } from '../data/initialData.js';

// 常見銀髮口語關鍵字 → 功能捷徑對照表
const FEATURE_INDEX = [
  {
    id: 'feat-refill',
    category: '用藥與慢箋',
    icon: '💊',
    title: '慢性病連續處方箋領藥提醒',
    desc: '領藥記得攜帶「健保卡」與慢箋，查看下次領藥倒數日',
    keywords: ['健保卡', '慢箋', '領藥', '處方', '藥局', '吃藥', '用藥'],
    action: { type: 'navigate', tab: 'meds' },
  },
  {
    id: 'feat-clinic',
    category: '門診與回診',
    icon: '🏥',
    title: '近期回診與陪伴行程',
    desc: '看診記得攜帶「健保卡」與藥袋，查看回診時間與陪同人員',
    keywords: ['健保卡', '回診', '看醫生', '門診', '醫院', '行程', '看診'],
    action: { type: 'navigate', tab: 'resources' },
  },
  {
    id: 'feat-sos',
    category: '緊急醫療卡',
    icon: '🆘',
    title: '開啟長輩急救醫療卡與聯絡人',
    desc: '就醫或緊急狀況時出示血型、過敏史、慢性病與家屬電話',
    keywords: ['健保卡', '急救', '過敏', '血型', '救護車', '119', '緊急', '不舒服', '打電話', '家人'],
    action: { type: 'sos' },
  },
  {
    id: 'feat-vitals',
    category: '健康量測',
    icon: '❤️',
    title: '紀錄血壓／血糖與看趨勢圖',
    desc: '輸入今日量測數值、查看折線圖或列印就醫報表',
    keywords: ['血壓', '血糖', '心跳', '脈搏', '體重', '量測', '報表', '列印', '問題'],
    action: { type: 'navigate', tab: 'vitals' },
  },
  {
    id: 'feat-ltc',
    category: '長照與防跌',
    icon: '🧮',
    title: '長照 2.0 補助試算與居家防跌檢核',
    desc: '評估自理能力、試算政府補助額度與檢查居家防跌安全',
    keywords: ['長照', '補助', '1966', '申請', '防跌', '扶手', '止滑', '安全'],
    action: { type: 'navigate', tab: 'ltc' },
  },
  {
    id: 'feat-timer',
    category: '日常小工具',
    icon: '⏰',
    title: '靜坐／熱敷／點眼藥水計時器與大字計算機',
    desc: '使用 5 分鐘靜坐倒數、記憶小本本或特大字計算機',
    keywords: ['計時', '倒數', '眼藥水', '熱敷', '泡茶', '計算機', '算錢', '東西', '放哪裡'],
    action: { type: 'navigate', tab: 'tools' },
  },
  {
    id: 'feat-water',
    category: '今日守護',
    icon: '💧',
    title: '今日喝水打卡與身體感受紀錄',
    desc: '回到首頁記錄喝水杯數、點選今日體感或看成就徽章',
    keywords: ['喝水', '溫開水', '首頁', '體感', '頭暈', '膝蓋', '徽章', '家人'],
    action: { type: 'navigate', tab: 'dashboard' },
  },
  {
    id: 'feat-logs',
    category: '照護交接',
    icon: '📝',
    title: '家屬照護日誌與 LINE 快報',
    desc: '查看家人交接留言、複製家庭群組快報或備份資料',
    keywords: ['日誌', '留言', '交接', 'line', '備份', '簡報'],
    action: { type: 'navigate', tab: 'logs' },
  },
];

/**
 * 依長輩說出的關鍵字（例如「健保卡」「脈優」「眼鏡」），全站檢索相關項目供長輩點選確認
 */
export function searchVoiceMatches(rawQuery, { memoryNotes = [], medications = [], schedules = [], elder }) {
  const query = String(rawQuery || '')
    .replace(/[。，、！？\s]/g, '')
    .trim();
  if (!query) return [];

  const qLower = query.toLowerCase();
  const results = [];
  const seenIds = new Set();

  const pushUnique = (item) => {
    if (seenIds.has(item.id)) return;
    seenIds.add(item.id);
    results.push(item);
  };

  // 1. 優先比對「東西放哪裡」記憶小本本（最貼近找健保卡／眼鏡／鑰匙情境）
  memoryNotes.forEach((m) => {
    const text = `${m.item} ${m.place}`.toLowerCase();
    if (text.includes(qLower) || qLower.includes(m.item.toLowerCase())) {
      pushUnique({
        id: `memo-${m.id}`,
        category: '記憶小本本',
        icon: '🔖',
        title: `找「${m.item}」放哪裡`,
        desc: `位置：${m.place}（點擊唸出位置並前往小本本）`,
        speakOnSelect: `${m.item}，放在${m.place}。`,
        action: { type: 'navigate', tab: 'tools' },
      });
    }
  });

  // 2. 比對目前用藥清單
  medications.forEach((med) => {
    const text = `${med.name} ${med.purpose} ${med.note} ${med.slotLabel}`.toLowerCase();
    if (text.includes(qLower)) {
      pushUnique({
        id: `med-${med.id}`,
        category: '我的藥單',
        icon: '💊',
        title: `${med.name}（${med.slotLabel} ${med.time}）`,
        desc: `劑量：${med.dosage} ・ ${med.takenToday ? '今日已服藥 ✓' : '今日尚未服藥'}`,
        speakOnSelect: `${med.name}，建議${med.slotLabel}${med.time}服用，劑量${med.dosage}。`,
        action: { type: 'navigate', tab: 'meds' },
      });
    }
  });

  // 3. 比對陪伴與回診行程
  schedules.forEach((sch) => {
    const text = `${sch.title} ${sch.location} ${sch.category} ${sch.companion}`.toLowerCase();
    if (text.includes(qLower)) {
      pushUnique({
        id: `sch-${sch.id}`,
        category: '陪伴與回診',
        icon: '📅',
        title: sch.title,
        desc: `${sch.date} ${sch.time} ・ ${sch.location}`,
        speakOnSelect: `${sch.title}，時間是${sch.date} ${sch.time}，地點在${sch.location}。`,
        action: { type: 'navigate', tab: 'resources' },
      });
    }
  });

  // 4. 比對緊急聯絡人（例如長輩說「兒子」「女兒」「護理師」）
  if (elder?.emergencyContacts) {
    elder.emergencyContacts.forEach((c) => {
      const text = `${c.name} ${c.relation}`.toLowerCase();
      if (text.includes(qLower) || (qLower.includes('兒子') && text.includes('長子')) || (qLower.includes('女兒') && text.includes('次女'))) {
        pushUnique({
          id: `contact-${c.id}`,
          category: '聯絡家人',
          icon: '📞',
          title: `聯絡 ${c.name}`,
          desc: `電話：${c.phone}（點擊開啟聯絡與急救視窗）`,
          speakOnSelect: `為您開啟${c.name}的聯絡資訊。`,
          action: { type: 'sos' },
        });
      }
    });
  }

  // 5. 比對全站功能關鍵字（例如「健保卡」會同時帶出慢箋、回診、急救卡）
  FEATURE_INDEX.forEach((feat) => {
    const matched = feat.keywords.some(
      (kw) => qLower.includes(kw.toLowerCase()) || kw.toLowerCase().includes(qLower)
    );
    if (matched) {
      pushUnique({
        ...feat,
        speakOnSelect: `好的，馬上為您打開${feat.title}。`,
      });
    }
  });

  // 6. 比對在地銀髮資源
  SENIOR_RESOURCES.forEach((res) => {
    const text = `${res.name} ${res.category} ${res.district} ${res.tags.join(' ')}`.toLowerCase();
    if (text.includes(qLower)) {
      pushUnique({
        id: `res-${res.id}`,
        category: '在地資源',
        icon: '📍',
        title: res.name,
        desc: `${res.category} ・ 電話 ${res.phone}`,
        speakOnSelect: `${res.name}，電話是${res.phone}。`,
        action: { type: 'navigate', tab: 'resources' },
      });
    }
  });

  return results.slice(0, 6);
}
