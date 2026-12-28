import React, { useEffect, useState } from 'react';
import {
  ArrowUp,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  HeartPulse,
  Home,
  Pencil,
  Pill,
  Plus,
  ShieldCheck,
  Utensils,
  Wrench,
} from 'lucide-react';
import {
  ELDER_PROFILE,
  INITIAL_CARE_LOGS,
  INITIAL_MEDICATIONS,
  INITIAL_SCHEDULES,
  INITIAL_VITALS,
  LIN_DAEN_FAMILY_CONTACTS,
  SECOND_ELDER_PROFILE,
} from './data/initialData';
import AccessibilityBar from './components/AccessibilityBar';
import DashboardView from './components/DashboardView';
import MedicationView from './components/MedicationView';
import VitalsView from './components/VitalsView';
import WellnessView from './components/WellnessView';
import SeniorToolsView from './components/SeniorToolsView';
import CareLogView from './components/CareLogView';
import EmergencyModal from './components/EmergencyModal';
import AddElderModal from './components/AddElderModal';
import VoiceAssistantModal from './components/VoiceAssistantModal';
import SplashScreen from './components/SplashScreen';
import MascotCompanion from './components/MascotCompanion';
import BackToTopButton from './components/BackToTopButton';
import {
  detectVitalAnomaly,
  evaluateBloodPressure,
  evaluateGlucose,
  getMedAdherence,
} from './utils/healthHelpers';
import { speakText, stopSpeaking } from './utils/speech';

const STORAGE_KEY = 'silvercare_hub_state_v2';

const NAV_ITEMS = [
  { id: 'dashboard', label: '今日守護', seniorLabel: '今日守護', shortLabel: '首頁', icon: Home, seniorVisible: true },
  { id: 'meds', label: '用藥打卡', seniorLabel: '吃藥打卡', shortLabel: '用藥', icon: Pill, seniorVisible: true },
  { id: 'vitals', label: '健康趨勢', seniorLabel: '量血壓', shortLabel: '量測', icon: HeartPulse, seniorVisible: true },
  { id: 'wellness', label: '飲食紅綠燈', seniorLabel: '飲食紅綠燈', shortLabel: '飲食', icon: Utensils, seniorVisible: true },
  { id: 'tools', label: '日常小工具', seniorLabel: '日常小工具', shortLabel: '工具', icon: Wrench, seniorVisible: true },
  { id: 'logs', label: '照護交接', seniorLabel: '照護交接', shortLabel: '日誌', icon: ClipboardList, seniorVisible: false },
];

function defaultRefillDate() {
  const d = new Date();
  d.setDate(d.getDate() + 4);
  return d.toISOString().split('T')[0];
}

function formatLocalDateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * 依據每日規定重置時間（例如 '00:00' 或 '05:00'），計算目前所屬的服藥週期鍵值。
 * 若尚未到今天的重置時間，仍屬於前一天的週期；一過重置時間就會進入新週期並自動歸零打卡。
 */
function getMedResetCycleKey(now = new Date(), resetTimeStr = '00:00') {
  const [hStr, mStr] = String(resetTimeStr || '00:00').split(':');
  const resetH = Number.isFinite(Number(hStr)) ? Number(hStr) : 0;
  const resetM = Number.isFinite(Number(mStr)) ? Number(mStr) : 0;
  const resetPoint = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    resetH,
    resetM,
    0,
    0
  );
  const cycleDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (now < resetPoint) {
    cycleDate.setDate(cycleDate.getDate() - 1);
  }
  return `${formatLocalDateKey(cycleDate)}@${String(resetH).padStart(2, '0')}:${String(resetM).padStart(2, '0')}`;
}

const INITIAL_MEMORY_NOTES = [
  { id: 'm1', item: '老花眼鏡', place: '客廳電視櫃左邊第一個抽屜' },
  { id: 'm2', item: '健保卡與慢箋', place: '書桌藍色拉鍊資料袋裡' },
  { id: 'm3', item: '大門備用鑰匙', place: '玄關鞋櫃上方的木頭掛鉤' },
];

const INITIAL_DOCTOR_QUESTIONS = [
  { id: 'dq1', text: '早上吃完脈優血壓藥偶爾微暈，需要調整劑量嗎？', asked: false },
  { id: 'dq2', text: '膝蓋關節微痠時可以貼市售消炎貼布嗎？', asked: false },
];

function getTimeGreetingData() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 11) {
    return {
      greeting: '早上好呀！',
      careTip: '記得吃早餐、量血壓並按時吃藥喔～',
    };
  }
  if (hour >= 11 && hour < 14) {
    return {
      greeting: '中午好呀！',
      careTip: '午餐後別忘了確認要吃的藥喔～',
    };
  }
  if (hour >= 14 && hour < 18) {
    return {
      greeting: '下午好呀！',
      careTip: '多喝點溫開水、伸展一下身體喔～',
    };
  }
  return {
    greeting: '晚上好呀！',
    careTip: '睡前別忘了檢查藥物與早點休息喔～',
  };
}

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function createDefaultElderData(todayKey) {
  const defaultResetTime = '00:00';
  return {
    medications: INITIAL_MEDICATIONS.map((m) => ({ ...m, takenToday: false, takenAt: null })),
    medResetTime: defaultResetTime,
    medCycleKey: getMedResetCycleKey(new Date(), defaultResetTime),
    vitals: INITIAL_VITALS,
    schedules: INITIAL_SCHEDULES,
    careLogs: INITIAL_CARE_LOGS,
    memoryNotes: INITIAL_MEMORY_NOTES,
    doctorQuestions: INITIAL_DOCTOR_QUESTIONS,
    refillInfo: {
      hospital: '台大醫院 老年醫學科',
      nextDate: defaultRefillDate(),
      remainingCount: 2,
    },
    waterDate: todayKey,
    waterCups: 3,
    feelingDate: todayKey,
    todayFeeling: '',
    brainCorrectCount: 0,
  };
}

function createEmptyElderData(todayKey, hospital = '') {
  const defaultResetTime = '00:00';
  return {
    medications: [],
    medResetTime: defaultResetTime,
    medCycleKey: getMedResetCycleKey(new Date(), defaultResetTime),
    vitals: [],
    schedules: [],
    careLogs: [],
    memoryNotes: [],
    doctorQuestions: [],
    refillInfo: {
      hospital: hospital || '尚未設定主要就診醫院',
      nextDate: defaultRefillDate(),
      remainingCount: 3,
    },
    waterDate: todayKey,
    waterCups: 0,
    feelingDate: todayKey,
    todayFeeling: '',
    brainCorrectCount: 0,
  };
}

export default function App() {
  const saved = loadSavedState();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [fontSize, setFontSize] = useState(saved?.fontSize || 'normal');
  const [colorTheme, setColorTheme] = useState(saved?.colorTheme || 'pink-blossom');
  const [cvdMode, setCvdMode] = useState(saved?.cvdMode || 'none');
  const [speechRate, setSpeechRate] = useState(saved?.speechRate || 0.92);
  const [userRole, setUserRole] = useState(saved?.userRole || 'caregiver');

  const todayKey = new Date().toISOString().split('T')[0];

  const [elders, setElders] = useState(() => {
    const defaultContactIds = new Set(ELDER_PROFILE.emergencyContacts.map((c) => c.id));
    if (Array.isArray(saved?.elders) && saved.elders.length > 0) {
      return saved.elders.map((e, idx) => {
        const id = e.id || `elder-${idx + 1}`;
        const rawContacts = Array.isArray(e.emergencyContacts)
          ? e.emergencyContacts
          : id === ELDER_PROFILE.id
            ? ELDER_PROFILE.emergencyContacts
            : [];
        // 清理舊版建立其他個案時誤複製到預設長輩的 c1/c2/c3 聯絡人，確保每個個案家人獨立
        let cleanedContacts =
          id === ELDER_PROFILE.id
            ? rawContacts
            : rawContacts.filter((c) => !defaultContactIds.has(c.id));
        // 若為「林大恩」個案且尚未建立家屬，自動帶入專屬家屬聯絡人
        if (String(e.name || '').includes('林大恩') && cleanedContacts.length === 0) {
          cleanedContacts = LIN_DAEN_FAMILY_CONTACTS.map((c) => ({ ...c }));
        }
        return {
          ...e,
          id,
          emergencyContacts: cleanedContacts,
        };
      });
    }
    return [ELDER_PROFILE, SECOND_ELDER_PROFILE];
  });
  const [activeElderId, setActiveElderId] = useState(
    saved?.activeElderId || ELDER_PROFILE.id
  );
  const activeElder = elders.find((e) => e.id === activeElderId) || elders[0];

  // 每位個案完全獨立的照護資料表（以 elder.id 為鍵值）
  const [elderDataMap, setElderDataMap] = useState(() => {
    if (saved?.elderDataMap && typeof saved.elderDataMap === 'object') {
      return saved.elderDataMap;
    }
    // 相容舊版單一個案資料結構：僅遷移給第一位預設長輩，其餘個案各自獨立
    return {
      [ELDER_PROFILE.id]: {
        medications: saved?.medications || INITIAL_MEDICATIONS,
        vitals: saved?.vitals || INITIAL_VITALS,
        schedules: saved?.schedules || INITIAL_SCHEDULES,
        careLogs: saved?.careLogs || INITIAL_CARE_LOGS,
        memoryNotes: saved?.memoryNotes || INITIAL_MEMORY_NOTES,
        doctorQuestions: saved?.doctorQuestions || INITIAL_DOCTOR_QUESTIONS,
        refillInfo: saved?.refillInfo || {
          hospital: '台大醫院 老年醫學科',
          nextDate: defaultRefillDate(),
          remainingCount: 2,
        },
        waterDate: saved?.waterDate || todayKey,
        waterCups:
          saved?.waterDate === todayKey && typeof saved?.waterCups === 'number'
            ? saved.waterCups
            : 3,
        feelingDate: saved?.feelingDate || todayKey,
        todayFeeling: saved?.feelingDate === todayKey ? saved.todayFeeling : '',
        brainCorrectCount:
          typeof saved?.brainCorrectCount === 'number' ? saved.brainCorrectCount : 0,
      },
    };
  });

  const activeData =
    elderDataMap[activeElder.id] ||
    (activeElder.id === ELDER_PROFILE.id
      ? createDefaultElderData(todayKey)
      : createEmptyElderData(todayKey, activeElder.primaryHospital));

  const medications = activeData.medications || [];
  const medResetTime = activeData.medResetTime || '00:00';
  const vitals = activeData.vitals || [];
  const schedules = activeData.schedules || [];
  const careLogs = activeData.careLogs || [];
  const memoryNotes = activeData.memoryNotes || [];
  const doctorQuestions = activeData.doctorQuestions || [];
  const refillInfo = activeData.refillInfo || {
    hospital: activeElder.primaryHospital || '尚未設定主要就診醫院',
    nextDate: defaultRefillDate(),
    remainingCount: 3,
  };
  const waterCups =
    activeData.waterDate === todayKey && typeof activeData.waterCups === 'number'
      ? activeData.waterCups
      : 0;
  const todayFeeling =
    activeData.feelingDate === todayKey ? activeData.todayFeeling || '' : '';
  const brainCorrectCount =
    typeof activeData.brainCorrectCount === 'number' ? activeData.brainCorrectCount : 0;

  const updateActiveElderField = (field, updater, extraFields = {}) => {
    const targetId = activeElder.id;
    setElderDataMap((prev) => {
      const current =
        prev[targetId] ||
        (targetId === ELDER_PROFILE.id
          ? createDefaultElderData(todayKey)
          : createEmptyElderData(todayKey, activeElder.primaryHospital));
      const nextVal =
        typeof updater === 'function' ? updater(current[field]) : updater;
      return {
        ...prev,
        [targetId]: {
          ...current,
          [field]: nextVal,
          ...extraFields,
        },
      };
    });
  };

  const setMedications = (u) => updateActiveElderField('medications', u);
  const setVitals = (u) => updateActiveElderField('vitals', u);
  const setSchedules = (u) => updateActiveElderField('schedules', u);
  const setCareLogs = (u) => updateActiveElderField('careLogs', u);
  const setMemoryNotes = (u) => updateActiveElderField('memoryNotes', u);
  const setDoctorQuestions = (u) => updateActiveElderField('doctorQuestions', u);
  const setRefillInfo = (u) => updateActiveElderField('refillInfo', u);
  const setWaterCups = (u) =>
    updateActiveElderField('waterCups', u, { waterDate: todayKey });
  const setTodayFeeling = (u) =>
    updateActiveElderField('todayFeeling', u, { feelingDate: todayKey });
  const setBrainCorrectCount = (u) => updateActiveElderField('brainCorrectCount', u);

  const [showEmergency, setShowEmergency] = useState(false);
  const [elderModalMode, setElderModalMode] = useState(null); // null | 'add' | 'edit'
  const [elderCardOpen, setElderCardOpen] = useState(false);
  const [showVoiceAssistant, setShowVoiceAssistant] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [mascotPopup, setMascotPopup] = useState(null);
  const [fabHearts, setFabHearts] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const timer = setTimeout(() => setToastMsg(''), 3400);
    return () => clearTimeout(timer);
  }, [toastMsg]);

  // 每日規定時間自動重置用藥打卡（啟動時立即檢查，之後每 30 秒檢查一次是否跨過設定重置時間）
  useEffect(() => {
    const checkAndResetDailyMeds = () => {
      const now = new Date();
      setElderDataMap((prev) => {
        let changed = false;
        const nextMap = { ...prev };
        Object.keys(nextMap).forEach((elderId) => {
          const entry = nextMap[elderId];
          if (!entry) return;
          const resetTime = entry.medResetTime || '00:00';
          const currentCycleKey = getMedResetCycleKey(now, resetTime);
          if (entry.medCycleKey !== currentCycleKey) {
            changed = true;
            nextMap[elderId] = {
              ...entry,
              medResetTime: resetTime,
              medCycleKey: currentCycleKey,
              medications: (entry.medications || []).map((m) => ({
                ...m,
                takenToday: false,
                takenAt: null,
              })),
            };
          }
        });
        return changed ? nextMap : prev;
      });
    };

    checkAndResetDailyMeds();
    const timer = setInterval(checkAndResetDailyMeds, 30 * 1000);
    return () => clearInterval(timer);
  }, []);

  // 切換分頁或長輩／家屬模式時自動捲回頁面最頂端，避免停在下方
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [activeTab, userRole]);

  // 動態追蹤頂部導覽列高度，確保右側隨滑動選單永遠不被遮擋
  useEffect(() => {
    const headerEl = document.querySelector('.accessibility-bar');
    if (!headerEl) return;
    const syncHeight = () => {
      document.documentElement.style.setProperty('--header-height', `${headerEl.offsetHeight}px`);
    };
    syncHeight();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncHeight);
      ro.observe(headerEl);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', syncHeight);
    return () => window.removeEventListener('resize', syncHeight);
  }, []);

  // 套用全域無障礙字體大小、配色主題與色覺輔助模式
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove(
      'font-large',
      'font-xlarge',
      'font-xxlarge',
      'high-contrast',
      'theme-pink-blossom',
      'theme-mint-choco',
      'theme-warm-milk',
      'theme-ocean-calm',
      'theme-high-contrast',
      'cvd-rg',
      'cvd-by',
      'cvd-mono'
    );
    if (fontSize === 'large') root.classList.add('font-large');
    if (fontSize === 'xlarge') root.classList.add('font-xlarge');
    if (fontSize === 'xxlarge') root.classList.add('font-xxlarge');

    if (colorTheme && colorTheme !== 'pink-blossom') {
      root.classList.add(`theme-${colorTheme}`);
    }
    if (cvdMode && cvdMode !== 'none') {
      root.classList.add(`cvd-${cvdMode}`);
    }
  }, [fontSize, colorTheme, cvdMode]);

  // 自動儲存至 localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          fontSize,
          colorTheme,
          cvdMode,
          speechRate,
          userRole,
          elders,
          activeElderId,
          elderDataMap,
        })
      );
    } catch {
      // ignore quota errors
    }
  }, [
    fontSize,
    colorTheme,
    cvdMode,
    speechRate,
    userRole,
    elders,
    activeElderId,
    elderDataMap,
  ]);

  const handleSpeak = (text) => {
    const ok = speakText(text, {
      rate: speechRate,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: (err) => {
        setIsSpeaking(false);
        showToast(err);
      },
    });
    if (ok) {
      showToast('正在語音播報中...');
    }
  };

  const handleToggleSpeakSummary = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    const pendingMeds = medications.filter((m) => !m.takenToday);
    const latest = vitals[vitals.length - 1];
    const summary = `樂齡守護為您播報：${activeElder.nickname}今天還有 ${pendingMeds.length} 項藥物未服用。${
      latest ? `最近一次量測血壓為 ${latest.systolic} 除以 ${latest.diastolic}。` : ''
    }`;
    handleSpeak(summary);
  };

  const handleToggleMed = (medId) => {
    const targetMed = medications.find((m) => m.id === medId);
    if (!targetMed) return;
    const nextTaken = !targetMed.takenToday;
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const updatedMeds = medications.map((m) =>
      m.id === medId ? { ...m, takenToday: nextTaken, takenAt: nextTaken ? timeStr : null } : m
    );
    setMedications(updatedMeds);

    if (nextTaken) {
      const takenCountAfter = updatedMeds.filter((m) => m.takenToday).length;
      const totalCount = updatedMeds.length;
      const allTakenAfter = totalCount > 0 && takenCountAfter === totalCount;

      setCareLogs((prev) => [
        {
          id: `log-med-${Date.now()}`,
          author: `${activeElder.nickname}（服藥打卡自動上傳）`,
          createdAt: `今天 ${timeStr}`,
          mood: allTakenAfter ? '今日藥單全數完成' : '按時服藥',
          appetite: `${targetMed.slotLabel}（${targetMed.time}）`,
          sleep: `已完成 ${takenCountAfter}/${totalCount} 項`,
          note: `系統已自動同步服藥紀錄：於 ${timeStr} 打卡服用「${targetMed.name}」（${targetMed.dosage}）。${
            allTakenAfter
              ? '今日所有藥物已全數服用完畢！'
              : `今日尚餘 ${totalCount - takenCountAfter} 項待服用。`
          }`,
        },
        ...prev,
      ]);

      if (allTakenAfter) {
        triggerFabHearts();
        showToast('太棒了！今日所有藥物已服完，並自動同步至家人照護交接 ♥');
      } else {
        showToast(`已打卡服用：${targetMed.name}（已自動同步至照護交接）`);
      }
    } else {
      showToast(`已取消服藥標記：${targetMed.name}`);
    }
  };

  const handleAddMed = (med) => {
    setMedications((prev) => [
      ...prev,
      { ...med, id: `med-${Date.now()}`, takenToday: false, takenAt: null },
    ]);
    showToast(`已新增用藥提醒：${med.name}`);
  };

  const handleDeleteMed = (medId) => {
    setMedications((prev) => prev.filter((m) => m.id !== medId));
    showToast('已移除該項藥物提醒');
  };

  const handleResetTodayMeds = () => {
    setMedications((prev) => prev.map((m) => ({ ...m, takenToday: false, takenAt: null })));
    showToast('已重置今日所有服藥打卡狀態');
  };

  const handleUpdateMedResetTime = (nextTime) => {
    if (!nextTime) return;
    const nextCycleKey = getMedResetCycleKey(new Date(), nextTime);
    updateActiveElderField('medResetTime', nextTime, { medCycleKey: nextCycleKey });
    showToast(`已設定每日 ${nextTime} 自動重置服藥打卡`);
  };

  const handleAddVital = (record) => {
    const anomaly = detectVitalAnomaly(record, vitals, activeElder.nickname);
    const bpEval = evaluateBloodPressure(record.systolic, record.diastolic);
    const glucoseEval = evaluateGlucose(record.glucose, record.glucoseType);
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');

    setVitals((prev) => [...prev, record]);
    setCareLogs((prev) => [
      {
        id: `log-vital-${Date.now()}`,
        author: `${activeElder.nickname}（血壓量測自動上傳）`,
        createdAt: `今天 ${hh}:${min}`,
        mood: anomaly.hasAnomaly ? `需留意（${bpEval.label}）` : bpEval.label,
        appetite: `${record.glucoseType}血糖 ${record.glucose}（${glucoseEval.label}）`,
        sleep: `血壓 ${record.systolic}/${record.diastolic} mmHg`,
        note: `系統已自動同步健康量測：血壓 ${record.systolic}/${record.diastolic} mmHg（${bpEval.label}）、脈搏 ${record.pulse} 次/分、${record.glucoseType}血糖 ${record.glucose} mg/dL（${glucoseEval.label}）${
          record.weight ? `、體重 ${record.weight} kg` : ''
        }。${record.note ? `備註：${record.note}` : ''}`,
      },
      ...prev,
    ]);

    if (anomaly.hasAnomaly) {
      setMascotPopup({ ...anomaly, showHearts: false });
      showToast(`栗嘻嘻提醒：${anomaly.title}（已同步至照護交接）`);
      handleSpeak(`${anomaly.title}。${anomaly.message}`);
    } else {
      const praisePopup = {
        ...anomaly,
        showHearts: true,
        title: `太棒了！${activeElder.nickname} ♥`,
        message: `血壓 ${record.systolic}/${record.diastolic} 正常穩定！已同步給家人囉～`,
      };
      setMascotPopup(praisePopup);
      showToast('已儲存血壓紀錄並自動上傳至家人照護交接 ♥');
      handleSpeak(`好棒喔！已紀錄血壓 ${record.systolic} 除以 ${record.diastolic}，數值很正常，也自動同步給家人囉！`);
    }
  };

  const buildGreetingPopup = () => {
    const adherence = getMedAdherence(medications);
    const pendingCount = adherence.total - adherence.taken;
    const { greeting, careTip } = getTimeGreetingData();
    const medStatus =
      pendingCount > 0 ? `還有 ${pendingCount} 項藥未打卡` : '今日藥物已吃完！';

    return {
      hasAnomaly: false,
      showHearts: false,
      severity: 'normal',
      title: `${greeting}${activeElder.nickname}`,
      message: `${careTip}（${medStatus}）`,
      comparisons: [],
    };
  };

  const handleOpenManualMascotTip = () => {
    setMascotPopup({ ...buildGreetingPopup(), showHearts: true });
  };

  const handleFinishSplash = () => {
    setShowSplash(false);
    setMascotPopup(buildGreetingPopup());
  };

  const handleToggleSchedule = (schId) => {
    setSchedules((prev) =>
      prev.map((s) => (s.id === schId ? { ...s, completed: !s.completed } : s))
    );
  };

  const handleAddSchedule = (sch) => {
    setSchedules((prev) => [...prev, { ...sch, id: `sch-${Date.now()}`, completed: false }]);
    showToast(`已新增行程：${sch.title}`);
  };

  const handleAddLog = (log) => {
    setCareLogs((prev) => [{ ...log, id: `log-${Date.now()}` }, ...prev]);
    showToast('已發布新的照護交接紀錄');
  };

  const handleSendEmergencyLog = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    setCareLogs((prev) => [
      {
        id: `log-sos-${Date.now()}`,
        author: '系統 SOS 緊急警示',
        createdAt: `今天 ${hh}:${min}`,
        mood: '緊急求助',
        appetite: '待確認',
        sleep: '待確認',
        note: `長輩端觸發緊急 SOS 求助通知，系統已模擬發送警示與醫療識別卡給主要聯絡人（${activeElder.emergencyContacts[0]?.name || '家屬聯絡人'}）。`,
      },
      ...prev,
    ]);
  };

  const handleAddElder = (newElder) => {
    const enriched = {
      ...newElder,
      emergencyContacts: Array.isArray(newElder.emergencyContacts)
        ? newElder.emergencyContacts
        : [],
    };
    setElders((prev) => [...prev, enriched]);
    setElderDataMap((prev) => ({
      ...prev,
      [enriched.id]: createEmptyElderData(todayKey, enriched.primaryHospital),
    }));
    setActiveElderId(enriched.id);
    setMascotPopup(null);
    triggerFabHearts();
    showToast(`已建立獨立個案「${enriched.name}」，所有紀錄皆與其他個案分開 ♥`);
  };

  const handleUpdateElder = (updatedFields) => {
    setElders((prev) =>
      prev.map((e) => (e.id === updatedFields.id ? { ...e, ...updatedFields } : e))
    );
    if (updatedFields.primaryHospital) {
      setElderDataMap((prev) => {
        const entry = prev[updatedFields.id];
        if (!entry) return prev;
        return {
          ...prev,
          [updatedFields.id]: {
            ...entry,
            refillInfo: {
              ...(entry.refillInfo || { nextDate: defaultRefillDate(), remainingCount: 3 }),
              hospital: updatedFields.primaryHospital,
            },
          },
        };
      });
    }
    triggerFabHearts();
    showToast(`已更新個案「${updatedFields.name}」的檔案 ♥`);
  };

  const handleDeleteElder = (elderId) => {
    if (elders.length <= 1) return;
    const remaining = elders.filter((e) => e.id !== elderId);
    setElders(remaining);
    setElderDataMap((prev) => {
      const next = { ...prev };
      delete next[elderId];
      return next;
    });
    if (activeElderId === elderId && remaining[0]) {
      setActiveElderId(remaining[0].id);
    }
    setMascotPopup(null);
    showToast('已刪除該位個案檔案');
  };

  const handleSelectElder = (id) => {
    setActiveElderId(id);
    setMascotPopup(null);
    const found = elders.find((e) => e.id === id);
    if (found) {
      showToast(`已切換個案：${found.name}`);
    }
  };

  const handleAddFamilyContact = (contact) => {
    setElders((prev) =>
      prev.map((e) =>
        e.id === activeElder.id
          ? { ...e, emergencyContacts: [...e.emergencyContacts, contact] }
          : e
      )
    );
    triggerFabHearts();
    showToast(`已新增「${activeElder.nickname}」的家人聯絡人：${contact.name} ♥`);
  };

  const handleDeleteFamilyContact = (contactId) => {
    setElders((prev) =>
      prev.map((e) => {
        if (e.id !== activeElder.id) return e;
        return {
          ...e,
          emergencyContacts: e.emergencyContacts.filter((c) => c.id !== contactId),
        };
      })
    );
    showToast('已移除該位家人聯絡人');
  };

  const handleResetAllDemoData = () => {
    setElders([ELDER_PROFILE, SECOND_ELDER_PROFILE]);
    setActiveElderId(ELDER_PROFILE.id);
    setElderDataMap({
      [ELDER_PROFILE.id]: createDefaultElderData(todayKey),
      [SECOND_ELDER_PROFILE.id]: createEmptyElderData(todayKey, SECOND_ELDER_PROFILE.primaryHospital),
    });
    localStorage.removeItem(STORAGE_KEY);
    showToast('已還原為系統預設展示資料');
  };

  const handleSelectFeeling = (feeling) => {
    setTodayFeeling(feeling.label);
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setCareLogs((prev) => [
      {
        id: `log-feel-${Date.now()}`,
        author: `${activeElder.nickname}（體感點選）`,
        createdAt: `今天 ${timeStr}`,
        mood: feeling.label,
        appetite: '紀錄中',
        sleep: '紀錄中',
        note: `長輩透過首頁快速點選今日身體感受：「${feeling.label}」。`,
      },
      ...prev,
    ]);
    setMascotPopup({
      hasAnomaly: !feeling.isGood,
      showHearts: feeling.isGood,
      severity: feeling.isGood ? 'normal' : 'notice',
      title: feeling.isGood ? '好開心您今天很舒服 ♥' : `收到您感覺「${feeling.label}」`,
      message: feeling.isGood
        ? '太棒了！繼續保持好心情喔～'
        : '已同步記錄給家人知道，先多休息，不舒服請聯絡家人！',
      comparisons: [],
    });
  };

  const handleCompleteRefill = () => {
    const base = new Date(`${refillInfo.nextDate}T00:00:00`);
    base.setDate(base.getDate() + 28);
    setRefillInfo((prev) => ({
      ...prev,
      nextDate: base.toISOString().split('T')[0],
      remainingCount: prev.remainingCount > 1 ? prev.remainingCount - 1 : 3,
    }));
    triggerFabHearts();
    showToast('已記錄領藥！下次領藥日已自動順延 28 天 ♥');
  };

  const handleUploadMedPhoto = (medId, dataUrl) => {
    setMedications((prev) =>
      prev.map((m) => (m.id === medId ? { ...m, photoDataUrl: dataUrl } : m))
    );
    showToast('已儲存實體藥袋／藥丸照片！');
  };

  const handleTimerFinished = (label) => {
    setMascotPopup({
      hasAnomaly: false,
      showHearts: true,
      severity: 'normal',
      title: '計時時間到囉！⏰',
      message: `「${label}」倒數完成囉，記得接續下一個步驟！`,
      comparisons: [],
    });
    handleSpeak(`時間到囉！${label}已經完成囉！`);
  };

  const handleExportBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      elders,
      activeElderId,
      elderDataMap,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `silvercare_backup_${todayKey}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('已匯出系統完整備份檔 (.json)！');
  };

  const handleImportBackupJson = (data) => {
    if (Array.isArray(data.elders) && data.elders.length > 0) {
      setElders(data.elders);
      setActiveElderId(data.activeElderId || data.elders[0].id);
    }
    if (data.elderDataMap && typeof data.elderDataMap === 'object') {
      setElderDataMap(data.elderDataMap);
    } else {
      if (Array.isArray(data.medications)) setMedications(data.medications);
      if (Array.isArray(data.vitals)) setVitals(data.vitals);
      if (Array.isArray(data.schedules)) setSchedules(data.schedules);
      if (Array.isArray(data.careLogs)) setCareLogs(data.careLogs);
      if (Array.isArray(data.memoryNotes)) setMemoryNotes(data.memoryNotes);
      if (Array.isArray(data.doctorQuestions)) setDoctorQuestions(data.doctorQuestions);
      if (data.refillInfo) setRefillInfo(data.refillInfo);
    }
    triggerFabHearts();
    showToast('已成功匯入並還原所有照護資料！');
  };

  const triggerFabHearts = () => {
    setFabHearts(true);
  };

  useEffect(() => {
    if (!fabHearts) return;
    const t = setTimeout(() => setFabHearts(false), 1600);
    return () => clearTimeout(t);
  }, [fabHearts]);

  const handleCloseMascotPopup = () => {
    setMascotPopup(null);
    triggerFabHearts();
  };

  const handleChangeWater = (nextCups) => {
    const increased = nextCups > waterCups;
    setWaterCups(nextCups);
    if (increased) {
      triggerFabHearts();
      showToast(
        nextCups >= 8
          ? '太棒了！今日 8 杯溫開水達標 ♥'
          : `已喝水 ${nextCups} / 8 杯（${nextCups * 250} ml）♥`
      );
    }
  };

  const handleResetAccessibility = () => {
    setFontSize('normal');
    setColorTheme('pink-blossom');
    setCvdMode('none');
    setSpeechRate(0.92);
    showToast('已恢復「櫻花粉」預設視覺設定');
  };

  const handleChangeUserRole = (nextRole) => {
    setUserRole(nextRole);
    setActiveTab('dashboard');
    showToast(
      nextRole === 'senior'
        ? '已切換為「長輩大字簡易模式」'
        : '已切換為「家屬遠距照護看板」'
    );
  };

  const visibleNavItems =
    userRole === 'senior' ? NAV_ITEMS.filter((item) => item.seniorVisible) : NAV_ITEMS;

  return (
    <div className="app-shell">
      <AccessibilityBar
        elderResidence={activeElder.residence}
        fontSize={fontSize}
        setFontSize={setFontSize}
        colorTheme={colorTheme}
        setColorTheme={setColorTheme}
        cvdMode={cvdMode}
        setCvdMode={setCvdMode}
        speechRate={speechRate}
        setSpeechRate={setSpeechRate}
        userRole={userRole}
        setUserRole={handleChangeUserRole}
        isSpeaking={isSpeaking}
        onToggleSpeakSummary={handleToggleSpeakSummary}
        onOpenVoiceAssistant={() => setShowVoiceAssistant(true)}
        onOpenEmergency={() => setShowEmergency(true)}
        onResetAccessibility={handleResetAccessibility}
      />

      <div className="workspace-body">
        {/* 桌機版側邊導覽列 */}
        <aside className="sidebar-nav" aria-label="主功能選單">
          <div className="elder-badge-card" style={{ padding: elderCardOpen ? undefined : '0.75rem 0.9rem' }}>
            <button
              type="button"
              onClick={() => setElderCardOpen((prev) => !prev)}
              aria-expanded={elderCardOpen}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.45rem',
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                color: 'var(--brand-primary)',
                fontWeight: 800,
                fontSize: '0.96rem',
                textAlign: 'left',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', minWidth: 0 }}>
                <ShieldCheck size={20} style={{ flexShrink: 0 }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {elderCardOpen ? '個案檔案' : `個案：${activeElder.name}`}
                </span>
              </span>
              {elderCardOpen ? (
                <ChevronUp size={18} style={{ flexShrink: 0 }} />
              ) : (
                <ChevronDown size={18} style={{ flexShrink: 0 }} />
              )}
            </button>

            {elderCardOpen && (
              <div style={{ marginTop: '0.7rem', paddingTop: '0.65rem', borderTop: '1px solid var(--border-color)' }}>
                {elders.length > 1 && (
                  <div style={{ marginBottom: '0.55rem' }}>
                    <select
                      aria-label="切換個案"
                      className="select"
                      style={{ minHeight: '34px', padding: '0.2rem 0.5rem', fontSize: '0.84rem', fontWeight: 700 }}
                      value={activeElder.id}
                      onChange={(e) => handleSelectElder(e.target.value)}
                    >
                      {elders.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}（{item.age} 歲）
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div style={{ fontSize: '1.08rem', fontWeight: 800 }}>
                  {activeElder.name}（{activeElder.age} 歲）
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  {activeElder.residence} ・ 血型 {activeElder.bloodType}
                </div>
                <div className="tag-list" style={{ marginTop: '0.55rem' }}>
                  {activeElder.chronicConditions.slice(0, 2).map((c) => (
                    <span key={c} className="tag">
                      {c.split('（')[0]}
                    </span>
                  ))}
                </div>

                {userRole === 'caregiver' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.7rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ flex: 1, minHeight: '34px', padding: '0.2rem 0.5rem', fontSize: '0.8rem', gap: '0.25rem' }}
                      onClick={() => setElderModalMode('edit')}
                      aria-label="編輯目前個案"
                    >
                      <Pencil size={14} />
                      編輯
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ flex: 1, minHeight: '34px', padding: '0.2rem 0.5rem', fontSize: '0.8rem', gap: '0.25rem' }}
                      onClick={() => setElderModalMode('add')}
                      aria-label="新增個案"
                    >
                      <Plus size={15} />
                      新增
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <nav className="nav-card">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                  style={userRole === 'senior' ? { minHeight: '56px', fontSize: '1.08rem' } : undefined}
                  onClick={() => setActiveTab(item.id)}
                >
                  <Icon size={userRole === 'senior' ? 24 : 20} />
                  {userRole === 'senior' ? item.seniorLabel || item.label : item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* 主內容區 */}
        <main className="main-content">
          {activeTab === 'dashboard' && (
            <DashboardView
              key={activeElder.id}
              elder={activeElder}
              elders={elders}
              activeElderId={activeElder.id}
              onSelectElder={handleSelectElder}
              onOpenAddElder={() => setElderModalMode('add')}
              onOpenEditElder={() => setElderModalMode('edit')}
              onAddFamilyContact={handleAddFamilyContact}
              onDeleteFamilyContact={handleDeleteFamilyContact}
              userRole={userRole}
              medications={medications}
              vitals={vitals}
              schedules={schedules}
              careLogs={careLogs}
              waterCups={waterCups}
              brainCorrectCount={brainCorrectCount}
              todayFeeling={todayFeeling}
              onSelectFeeling={handleSelectFeeling}
              onChangeWater={handleChangeWater}
              onToggleMed={handleToggleMed}
              onNavigate={setActiveTab}
              onSpeakText={handleSpeak}
            />
          )}

          {activeTab === 'meds' && (
            <MedicationView
              key={activeElder.id}
              elder={activeElder}
              medications={medications}
              medResetTime={medResetTime}
              onUpdateMedResetTime={handleUpdateMedResetTime}
              refillInfo={refillInfo}
              onCompleteRefill={handleCompleteRefill}
              onUpdateRefillDate={(nextDate) => setRefillInfo((prev) => ({ ...prev, nextDate }))}
              onUploadMedPhoto={handleUploadMedPhoto}
              onToggleMed={handleToggleMed}
              onAddMed={handleAddMed}
              onDeleteMed={handleDeleteMed}
              onResetTodayMeds={handleResetTodayMeds}
              onSpeakText={handleSpeak}
              onNotify={showToast}
              onMascotWarn={(warn) =>
                setMascotPopup({
                  hasAnomaly: true,
                  showHearts: false,
                  severity: warn.severity,
                  title: warn.title,
                  message: warn.message,
                  comparisons: [],
                })
              }
            />
          )}

          {activeTab === 'vitals' && (
            <VitalsView
              key={activeElder.id}
              elder={activeElder}
              vitals={vitals}
              doctorQuestions={doctorQuestions}
              onAddDoctorQuestion={(text) =>
                setDoctorQuestions((prev) => [{ id: `dq-${Date.now()}`, text, asked: false }, ...prev])
              }
              onToggleDoctorQuestion={(id) =>
                setDoctorQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, asked: !q.asked } : q)))
              }
              onDeleteDoctorQuestion={(id) =>
                setDoctorQuestions((prev) => prev.filter((q) => q.id !== id))
              }
              onAddVital={handleAddVital}
              onSpeakText={handleSpeak}
              onNotify={showToast}
            />
          )}

          {activeTab === 'wellness' && (
            <WellnessView
              key={activeElder.id}
              onSpeakText={handleSpeak}
            />
          )}

          {activeTab === 'tools' && (
            <SeniorToolsView
              key={activeElder.id}
              memoryNotes={memoryNotes}
              onAddMemoryNote={(note) =>
                setMemoryNotes((prev) => [{ ...note, id: `m-${Date.now()}` }, ...prev])
              }
              onDeleteMemoryNote={(id) =>
                setMemoryNotes((prev) => prev.filter((m) => m.id !== id))
              }
              onTimerFinished={handleTimerFinished}
              onSpeakText={handleSpeak}
            />
          )}

          {activeTab === 'logs' && (
            <CareLogView
              key={activeElder.id}
              elder={activeElder}
              medications={medications}
              vitals={vitals}
              schedules={schedules}
              careLogs={careLogs}
              onAddLog={handleAddLog}
              onExportBackupJson={handleExportBackupJson}
              onImportBackupJson={handleImportBackupJson}
              onResetAllDemoData={handleResetAllDemoData}
              onReplaySplash={() => setShowSplash(true)}
              onNotify={showToast}
            />
          )}

          {/* 頁面底部返回最上層快捷鍵 */}
          <div className="no-print" style={{ display: 'flex', justifyContent: 'center', paddingTop: '0.4rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="返回頁面最上層"
            >
              <ArrowUp size={18} />
              返回最上層
            </button>
          </div>

          {/* 系統規格、無障礙標準與醫療免責聲明頁尾 */}
          <footer className="app-footer no-print" role="contentinfo">
            <div style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>
              樂齡守護 SilverCare Hub｜銀髮智慧健康照護平台（RWD 響應式網頁應用）
            </div>
            <div>
              無障礙設計依據：WCAG 2.1 AA/AAA 視覺對比、4 色主題＋高對比＋3 種色覺輔助、13–20px 四段字級、Web Speech API 雙向語音輔助。
            </div>
            <div>
              隱私與醫療聲明：照護資料採 Local-First 本地瀏覽器儲存保護個人隱私；本系統之血壓／血糖狀態判讀與藥物衝突提示僅供居家照護輔助，臨床診斷與用藥調整請遵從專科醫師指示。
            </div>
          </footer>
        </main>
      </div>

      {/* 手機／平板底部響應式導覽列 */}
      <nav className="mobile-bottom-nav" aria-label="行動版底部導覽">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-btn ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              <Icon size={20} />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      <BackToTopButton />

      <MascotCompanion
        popup={mascotPopup}
        fabHearts={fabHearts}
        onOpenManualTip={handleOpenManualMascotTip}
        onClosePopup={handleCloseMascotPopup}
        onSpeak={handleSpeak}
        onOpenEmergency={() => {
          setMascotPopup(null);
          setShowEmergency(true);
        }}
      />

      {showSplash && (
        <SplashScreen
          elderNickname={activeElder.nickname}
          onFinish={handleFinishSplash}
        />
      )}

      {elderModalMode && (
        <AddElderModal
          mode={elderModalMode}
          initialElder={elderModalMode === 'edit' ? activeElder : null}
          canDelete={elders.length > 1}
          onClose={() => setElderModalMode(null)}
          onAddElder={handleAddElder}
          onUpdateElder={handleUpdateElder}
          onDeleteElder={handleDeleteElder}
        />
      )}

      {showVoiceAssistant && (
        <VoiceAssistantModal
          stateBundle={{
            elder: activeElder,
            memoryNotes,
            medications,
            schedules,
          }}
          onSpeakText={handleSpeak}
          onClose={() => setShowVoiceAssistant(false)}
          onSelectResult={(item) => {
            setShowVoiceAssistant(false);
            if (item.action?.type === 'navigate' && item.action.tab) {
              setActiveTab(item.action.tab);
            } else if (item.action?.type === 'sos') {
              setShowEmergency(true);
            }
            if (item.speakOnSelect) {
              handleSpeak(item.speakOnSelect);
            }
            triggerFabHearts();
            showToast(`已開啟：${item.title}`);
          }}
        />
      )}

      {showEmergency && (
        <EmergencyModal
          elder={activeElder}
          onClose={() => setShowEmergency(false)}
          onSendEmergencyLog={handleSendEmergencyLog}
          onAddFamilyContact={handleAddFamilyContact}
          onDeleteFamilyContact={handleDeleteFamilyContact}
        />
      )}

      {toastMsg && (
        <div className="toast" role="status" aria-live="polite">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
