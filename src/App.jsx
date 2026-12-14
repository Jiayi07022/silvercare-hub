import React, { useEffect, useState } from 'react';
import {
  ArrowUp,
  Brain,
  Calculator,
  ClipboardList,
  HeartPulse,
  Home,
  Pill,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import {
  ELDER_PROFILE,
  INITIAL_CARE_LOGS,
  INITIAL_MEDICATIONS,
  INITIAL_SCHEDULES,
  INITIAL_VITALS,
} from './data/initialData';
import AccessibilityBar from './components/AccessibilityBar';
import DashboardView from './components/DashboardView';
import MedicationView from './components/MedicationView';
import VitalsView from './components/VitalsView';
import LongTermCareView, { FALL_SAFETY_ITEMS } from './components/LongTermCareView';
import WellnessView from './components/WellnessView';
import SeniorToolsView from './components/SeniorToolsView';
import CareLogView from './components/CareLogView';
import EmergencyModal from './components/EmergencyModal';
import VoiceAssistantModal from './components/VoiceAssistantModal';
import SplashScreen from './components/SplashScreen';
import MascotCompanion from './components/MascotCompanion';
import BackToTopButton from './components/BackToTopButton';
import { detectVitalAnomaly, getMedAdherence } from './utils/healthHelpers';
import { speakText, stopSpeaking } from './utils/speech';

const STORAGE_KEY = 'silvercare_hub_state_v2';

const NAV_ITEMS = [
  { id: 'dashboard', label: '今日守護', shortLabel: '首頁', icon: Home },
  { id: 'meds', label: '用藥打卡', shortLabel: '用藥', icon: Pill },
  { id: 'vitals', label: '健康趨勢', shortLabel: '量測', icon: HeartPulse },
  { id: 'wellness', label: '飲食與動腦', shortLabel: '動腦', icon: Brain },
  { id: 'ltc', label: '長照與防跌', shortLabel: '長照', icon: Calculator },
  { id: 'tools', label: '日常小工具', shortLabel: '工具', icon: Wrench },
  { id: 'logs', label: '照護交接', shortLabel: '日誌', icon: ClipboardList },
];

function defaultRefillDate() {
  const d = new Date();
  d.setDate(d.getDate() + 4);
  return d.toISOString().split('T')[0];
}

const INITIAL_FALL_CHECKS = { f1: true, f2: true, f3: true, f4: true, f5: true, f6: true, f7: false, f8: false };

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

export default function App() {
  const saved = loadSavedState();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [fontSize, setFontSize] = useState(saved?.fontSize || 'normal');
  const [colorTheme, setColorTheme] = useState(saved?.colorTheme || 'pink-blossom');
  const [cvdMode, setCvdMode] = useState(saved?.cvdMode || 'none');
  const [speechRate, setSpeechRate] = useState(saved?.speechRate || 0.92);
  const [userRole, setUserRole] = useState(saved?.userRole || 'caregiver');

  const todayKey = new Date().toISOString().split('T')[0];
  const [waterCups, setWaterCups] = useState(
    saved?.waterDate === todayKey && typeof saved?.waterCups === 'number' ? saved.waterCups : 3
  );

  const [medications, setMedications] = useState(saved?.medications || INITIAL_MEDICATIONS);
  const [vitals, setVitals] = useState(saved?.vitals || INITIAL_VITALS);
  const [schedules, setSchedules] = useState(saved?.schedules || INITIAL_SCHEDULES);
  const [careLogs, setCareLogs] = useState(saved?.careLogs || INITIAL_CARE_LOGS);
  const [fallChecks, setFallChecks] = useState(saved?.fallChecks || INITIAL_FALL_CHECKS);
  const [memoryNotes, setMemoryNotes] = useState(saved?.memoryNotes || INITIAL_MEMORY_NOTES);
  const [doctorQuestions, setDoctorQuestions] = useState(saved?.doctorQuestions || INITIAL_DOCTOR_QUESTIONS);
  const [refillInfo, setRefillInfo] = useState(
    saved?.refillInfo || {
      hospital: '台大醫院 老年醫學科',
      nextDate: defaultRefillDate(),
      remainingCount: 2,
    }
  );
  const [todayFeeling, setTodayFeeling] = useState(
    saved?.feelingDate === todayKey ? saved.todayFeeling : ''
  );
  const [brainCorrectCount, setBrainCorrectCount] = useState(
    typeof saved?.brainCorrectCount === 'number' ? saved.brainCorrectCount : 0
  );

  const [showEmergency, setShowEmergency] = useState(false);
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
          waterDate: todayKey,
          waterCups,
          feelingDate: todayKey,
          todayFeeling,
          brainCorrectCount,
          userRole,
          medications,
          vitals,
          schedules,
          careLogs,
          fallChecks,
          memoryNotes,
          doctorQuestions,
          refillInfo,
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
    todayKey,
    waterCups,
    todayFeeling,
    brainCorrectCount,
    userRole,
    medications,
    vitals,
    schedules,
    careLogs,
    fallChecks,
    memoryNotes,
    doctorQuestions,
    refillInfo,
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
    const summary = `樂齡守護為您播報：${ELDER_PROFILE.nickname}今天還有 ${pendingMeds.length} 項藥物未服用。${
      latest ? `最近一次量測血壓為 ${latest.systolic} 除以 ${latest.diastolic}。` : ''
    }`;
    handleSpeak(summary);
  };

  const handleToggleMed = (medId) => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setMedications((prev) =>
      prev.map((m) => {
        if (m.id !== medId) return m;
        const nextTaken = !m.takenToday;
        showToast(nextTaken ? `已打卡服用：${m.name}` : `已取消服藥標記：${m.name}`);
        return { ...m, takenToday: nextTaken, takenAt: nextTaken ? timeStr : null };
      })
    );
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

  const handleAddVital = (record) => {
    const anomaly = detectVitalAnomaly(record, vitals, ELDER_PROFILE.nickname);
    setVitals((prev) => [...prev, record]);
    if (anomaly.hasAnomaly) {
      setMascotPopup({ ...anomaly, showHearts: false });
      showToast('栗嘻嘻提醒：這次數值與平常不太一樣！');
      handleSpeak(`${anomaly.title}。${anomaly.message}`);
    } else {
      const praisePopup = {
        ...anomaly,
        showHearts: true,
        title: `太棒了！${ELDER_PROFILE.nickname} ♥`,
        message: `血壓 ${record.systolic}/${record.diastolic} 很穩定！栗嘻嘻給您小愛心～`,
      };
      setMascotPopup(praisePopup);
      showToast('已儲存健康紀錄！栗嘻嘻給您大讚美 ♥');
      handleSpeak(`好棒喔！已紀錄血壓 ${record.systolic} 除以 ${record.diastolic}，數值很穩定喔！`);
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
      title: `${greeting}${ELDER_PROFILE.nickname}`,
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
        note: `長輩端觸發緊急 SOS 求助通知，系統已模擬發送警示與醫療識別卡給主要聯絡人（${ELDER_PROFILE.emergencyContacts[0].name}）。`,
      },
      ...prev,
    ]);
  };

  const handleResetAllDemoData = () => {
    setMedications(INITIAL_MEDICATIONS);
    setVitals(INITIAL_VITALS);
    setSchedules(INITIAL_SCHEDULES);
    setCareLogs(INITIAL_CARE_LOGS);
    setFallChecks(INITIAL_FALL_CHECKS);
    setMemoryNotes(INITIAL_MEMORY_NOTES);
    setDoctorQuestions(INITIAL_DOCTOR_QUESTIONS);
    setTodayFeeling('');
    localStorage.removeItem(STORAGE_KEY);
    showToast('已還原為系統預設展示資料');
  };

  const fallCheckedCount = FALL_SAFETY_ITEMS.filter((item) => fallChecks[item.id]).length;
  const fallSafetyScore = Math.round((fallCheckedCount / FALL_SAFETY_ITEMS.length) * 100);

  const handleToggleFallCheck = (id) => {
    setFallChecks((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      const count = FALL_SAFETY_ITEMS.filter((item) => next[item.id]).length;
      if (count === FALL_SAFETY_ITEMS.length && !prev[id]) {
        setMascotPopup({
          hasAnomaly: false,
          showHearts: true,
          severity: 'normal',
          title: '居家防跌 100 分！♥',
          message: '家裡環境檢查全部達標，住起來超安心！',
          comparisons: [],
        });
      }
      return next;
    });
  };

  const handleSelectFeeling = (feeling) => {
    setTodayFeeling(feeling.label);
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setCareLogs((prev) => [
      {
        id: `log-feel-${Date.now()}`,
        author: `${ELDER_PROFILE.nickname}（體感點選）`,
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
      medications,
      vitals,
      schedules,
      careLogs,
      fallChecks,
      memoryNotes,
      doctorQuestions,
      refillInfo,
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
    if (Array.isArray(data.medications)) setMedications(data.medications);
    if (Array.isArray(data.vitals)) setVitals(data.vitals);
    if (Array.isArray(data.schedules)) setSchedules(data.schedules);
    if (Array.isArray(data.careLogs)) setCareLogs(data.careLogs);
    if (data.fallChecks) setFallChecks(data.fallChecks);
    if (Array.isArray(data.memoryNotes)) setMemoryNotes(data.memoryNotes);
    if (Array.isArray(data.doctorQuestions)) setDoctorQuestions(data.doctorQuestions);
    if (data.refillInfo) setRefillInfo(data.refillInfo);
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

  return (
    <div className="app-shell">
      <AccessibilityBar
        fontSize={fontSize}
        setFontSize={setFontSize}
        colorTheme={colorTheme}
        setColorTheme={setColorTheme}
        cvdMode={cvdMode}
        setCvdMode={setCvdMode}
        speechRate={speechRate}
        setSpeechRate={setSpeechRate}
        userRole={userRole}
        setUserRole={setUserRole}
        isSpeaking={isSpeaking}
        onToggleSpeakSummary={handleToggleSpeakSummary}
        onOpenVoiceAssistant={() => setShowVoiceAssistant(true)}
        onOpenEmergency={() => setShowEmergency(true)}
        onResetAccessibility={handleResetAccessibility}
      />

      <div className="workspace-body">
        {/* 桌機版側邊導覽列 */}
        <aside className="sidebar-nav" aria-label="主功能選單">
          <div className="elder-badge-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800, color: 'var(--brand-primary)' }}>
              <ShieldCheck size={20} />
              守護對象檔案
            </div>
            <div style={{ marginTop: '0.45rem', fontSize: '1.1rem', fontWeight: 800 }}>
              {ELDER_PROFILE.name}（{ELDER_PROFILE.age} 歲）
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              {ELDER_PROFILE.residence} ・ 血型 {ELDER_PROFILE.bloodType}
            </div>
            <div className="tag-list" style={{ marginTop: '0.6rem' }}>
              {ELDER_PROFILE.chronicConditions.slice(0, 2).map((c) => (
                <span key={c} className="tag">
                  {c.split('（')[0]}
                </span>
              ))}
            </div>
          </div>

          <nav className="nav-card">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(item.id)}
                >
                  <Icon size={20} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* 主內容區 */}
        <main className="main-content">
          {activeTab === 'dashboard' && (
            <DashboardView
              elder={ELDER_PROFILE}
              userRole={userRole}
              medications={medications}
              vitals={vitals}
              schedules={schedules}
              careLogs={careLogs}
              waterCups={waterCups}
              fallSafetyScore={fallSafetyScore}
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
              elder={ELDER_PROFILE}
              medications={medications}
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
              elder={ELDER_PROFILE}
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
              elder={ELDER_PROFILE}
              brainCorrectCount={brainCorrectCount}
              onBrainQuizCorrect={() => {
                setBrainCorrectCount((c) => c + 1);
                triggerFabHearts();
              }}
              onSpeakText={handleSpeak}
            />
          )}

          {activeTab === 'ltc' && (
            <LongTermCareView
              fallChecks={fallChecks}
              onToggleFallCheck={handleToggleFallCheck}
              onSpeakText={handleSpeak}
            />
          )}

          {activeTab === 'tools' && (
            <SeniorToolsView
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
              elder={ELDER_PROFILE}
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
        </main>
      </div>

      {/* 手機／平板底部響應式導覽列 */}
      <nav className="mobile-bottom-nav" aria-label="行動版底部導覽">
        {NAV_ITEMS.map((item) => {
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
          elderNickname={ELDER_PROFILE.nickname}
          onFinish={handleFinishSplash}
        />
      )}

      {showVoiceAssistant && (
        <VoiceAssistantModal
          stateBundle={{
            elder: ELDER_PROFILE,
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
          elder={ELDER_PROFILE}
          onClose={() => setShowEmergency(false)}
          onSendEmergencyLog={handleSendEmergencyLog}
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
