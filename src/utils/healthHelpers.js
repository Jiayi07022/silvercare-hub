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

export function evaluateBloodPressure(systolic, diastolic) {
  if (!systolic || !diastolic) {
    return { level: 'unknown', label: '尚未量測', advice: '請定期量測早晨起床後血壓。' };
  }
  if (systolic >= 160 || diastolic >= 100) {
    return {
      level: 'danger',
      label: '血壓過高警訊',
      advice: '數值明顯偏高，請靜坐休息 15 分鐘後重測，若持續偏高或有頭暈胸悶請立即聯繫家屬或就醫。',
    };
  }
  if (systolic >= 140 || diastolic >= 90) {
    return {
      level: 'warning',
      label: '偏高需留意',
      advice: '略高於理想標準（140/90 以下），建議確認今日血壓藥是否已服用，並減少鈉攝取。',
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
    label: '血壓控制理想',
    advice: '數值處於長輩良好控制區間，請繼續保持規律作息與服藥。',
  };
}

export function evaluateGlucose(glucose, type = '空腹') {
  if (!glucose) {
    return { level: 'unknown', label: '尚未紀錄', advice: '可搭配飲食紀錄追蹤血糖變化。' };
  }
  if (type === '空腹') {
    if (glucose >= 126) {
      return { level: 'warning', label: '空腹偏高', advice: '空腹血糖達 126 mg/dL 以上，建議留意晚餐澱粉份量並提供給醫師參考。' };
    }
    if (glucose < 70) {
      return { level: 'danger', label: '低血糖警訊', advice: '血糖過低！請立即補充 15 克含糖食物（如半杯果汁或糖果）並通知家屬。' };
    }
    if (glucose >= 100) {
      return { level: 'caution', label: '略高注意', advice: '空腹血糖略高於 100 mg/dL，建議飯後散步 15 分鐘協助穩定血糖。' };
    }
    return { level: 'good', label: '空腹血糖正常', advice: '空腹血糖控制十分穩定！' };
  }
  // 飯後 2 小時
  if (glucose >= 180) {
    return { level: 'warning', label: '飯後偏高', advice: '飯後血糖偏高，下餐可先吃蔬菜與蛋白質再吃主食。' };
  }
  if (glucose < 70) {
    return { level: 'danger', label: '低血糖警訊', advice: '請立即補充糖分並密切觀察意識狀態。' };
  }
  return { level: 'good', label: '飯後血糖平穩', advice: '飯後血糖維持良好，請繼續保持！' };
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
