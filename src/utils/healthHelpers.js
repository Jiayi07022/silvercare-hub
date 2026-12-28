// 健康指標評估與資料處理工具函式

export const VITAL_LIMITS = {
  systolic: { min: 60, max: 250, label: '收縮壓', unit: 'mmHg', integer: true, required: true },
  diastolic: { min: 35, max: 150, label: '舒張壓', unit: 'mmHg', integer: true, required: true },
  pulse: { min: 35, max: 200, label: '脈搏', unit: '次/分', integer: true, required: true },
  glucose: { min: 20, max: 600, label: '血糖值', unit: 'mg/dL', integer: true, required: true },
  weight: { min: 25, max: 200, label: '體重', unit: 'kg', integer: false, required: false },
};

/**
 * 驗證健康量測輸入數值是否在合理生理範圍內，阻擋異常或亂填數據
 */
export function validateVitalForm(form) {
  const errors = {};
  const parsed = {};

  for (const [key, rule] of Object.entries(VITAL_LIMITS)) {
    const raw = String(form[key] ?? '').trim();

    if (!raw) {
      if (rule.required) {
        errors[key] = `請輸入${rule.label}`;
      } else {
        parsed[key] = null;
      }
      continue;
    }

    // 阻擋非純數字格式（例如科學記號 e 或特殊符號）
    const pattern = rule.integer ? /^\d+$/ : /^\d+(\.\d{1,2})?$/;
    if (!pattern.test(raw)) {
      errors[key] = rule.integer
        ? `${rule.label}請輸入整數數字（不可含符號或小數）`
        : `${rule.label}請輸入有效數字（最多小數點後兩位）`;
      continue;
    }

    const num = Number(raw);
    if (!Number.isFinite(num) || num < rule.min || num > rule.max) {
      errors[key] = `${rule.label}須介於 ${rule.min} ~ ${rule.max} ${rule.unit} 之間`;
      continue;
    }

    parsed[key] = num;
  }

  // 交叉生理邏輯檢查：收縮壓（高壓）必須大於舒張壓（低壓）
  if (parsed.systolic !== undefined && parsed.diastolic !== undefined) {
    if (parsed.systolic <= parsed.diastolic) {
      errors.systolic = '收縮壓（高壓）必須大於舒張壓（低壓），請檢查是否填反';
      errors.diastolic = '舒張壓（低壓）必須小於收縮壓（高壓）';
    } else if (parsed.systolic - parsed.diastolic < 10) {
      errors.systolic = '收縮壓與舒張壓差距過小（須至少相差 10 mmHg），請重新確認';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    parsed,
  };
}

/**
 * 統一以臨床標準（evaluateBloodPressure / evaluateGlucose）搭配近 7 筆個人歷史平均，
 * 確保栗嘻嘻提醒與介面狀態標籤完全一致（血壓/血糖過高皆統一標示「過高」）。
 */
export function detectVitalAnomaly(newRecord, historyVitals = [], nickname = '長輩') {
  const recent = historyVitals.slice(-7);
  const bpEval = evaluateBloodPressure(newRecord.systolic, newRecord.diastolic);
  const glucoseEval = evaluateGlucose(newRecord.glucose, newRecord.glucoseType);

  const avg = (getter) =>
    recent.length > 0
      ? Math.round(recent.reduce((sum, item) => sum + getter(item), 0) / recent.length)
      : null;

  const avgSys = avg((r) => r.systolic);
  const avgDia = avg((r) => r.diastolic);
  const avgPulse = avg((r) => r.pulse);
  const avgGlucose = avg((r) => r.glucose);

  const comparisons = [];
  let severity = 'normal';

  const sysDiff = avgSys !== null ? newRecord.systolic - avgSys : 0;
  const diaDiff = avgDia !== null ? newRecord.diastolic - avgDia : 0;
  const pulseDiff = avgPulse !== null ? newRecord.pulse - avgPulse : 0;
  const glucoseDiff = avgGlucose !== null ? newRecord.glucose - avgGlucose : 0;

  // 1. 血壓判定（與 evaluateBloodPressure 門檻 140/90、160/100 完全一致）
  if (bpEval.label === '血壓過高') {
    severity = bpEval.level === 'danger' ? 'high' : 'notice';
    comparisons.push(
      avgSys !== null
        ? `血壓過高：${newRecord.systolic}/${newRecord.diastolic} mmHg（近期平均 ${avgSys}/${avgDia}）`
        : `血壓過高：${newRecord.systolic}/${newRecord.diastolic} mmHg（高於正常標準 140/90）`
    );
  } else if (bpEval.label === '血壓偏低' || (avgSys !== null && avgSys - newRecord.systolic >= 18)) {
    severity = 'notice';
    comparisons.push(
      avgSys !== null
        ? `血壓偏低：${newRecord.systolic}/${newRecord.diastolic} mmHg（近期平均 ${avgSys}/${avgDia}），起身請放慢動作`
        : `血壓偏低：${newRecord.systolic}/${newRecord.diastolic} mmHg，起身請放慢動作`
    );
  } else if (avgSys !== null && (sysDiff >= 15 || diaDiff >= 10)) {
    severity = 'notice';
    comparisons.push(
      `血壓 ${newRecord.systolic}/${newRecord.diastolic} mmHg，比近期平均（${avgSys}/${avgDia}）上升較多`
    );
  }

  // 2. 血糖判定（與 evaluateGlucose 門檻完全一致）
  if (glucoseEval.label.includes('過高')) {
    if (glucoseEval.level === 'danger') severity = 'high';
    else if (severity === 'normal') severity = 'notice';
    comparisons.push(
      avgGlucose !== null
        ? `${glucoseEval.label}：${newRecord.glucose} mg/dL（近期平均 ${avgGlucose}）`
        : `${glucoseEval.label}：${newRecord.glucose} mg/dL`
    );
  } else if (glucoseEval.label === '血糖過低') {
    severity = 'high';
    comparisons.push(`血糖過低：${newRecord.glucose} mg/dL，請立即補充糖分並通知家屬`);
  } else if (avgGlucose !== null && Math.abs(glucoseDiff) >= 30) {
    if (severity === 'normal') severity = 'notice';
    const dir = glucoseDiff >= 0 ? '高出' : '低於';
    comparisons.push(
      `${newRecord.glucoseType}血糖 ${newRecord.glucose} mg/dL，比近期平均（${avgGlucose}）${dir} ${Math.abs(glucoseDiff)} mg/dL`
    );
  }

  // 3. 脈搏判定
  if (newRecord.pulse >= 105 || newRecord.pulse <= 52 || (avgPulse !== null && Math.abs(pulseDiff) >= 18)) {
    if (severity === 'normal') severity = 'notice';
    comparisons.push(
      avgPulse !== null
        ? `脈搏 ${newRecord.pulse} 次/分，與平常平均（${avgPulse} 次/分）落差較大`
        : `脈搏 ${newRecord.pulse} 次/分，建議靜坐休息後再重測一次`
    );
  }

  if (comparisons.length === 0) {
    return {
      hasAnomaly: false,
      severity: 'normal',
      title: '數值正常！',
      message: `${nickname}～血壓 ${newRecord.systolic}/${newRecord.diastolic} 正常穩定，控制得很棒喔！`,
      comparisons: [],
    };
  }

  let title = '小提醒：數值不太一樣';
  let advice = '先坐下休息並多留意身體狀況喔！';

  if (bpEval.label === '血壓過高') {
    title = '注意！血壓過高喔';
    advice =
      severity === 'high'
        ? `血壓 ${newRecord.systolic}/${newRecord.diastolic} 過高！先休息 10 分鐘再重測，不適請通知家人！`
        : `血壓 ${newRecord.systolic}/${newRecord.diastolic} 過高！先休息並確認血壓藥是否已服用喔！`;
  } else if (glucoseEval.label === '血糖過低') {
    title = '注意！血糖過低喔';
    advice = `血糖 ${newRecord.glucose} 過低，請立即補充糖分並通知家人！`;
  } else if (glucoseEval.label.includes('過高')) {
    title = '注意！血糖過高喔';
    advice = `${newRecord.glucoseType}血糖 ${newRecord.glucose} 過高！請多喝水並留意飲食喔！`;
  } else if (bpEval.label === '血壓偏低') {
    title = '注意！血壓偏低喔';
    advice = '起身請放慢動作，多補充溫開水休息一下喔！';
  }

  return {
    hasAnomaly: true,
    severity,
    title,
    message: `${nickname}，${advice}`,
    comparisons,
  };
}

// 常見銀髮慢性病單次口服劑量安全範圍表 (mg)
const DRUG_DOSE_RULES = [
  { keywords: ['脈優', 'norvasc', 'amlodipine'], minMg: 2.5, maxMg: 10, name: '脈優 Norvasc' },
  { keywords: ['得安穩', 'diovan', 'valsartan'], minMg: 40, maxMg: 320, warnAboveMg: 160, name: '得安穩 Diovan' },
  { keywords: ['康肯', 'concor', 'bisoprolol'], minMg: 1.25, maxMg: 10, name: '康肯 Concor' },
  { keywords: ['庫魯化', 'glucophage', 'metformin'], minMg: 250, maxMg: 1000, name: '庫魯化 Glucophage' },
  { keywords: ['佳糖維', 'januvia', 'sitagliptin'], minMg: 25, maxMg: 100, name: '佳糖維 Januvia' },
  { keywords: ['恩排糖', 'jardiance', 'empagliflozin'], minMg: 5, maxMg: 25, name: '恩排糖 Jardiance' },
  { keywords: ['冠脂妥', 'crestor', 'rosuvastatin'], minMg: 5, maxMg: 40, warnAboveMg: 20, name: '冠脂妥 Crestor' },
  { keywords: ['伯基', 'bokey', 'aspirin'], minMg: 50, maxMg: 325, warnAboveMg: 100, name: '伯基 Aspirin' },
  { keywords: ['保栓通', 'plavix', 'clopidogrel'], minMg: 75, maxMg: 150, warnAboveMg: 75, name: '保栓通 Plavix' },
  { keywords: ['耐適恩', 'nexium', 'esomeprazole'], minMg: 20, maxMg: 40, name: '耐適恩 Nexium' },
];

const INTERACTION_PAIRS = [
  {
    a: ['耐適恩', 'nexium', 'esomeprazole'],
    b: ['保栓通', 'plavix', 'clopidogrel'],
    severity: 'danger',
    title: '藥物交互作用警訊（耐適恩 ＋ 保栓通）',
    detail: '耐適恩可能降低保栓通的抗血栓藥效，建議回診請醫師評估是否改用其他胃藥。',
  },
  {
    a: ['伯基', 'bokey', 'aspirin'],
    b: ['保栓通', 'plavix', 'clopidogrel'],
    severity: 'warning',
    title: '雙重抗血小板併用提醒（伯基 ＋ 保栓通）',
    detail: '併用兩者會提高腸胃出血或瘀青風險，請確認為心臟科醫囑並留意有無黑便。',
  },
  {
    a: ['脈優', 'norvasc', 'amlodipine'],
    b: ['得安穩', 'diovan', 'valsartan', '康肯', 'concor', 'bisoprolol'],
    severity: 'warning',
    title: '多重降血壓藥併用提醒',
    detail: '同時使用多種降壓藥效果較強，長輩早起或站立時請放慢動作避免低血壓頭暈。',
  },
  {
    a: ['庫魯化', 'glucophage', 'metformin'],
    b: ['恩排糖', 'jardiance', 'empagliflozin', '佳糖維', 'januvia', 'sitagliptin'],
    severity: 'warning',
    title: '雙重血糖藥併用提醒',
    detail: '合併使用兩種血糖藥請務必隨餐或飯後服用，多補充水分並留意低血糖手抖冒冷汗。',
  },
];

function matchKeywords(text, keywords) {
  const lower = String(text || '').toLowerCase();
  return keywords.some((k) => lower.includes(k.toLowerCase()));
}

/**
 * 偵測單筆用藥的劑量（顆數／毫克數）是否處於合理安全範圍
 * 支援直接傳入數字物件 { dosageMg, dosageCount } 或文字字串
 */
export function evaluateMedicationDosage(drugName, dosageInput) {
  let count = null;
  let mg = null;

  if (dosageInput && typeof dosageInput === 'object') {
    if (dosageInput.dosageCount !== '' && dosageInput.dosageCount !== null && dosageInput.dosageCount !== undefined) {
      count = Number(dosageInput.dosageCount);
    }
    if (dosageInput.dosageMg !== '' && dosageInput.dosageMg !== null && dosageInput.dosageMg !== undefined) {
      mg = Number(dosageInput.dosageMg);
    }
  } else {
    const raw = String(dosageInput || '').trim();
    if (!raw) {
      return { level: 'warning', label: '未填劑量', message: '請輸入服用顆數與毫克數。' };
    }
    if (/-\s*\d/.test(raw)) {
      return { level: 'danger', label: '劑量異常', message: '劑量不可為負數，請重新檢查輸入。' };
    }
    const pillMatch = raw.match(/(\d+(?:\.\d+)?)\s*(顆|錠|粒)/);
    if (pillMatch) count = Number(pillMatch[1]);
    const mgMatch = raw.match(/(\d+(?:\.\d+)?)\s*(mg|毫克)/i);
    if (mgMatch) mg = Number(mgMatch[1]);
  }

  if (count === null && mg === null) {
    return { level: 'warning', label: '未填劑量', message: '請輸入至少一項數字（毫克 mg 或顆數）。' };
  }

  // 1. 檢查顆數
  if (count !== null) {
    if (!Number.isFinite(count) || count <= 0) {
      return { level: 'danger', label: '顆數異常', message: '單次服用顆數必須大於 0，請重新確認。' };
    }
    if (count > 6) {
      return {
        level: 'danger',
        label: '顆數過高警訊',
        message: `單次填寫 ${count} 顆，超出一般單次口服顆數（0.5～4 顆），請核對藥袋！`,
      };
    }
    if (count > 3) {
      return {
        level: 'warning',
        label: '顆數偏多提醒',
        message: `單次服用 ${count} 顆，建議再次確認藥袋指示。`,
      };
    }
  }

  // 2. 檢查毫克數 (mg)
  if (mg !== null) {
    if (!Number.isFinite(mg) || mg <= 0) {
      return { level: 'danger', label: '毫克異常', message: '毫克數必須大於 0（不須填可留空）。' };
    }

    const rule = DRUG_DOSE_RULES.find((r) => matchKeywords(drugName, r.keywords));
    if (rule) {
      if (mg > rule.maxMg) {
        return {
          level: 'danger',
          label: '劑量超標警訊',
          message: `${rule.name} 單次建議上限約 ${rule.maxMg}mg，您輸入了 ${mg}mg，請確認是否多打了數字！`,
        };
      }
      if (mg < rule.minMg) {
        return {
          level: 'warning',
          label: '劑量偏低提醒',
          message: `${rule.name} 一般常見劑量為 ${rule.minMg}～${rule.warnAboveMg || rule.maxMg}mg，目前為 ${mg}mg。`,
        };
      }
      if (rule.warnAboveMg && mg > rule.warnAboveMg) {
        return {
          level: 'warning',
          label: '高劑量留意',
          message: `${rule.name} 單次 ${mg}mg 偏高（常見維持劑量為 ${rule.minMg}～${rule.warnAboveMg}mg），請確認醫囑。`,
        };
      }
      return {
        level: 'good',
        label: '劑量正常',
        message: `${mg}mg 符合 ${rule.name} 常見建議範圍（${rule.minMg}～${rule.warnAboveMg || rule.maxMg}mg）。`,
      };
    }

    if (mg > 2000) {
      return {
        level: 'danger',
        label: '劑量過高警訊',
        message: `單次輸入 ${mg}mg 明顯超出一般口服藥物劑量，請確認是否誤填。`,
      };
    }
  }

  return { level: 'good', label: '劑量正常', message: '劑量數值在合理範圍內。' };
}

/**
 * 檢查欲新增藥物與現有用藥／過敏史是否有重複或交互作用衝突
 */
export function checkMedicationConflicts(newMed, existingMeds = [], elder = null) {
  const items = [];
  const baseNewName = String(newMed?.name || '')
    .split('(')[0]
    .trim()
    .toLowerCase();

  // 1. 檢查重複用藥
  for (const med of existingMeds) {
    const baseExisting = String(med.name || '')
      .split('(')[0]
      .trim()
      .toLowerCase();
    if (baseNewName && baseExisting && (baseNewName.includes(baseExisting) || baseExisting.includes(baseNewName))) {
      items.push({
        severity: 'danger',
        title: `重複用藥衝突（${med.name}）`,
        detail: `藥單「${med.slotLabel}」已經有相同藥物，重複服用可能導致過量風險！`,
      });
    }
  }

  // 2. 檢查已知藥物交互作用
  for (const pair of INTERACTION_PAIRS) {
    const newIsA = matchKeywords(newMed?.name, pair.a);
    const newIsB = matchKeywords(newMed?.name, pair.b);
    if (!newIsA && !newIsB) continue;

    const counterpart = existingMeds.find((m) =>
      matchKeywords(m.name, newIsA ? pair.b : pair.a)
    );
    if (counterpart) {
      items.push({
        severity: pair.severity,
        title: pair.title,
        detail: `${pair.detail}（目前已服用：${counterpart.name}）`,
      });
    }
  }

  // 3. 檢查長輩過敏史（支援盤尼西林、阿斯匹靈／伯基、消炎止痛藥與任何自訂過敏詞彙）
  if (elder?.allergies?.length) {
    const ALLERGY_GROUPS = [
      {
        label: '盤尼西林類抗生素',
        allergyKeys: ['盤尼西林', 'penicillin', '安莫西林', 'amoxicillin'],
        drugKeys: ['盤尼西林', 'penicillin', 'amoxicillin', '安莫西林', 'augmentin'],
      },
      {
        label: '阿斯匹靈（Aspirin／伯基）',
        allergyKeys: ['阿斯匹靈', 'aspirin', '伯基', 'bokey', '水楊酸'],
        drugKeys: ['阿斯匹靈', 'aspirin', '伯基', 'bokey'],
      },
      {
        label: '非類固醇消炎止痛藥 (NSAIDs)',
        allergyKeys: ['nsaid', '布洛芬', 'ibuprofen', '止痛消炎', '普拿疼以外消炎藥'],
        drugKeys: ['ibuprofen', '布洛芬', 'diclofenac', 'naproxen', 'celebrex', '希樂葆'],
      },
      {
        label: '磺胺類藥物',
        allergyKeys: ['磺胺', 'sulfa', 'sulfamethoxazole'],
        drugKeys: ['磺胺', 'sulfa', 'baktar', '撲菌特'],
      },
    ];

    const matchedReasons = [];
    for (const group of ALLERGY_GROUPS) {
      const hasAllergy = elder.allergies.some((a) => matchKeywords(a, group.allergyKeys));
      if (hasAllergy && matchKeywords(newMed?.name, group.drugKeys)) {
        matchedReasons.push(group.label);
      }
    }

    // 通用比對：個案自訂的任何過敏原名稱直接出現在藥品名稱中（僅在上方分類未命中時補充，避免重複文字）
    if (matchedReasons.length === 0) {
      for (const rawAllergy of elder.allergies) {
        const tokens = String(rawAllergy || '')
          .split(/[\s()（）,，、/]+/)
          .map((t) => t.trim())
          .filter((t) => t.length >= 2);
        if (tokens.some((tok) => matchKeywords(newMed?.name, [tok]))) {
          if (!matchedReasons.includes(rawAllergy)) {
            matchedReasons.push(rawAllergy);
          }
        }
      }
    }

    if (matchedReasons.length > 0) {
      items.push({
        severity: 'danger',
        title: '過敏史衝突警訊！',
        detail: `個案檔案註記對「${matchedReasons.join('、')}」過敏，請勿使用此藥並立即告知醫師／藥師！`,
      });
    }
  }

  const hasDanger = items.some((i) => i.severity === 'danger');
  const maxSeverity = hasDanger ? 'danger' : items.length > 0 ? 'warning' : 'none';

  return {
    hasConflict: items.length > 0,
    maxSeverity,
    items,
  };
}

/**
 * 計算單筆藥物的即時服藥時效狀態（已服／已逾時未服／正值服藥時間／倒數提醒）
 */
export function getMedicationTimingStatus(med, now = new Date()) {
  if (!med) {
    return { state: 'upcoming', badgeClass: 'status-caution', label: '待服藥', overdueMin: 0 };
  }
  if (med.takenToday) {
    return {
      state: 'taken',
      badgeClass: 'status-good',
      label: med.takenAt ? `已於 ${med.takenAt} 服用` : '今日已服用',
      overdueMin: 0,
    };
  }
  const match = String(med.time || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!match) {
    return { state: 'upcoming', badgeClass: 'status-caution', label: '待服藥', overdueMin: 0 };
  }
  const scheduledMin = Number(match[1]) * 60 + Number(match[2]);
  const currentMin = now.getHours() * 60 + now.getMinutes();
  const diffMin = currentMin - scheduledMin;

  const formatDuration = (mins) => {
    const abs = Math.max(1, Math.round(Math.abs(mins)));
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    if (h > 0 && m > 0) return `${h} 小時 ${m} 分`;
    if (h > 0) return `${h} 小時`;
    return `${m} 分鐘`;
  };

  if (diffMin > 15) {
    return {
      state: 'overdue',
      badgeClass: 'status-danger',
      label: `已逾時未服（逾 ${formatDuration(diffMin)}）`,
      overdueMin: diffMin,
    };
  }
  if (diffMin >= -30) {
    return {
      state: 'due',
      badgeClass: 'status-warning',
      label:
        diffMin > 0
          ? `正值服藥時間（已過 ${diffMin} 分）`
          : diffMin === 0
            ? '正值服藥時間'
            : `即將服藥（${Math.abs(diffMin)} 分後）`,
      overdueMin: 0,
    };
  }
  return {
    state: 'upcoming',
    badgeClass: 'status-caution',
    label: `還有 ${formatDuration(diffMin)}`,
    overdueMin: 0,
  };
}

/**
 * 掃描整份目前藥單的劑量與交互作用狀態
 */
export function scanMedicationListSafety(medications = [], elder = null) {
  const issues = [];

  medications.forEach((med, idx) => {
    const doseEval = evaluateMedicationDosage(
      med.name,
      med.dosageMg !== undefined || med.dosageCount !== undefined
        ? { dosageMg: med.dosageMg, dosageCount: med.dosageCount }
        : med.dosage
    );
    if (doseEval.level === 'danger' || doseEval.level === 'warning') {
      issues.push({
        id: `dose-${med.id}`,
        severity: doseEval.level,
        title: `${med.name}：${doseEval.label}`,
        detail: doseEval.message,
      });
    }

    const others = medications.slice(idx + 1);
    const conflict = checkMedicationConflicts(med, others, elder);
    conflict.items.forEach((c, cIdx) => {
      issues.push({
        id: `conf-${med.id}-${cIdx}`,
        severity: c.severity,
        title: c.title,
        detail: c.detail,
      });
    });
  });

  return issues;
}

export function evaluateBloodPressure(systolic, diastolic) {
  if (!systolic || !diastolic) {
    return { level: 'unknown', label: '尚未量測', advice: '請定期量測早晨起床後血壓。' };
  }
  if (systolic >= 160 || diastolic >= 100) {
    return {
      level: 'danger',
      label: '血壓過高',
      advice: '血壓明顯過高，請靜坐休息 15 分鐘後重測，若持續過高或有頭暈胸悶請立即聯繫家屬或就醫。',
    };
  }
  if (systolic >= 140 || diastolic >= 90) {
    return {
      level: 'warning',
      label: '血壓過高',
      advice: '高於正常標準（140/90 以下），建議確認今日血壓藥是否已服用，並減少鈉攝取。',
    };
  }
  if (systolic < 90 || diastolic < 60) {
    return {
      level: 'warning',
      label: '血壓偏低',
      advice: '起身時請放慢動作避免姿勢性低血壓頭暈，適時補充水分。',
    };
  }
  return {
    level: 'good',
    label: '血壓正常',
    advice: '數值處於長輩良好控制區間，請繼續保持規律作息與服藥。',
  };
}

export function evaluateGlucose(glucose, type = '空腹') {
  if (!glucose) {
    return { level: 'unknown', label: '尚未紀錄', advice: '可搭配飲食紀錄追蹤血糖變化。' };
  }
  if (type === '空腹') {
    if (glucose >= 200) {
      return { level: 'danger', label: '空腹血糖過高', advice: '空腹血糖明顯過高，請多喝水並盡快與醫師或家屬聯繫確認用藥。' };
    }
    if (glucose >= 126) {
      return { level: 'warning', label: '空腹血糖過高', advice: '空腹血糖達 126 mg/dL 以上，建議留意晚餐澱粉份量並提供給醫師參考。' };
    }
    if (glucose < 70) {
      return { level: 'danger', label: '血糖過低', advice: '血糖過低！請立即補充 15 克含糖食物（如半杯果汁或糖果）並通知家屬。' };
    }
    if (glucose >= 100) {
      return { level: 'caution', label: '空腹略高', advice: '空腹血糖略高於 100 mg/dL，建議飯後散步 15 分鐘協助穩定血糖。' };
    }
    return { level: 'good', label: '空腹血糖正常', advice: '空腹血糖控制十分穩定！' };
  }
  // 飯後 2 小時
  if (glucose >= 240) {
    return { level: 'danger', label: '飯後血糖過高', advice: '飯後血糖明顯過高，請補充水分並密切留意身體狀況，必要時聯繫醫師。' };
  }
  if (glucose >= 180) {
    return { level: 'warning', label: '飯後血糖過高', advice: '飯後血糖過高，下餐可先吃蔬菜與蛋白質再吃主食。' };
  }
  if (glucose < 70) {
    return { level: 'danger', label: '血糖過低', advice: '請立即補充糖分並密切觀察意識狀態。' };
  }
  return { level: 'good', label: '飯後血糖正常', advice: '飯後血糖維持良好，請繼續保持！' };
}

export function getMedAdherence(medications) {
  if (!medications.length) return { taken: 0, total: 0, percent: 0 };
  const taken = medications.filter((m) => m.takenToday).length;
  const total = medications.length;
  return {
    taken,
    total,
    percent: Math.round((taken / total) * 100),
  };
}

export function exportVitalsToCsv(vitals, elderName) {
  const headers = ['日期', '時間', '收縮壓(mmHg)', '舒張壓(mmHg)', '脈搏(次/分)', '血糖(mg/dL)', '量測類型', '體重(kg)', '精神/狀態'];
  const rows = vitals.map((v) => [
    v.date,
    v.time,
    v.systolic,
    v.diastolic,
    v.pulse,
    v.glucose,
    v.glucoseType,
    v.weight ?? '',
    v.mood ?? '',
  ]);
  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${elderName}_健康量測紀錄_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildFamilyLineSummary({ elder, medications, vitals, logs, schedules }) {
  const adherence = getMedAdherence(medications);
  const latestVital = vitals[vitals.length - 1];
  const bpEval = latestVital ? evaluateBloodPressure(latestVital.systolic, latestVital.diastolic) : null;
  const pendingMeds = medications.filter((m) => !m.takenToday).map((m) => `${m.slotLabel} ${m.name}`);
  const nextSchedule = schedules.find((s) => !s.completed);
  const latestLog = logs[0];

  return [
    `【樂齡守護｜${elder.nickname} 今日照護快報】`,
    `📅 日期：${new Date().toLocaleDateString('zh-TW')}`,
    `💊 今日服藥進度：${adherence.taken} / ${adherence.total}（${adherence.percent}%）`,
    pendingMeds.length > 0 ? `⏰ 尚未服用：${pendingMeds.join('、')}` : '✅ 今日藥物已全數服用完畢！',
    latestVital
      ? `❤️ 最新量測（${latestVital.label} ${latestVital.time}）：血壓 ${latestVital.systolic}/${latestVital.diastolic} mmHg（${bpEval.label}）、脈搏 ${latestVital.pulse}、${latestVital.glucoseType}血糖 ${latestVital.glucose} mg/dL`
      : '❤️ 尚無今日量測紀錄',
    nextSchedule ? `🗓️ 近期行程：${nextSchedule.date} ${nextSchedule.time} ${nextSchedule.title}` : '',
    latestLog ? `📝 最新交接（${latestLog.author}）：${latestLog.note}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * 臨床風險分級與血流動力學指標計算（脈壓差 PP、平均動脈壓 MAP、RPM 風險分層）
 * - 脈壓差 PP = SBP - DBP（正常 30–50 mmHg；>=60 mmHg 提示銀髮動脈硬化風險）
 * - 平均動脈壓 MAP = DBP + (SBP - DBP) / 3（正常 70–100 mmHg）
 */
export function computeClinicalRiskSummary({ vitals = [], medications = [], elder = null }) {
  const latest = vitals[vitals.length - 1] || null;
  const adherence = getMedAdherence(medications);
  const safetyIssues = scanMedicationListSafety(medications, elder);

  const pulsePressure = latest ? latest.systolic - latest.diastolic : null;
  const map = latest ? Math.round(latest.diastolic + (latest.systolic - latest.diastolic) / 3) : null;

  let score = 0;
  const triggers = [];

  if (latest) {
    const bp = evaluateBloodPressure(latest.systolic, latest.diastolic);
    const gl = evaluateGlucose(latest.glucose, latest.glucoseType);

    if (bp.level === 'danger') {
      score += 3;
      triggers.push(`血壓重度過高（${latest.systolic}/${latest.diastolic} mmHg）`);
    } else if (bp.level === 'warning') {
      score += 2;
      triggers.push(`${bp.label}（${latest.systolic}/${latest.diastolic} mmHg）`);
    }

    if (pulsePressure !== null && pulsePressure >= 60) {
      score += 1;
      triggers.push(`脈壓差偏寬（${pulsePressure} mmHg，留意動脈硬化風險）`);
    }

    if (gl.level === 'danger') {
      score += 3;
      triggers.push(`${gl.label}（${latest.glucose} mg/dL）`);
    } else if (gl.level === 'warning') {
      score += 2;
      triggers.push(`${gl.label}（${latest.glucose} mg/dL）`);
    }

    if (latest.pulse >= 105 || latest.pulse <= 52) {
      score += 1;
      triggers.push(`脈搏異常（${latest.pulse} 次/分）`);
    }
  }

  if (safetyIssues.some((i) => i.severity === 'danger')) {
    score += 3;
    triggers.push('存在高風險用藥衝突／過敏警訊');
  } else if (safetyIssues.length > 0) {
    score += 1;
    triggers.push(`有 ${safetyIssues.length} 項用藥安全提醒`);
  }

  if (adherence.total > 0 && adherence.percent < 50) {
    score += 1;
    triggers.push(`今日服藥達成率偏低（${adherence.percent}%）`);
  }

  let level = 'good';
  let label = '低風險（穩定追蹤）';
  let action = '維持規律量測與按時服藥，持續遠距觀察即可。';

  if (score >= 4) {
    level = 'danger';
    label = '高風險（建議醫療介入）';
    action = '建議立即靜坐複測，並聯繫主要照護家屬或回診由專科醫師評估處置。';
  } else if (score >= 2) {
    level = 'warning';
    label = '中風險（加強追蹤）';
    action = '建議確認當日服藥狀況、增加早晚血壓監測頻率，並於回診時提供趨勢報表。';
  }

  return {
    score,
    level,
    label,
    action,
    triggers,
    pulsePressure,
    map,
    adherence,
  };
}

/**
 * 產出國際醫療交接標準 SBAR 格式（Situation / Background / Assessment / Recommendation）
 */
export function buildSbarHandover({ elder, medications = [], vitals = [], logs = [] }) {
  const latest = vitals[vitals.length - 1] || null;
  const risk = computeClinicalRiskSummary({ vitals, medications, elder });
  const pendingMeds = medications.filter((m) => !m.takenToday).map((m) => `${m.slotLabel} ${m.name}`);

  return [
    `【SBAR 臨床照護交接單｜${elder.name}（${elder.age} 歲）】`,
    `產出時間：${new Date().toLocaleString('zh-TW', { hour12: false })}`,
    '',
    `[S｜現況 Situation]`,
    latest
      ? `最新生命徵象（${latest.label} ${latest.time}）：BP ${latest.systolic}/${latest.diastolic} mmHg（PP ${risk.pulsePressure} / MAP ${risk.map} mmHg）、HR ${latest.pulse} bpm、${latest.glucoseType}血糖 ${latest.glucose} mg/dL。`
      : '尚無最新生命徵象量測紀錄。',
    `今日服藥順從性：${risk.adherence.taken}/${risk.adherence.total} 項（${risk.adherence.percent}%）${
      pendingMeds.length > 0 ? `；待服：${pendingMeds.join('、')}` : '；全數完成'
    }。`,
    '',
    `[B｜背景 Background]`,
    `慢性病史：${(elder.chronicConditions || []).join('、') || '無紀錄'}`,
    `過敏史：${(elder.allergies || []).join('、') || '無已知過敏史'}`,
    `主要就診醫院：${elder.primaryHospital || '未設定'}`,
    '',
    `[A｜評估 Assessment]`,
    `臨床風險分級：${risk.label}（風險積分 ${risk.score}）`,
    risk.triggers.length > 0 ? `主要觸發指標：${risk.triggers.join('；')}` : '目前各項監測指標皆位於目標控制區間。',
    logs[0] ? `近期照護觀察（${logs[0].author}）：${logs[0].note}` : '',
    '',
    `[R｜建議 Recommendation]`,
    risk.action,
  ]
    .filter((line) => line !== undefined)
    .join('\n');
}

/**
 * 匯出符合 HL7 FHIR R4（LOINC + UCUM）標準之 JSON Bundle，
 * 可對接醫院電子病歷（EHR）或衛福部 TW Core IG 遠距照護交換架構。
 */
export function exportFhirR4Bundle({ elder, medications = [], vitals = [] }) {
  const patientId = elder.id || 'patient-1';
  const nowIso = new Date().toISOString();

  const entries = [
    {
      fullUrl: `urn:uuid:${patientId}`,
      resource: {
        resourceType: 'Patient',
        id: patientId,
        name: [{ use: 'official', text: elder.name }],
        address: [{ text: elder.residence || '' }],
        extension: [
          {
            url: 'http://silvercare.tw/fhir/StructureDefinition/blood-type',
            valueString: elder.bloodType || '未知',
          },
          {
            url: 'http://silvercare.tw/fhir/StructureDefinition/age-years',
            valueInteger: Number(elder.age) || 0,
          },
        ],
      },
    },
  ];

  // AllergyIntolerance 資源
  (elder.allergies || []).forEach((allergy, idx) => {
    entries.push({
      fullUrl: `urn:uuid:allergy-${idx + 1}`,
      resource: {
        resourceType: 'AllergyIntolerance',
        id: `allergy-${idx + 1}`,
        clinicalStatus: {
          coding: [{ system: 'http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical', code: 'active' }],
        },
        code: { text: allergy },
        patient: { reference: `Patient/${patientId}` },
      },
    });
  });

  // MedicationStatement 資源
  medications.forEach((med) => {
    entries.push({
      fullUrl: `urn:uuid:${med.id}`,
      resource: {
        resourceType: 'MedicationStatement',
        id: med.id,
        status: med.takenToday ? 'completed' : 'active',
        medicationCodeableConcept: { text: med.name },
        subject: { reference: `Patient/${patientId}` },
        dosage: [
          {
            text: `${med.slotLabel} ${med.time}｜${med.dosage}`,
            patientInstruction: med.note || '',
          },
        ],
      },
    });
  });

  // Observation 資源（血壓 Panel 85354-9、脈搏 8867-4、血糖 2339-0）
  vitals.slice(-14).forEach((v, idx) => {
    const effTime = `${v.date}T${v.time || '08:00'}:00+08:00`;
    entries.push({
      fullUrl: `urn:uuid:obs-bp-${idx + 1}`,
      resource: {
        resourceType: 'Observation',
        id: `obs-bp-${idx + 1}`,
        status: 'final',
        category: [
          {
            coding: [
              {
                system: 'http://terminology.hl7.org/CodeSystem/observation-category',
                code: 'vital-signs',
                display: 'Vital Signs',
              },
            ],
          },
        ],
        code: {
          coding: [{ system: 'http://loinc.org', code: '85354-9', display: 'Blood pressure panel' }],
          text: 'Blood Pressure',
        },
        subject: { reference: `Patient/${patientId}` },
        effectiveDateTime: effTime,
        component: [
          {
            code: { coding: [{ system: 'http://loinc.org', code: '8480-6', display: 'Systolic blood pressure' }] },
            valueQuantity: { value: v.systolic, unit: 'mmHg', system: 'http://unitsofmeasure.org', code: 'mm[Hg]' },
          },
          {
            code: { coding: [{ system: 'http://loinc.org', code: '8462-4', display: 'Diastolic blood pressure' }] },
            valueQuantity: { value: v.diastolic, unit: 'mmHg', system: 'http://unitsofmeasure.org', code: 'mm[Hg]' },
          },
        ],
      },
    });

    entries.push({
      fullUrl: `urn:uuid:obs-hr-${idx + 1}`,
      resource: {
        resourceType: 'Observation',
        id: `obs-hr-${idx + 1}`,
        status: 'final',
        code: { coding: [{ system: 'http://loinc.org', code: '8867-4', display: 'Heart rate' }] },
        subject: { reference: `Patient/${patientId}` },
        effectiveDateTime: effTime,
        valueQuantity: { value: v.pulse, unit: 'beats/min', system: 'http://unitsofmeasure.org', code: '/min' },
      },
    });

    entries.push({
      fullUrl: `urn:uuid:obs-gl-${idx + 1}`,
      resource: {
        resourceType: 'Observation',
        id: `obs-gl-${idx + 1}`,
        status: 'final',
        code: {
          coding: [{ system: 'http://loinc.org', code: '2339-0', display: 'Glucose [Mass/volume] in Blood' }],
          text: `${v.glucoseType}血糖`,
        },
        subject: { reference: `Patient/${patientId}` },
        effectiveDateTime: effTime,
        valueQuantity: { value: v.glucose, unit: 'mg/dL', system: 'http://unitsofmeasure.org', code: 'mg/dL' },
      },
    });
  });

  const bundle = {
    resourceType: 'Bundle',
    type: 'collection',
    timestamp: nowIso,
    meta: {
      profile: ['https://twcore.mohw.gov.tw/ig/twcore/StructureDefinition/Bundle-twcore'],
    },
    entry: entries,
  };

  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/fhir+json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${elder.name}_FHIR_R4_Bundle_${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
