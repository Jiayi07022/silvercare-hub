// 健康指標評估與資料處理工具函式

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
