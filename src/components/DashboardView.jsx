import React, { useState } from 'react';
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Droplets,
  HeartPulse,
  MapPin,
  Pencil,
  Phone,
  Pill,
  ShieldPlus,
  Sparkles,
  Trash2,
  UserPlus,
  UserRound,
  Users,
  Volume2,
} from 'lucide-react';
import { evaluateBloodPressure, evaluateGlucose, getMedAdherence } from '../utils/healthHelpers';
import VitalsChart from './VitalsChart';
import PillGraphic from './PillGraphic';
import AddFamilyForm from './AddFamilyForm';

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 11) return '早安';
  if (hour < 14) return '午安';
  if (hour < 18) return '下午好';
  return '晚安';
}

export default function DashboardView({
  elder,
  elders = [],
  elderDataMap = {},
  activeElderId,
  onSelectElder,
  onOpenAddElder,
  onOpenEditElder,
  onAddFamilyContact,
  onDeleteFamilyContact,
  userRole,
  medications,
  vitals,
  schedules,
  careLogs,
  waterCups,
  brainCorrectCount = 0,
  todayFeeling,
  onSelectFeeling,
  onChangeWater,
  onToggleMed,
  onNavigate,
  onSpeakText,
}) {
  const [showAddFamily, setShowAddFamily] = useState(false);
  const [dashboardScope, setDashboardScope] = useState('personal'); // 'personal' | 'overview'
  const adherence = getMedAdherence(medications);
  const latestVital = vitals[vitals.length - 1];
  const bpEval = latestVital ? evaluateBloodPressure(latestVital.systolic, latestVital.diastolic) : null;
  const glucoseEval = latestVital ? evaluateGlucose(latestVital.glucose, latestVital.glucoseType) : null;
  const nextMed = medications.find((m) => !m.takenToday);
  const upcomingSchedules = schedules.filter((s) => !s.completed).slice(0, 3);
  const nextClinic = schedules.find((s) => !s.completed && s.category === '醫療回診');
  const greeting = getTimeGreeting();

  const FEELING_OPTIONS = [
    { id: 'great', icon: '😊', label: '今天很舒服', isGood: true },
    { id: 'dizzy', icon: '😵‍💫', label: '微頭暈', isGood: false },
    { id: 'knee', icon: '🦵', label: '膝蓋痠', isGood: false },
    { id: 'sleep', icon: '😴', label: '睡不好', isGood: false },
    { id: 'stomach', icon: '🤢', label: '胃脹氣', isGood: false },
    { id: 'tired', icon: '🥱', label: '略疲倦', isGood: false },
  ];

  const achievements = [
    { id: 'a-med', icon: '💊', title: '按時服藥達人', unlocked: adherence.percent >= 100, hint: `${adherence.taken}/${adherence.total} 項` },
    { id: 'a-water', icon: '💧', title: '喝水達標王', unlocked: waterCups >= 8, hint: `${waterCups}/8 杯` },
    { id: 'a-brain', icon: '🧠', title: '天天動腦達人', unlocked: brainCorrectCount >= 3, hint: `已答對 ${brainCorrectCount} 題` },
    { id: 'a-bp', icon: '❤️', title: '穩定血壓守護', unlocked: bpEval?.level === 'good', hint: bpEval?.label || '待量測' },
  ];

  const renderFeelingAndBadges = () => (
    <div className="grid-2">
      {/* 身體不適快速點選（免打字） */}
      <section className="card">
        <div className="card-header" style={{ marginBottom: '0.7rem' }}>
          <h2 className="card-title">今日身體感受點選（免打字）</h2>
          {todayFeeling && <span className="tag">目前：{todayFeeling}</span>}
        </div>
        <div className="feeling-grid">
          {FEELING_OPTIONS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`btn ${todayFeeling === f.label ? 'btn-primary' : 'btn-secondary'}`}
              style={{ minHeight: '48px', fontSize: '0.92rem' }}
              onClick={() => onSelectFeeling && onSelectFeeling(f)}
            >
              <span aria-hidden="true">{f.icon}</span>
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {/* 健康習慣成就徽章 */}
      <section className="card">
        <div className="card-header" style={{ marginBottom: '0.7rem' }}>
          <h2 className="card-title">健康習慣成就徽章</h2>
          <span className="tag">
            已達成 {achievements.filter((a) => a.unlocked).length} / {achievements.length}
          </span>
        </div>
        <div className="badge-grid">
          {achievements.map((b) => (
            <div key={b.id} className={`achieve-badge ${b.unlocked ? 'unlocked' : ''}`}>
              <div style={{ fontSize: '1.4rem', lineHeight: 1 }} aria-hidden="true">{b.icon}</div>
              <div style={{ fontWeight: 800, fontSize: '0.86rem' }}>{b.title}</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                {b.unlocked ? '✓ 已獲得' : b.hint}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );

  const renderWaterCard = () => (
    <section className="card" style={{ borderColor: 'var(--brand-primary)' }}>
      <div className="card-header" style={{ marginBottom: '0.75rem' }}>
        <h2 className="card-title">
          <Droplets size={22} color="var(--brand-primary)" />
          今日喝水打卡（{waterCups} / 8 杯・{waterCups * 250} ml）
        </h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ minHeight: '40px', padding: '0.35rem 0.75rem' }}
            disabled={waterCups <= 0}
            onClick={() => onChangeWater(Math.max(0, waterCups - 1))}
          >
            -1 杯
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ minHeight: '40px', padding: '0.35rem 0.95rem' }}
            onClick={() => onChangeWater(Math.min(8, waterCups + 1))}
          >
            +1 喝一杯溫開水
          </button>
        </div>
      </div>
      <div className="water-cup-grid" role="group" aria-label="今日喝水 8 杯紀錄">
        {Array.from({ length: 8 }).map((_, idx) => {
          const filled = idx < waterCups;
          return (
            <button
              key={idx}
              type="button"
              className={`water-cup-btn ${filled ? 'filled' : ''}`}
              onClick={() => onChangeWater(idx + 1 === waterCups ? idx : idx + 1)}
              aria-pressed={filled}
              aria-label={`第 ${idx + 1} 杯水${filled ? '（已喝）' : '（未喝）'}`}
            >
              💧 {idx + 1}
            </button>
          );
        })}
      </div>
    </section>
  );

  const speakDailyBrief = () => {
    const medMsg = nextMed
      ? `下一包要吃的藥是${nextMed.slotLabel}的${nextMed.name}，建議時間${nextMed.time}。`
      : '今天的藥物已經全部吃完了，非常棒！';
    const vitalMsg = latestVital
      ? `最新量測血壓是${latestVital.systolic}除以${latestVital.diastolic}，狀態為${bpEval.label}。`
      : '今天還沒量血壓喔。';
    const schMsg = upcomingSchedules[0]
      ? `接下來行程是${upcomingSchedules[0].time}的${upcomingSchedules[0].title}。`
      : '今天沒有待辦行程。';
    onSpeakText(`${elder.nickname}${greeting}！${medMsg}${vitalMsg}${schMsg}`);
  };

  if (userRole === 'senior') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* 長輩模式：溫暖簡潔問候與大按鈕語音播報 */}
        <section className="senior-hero">
          <div>
            <div style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--brand-primary)' }}>
              {new Date().toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
            </div>
            <h1 style={{ margin: '0.25rem 0', fontSize: '1.75rem', fontWeight: 800 }}>
              {elder.nickname}，{greeting}！
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '1.02rem' }}>
              今天已經吃藥 <strong>{adherence.taken}</strong> 次，還有 <strong>{adherence.total - adherence.taken}</strong> 次提醒。
            </p>
          </div>
          <button type="button" className="btn btn-primary" style={{ minHeight: '56px', padding: '0.85rem 1.35rem', fontSize: '1.05rem' }} onClick={speakDailyBrief}>
            <Volume2 size={22} />
            唸給我聽今日提醒
          </button>
        </section>

        {/* 下一顆待服藥直接打卡卡片 */}
        <section className="card" style={{ borderWidth: '2px', borderColor: nextMed ? 'var(--brand-secondary)' : 'var(--status-good)' }}>
          <div className="card-header">
            <h2 className="card-title">
              <Pill size={24} color="var(--brand-secondary)" />
              {nextMed ? `下一餐用藥提醒（${nextMed.slotLabel} ${nextMed.time}）` : '今日用藥已全數完成！'}
            </h2>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate('meds')}>
              看全部藥物
            </button>
          </div>
          {nextMed ? (
            <div className="med-item" style={{ background: 'var(--bg-warm-soft)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <PillGraphic name={nextMed.name} appearance={nextMed.pillAppearance} size={58} />
                <div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{nextMed.name}（{nextMed.dosage}）</div>
                  <div style={{ color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                    用途：{nextMed.purpose} ・ {nextMed.note}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ minHeight: '54px', padding: '0.8rem 1.5rem', fontSize: '1.05rem' }}
                onClick={() => onToggleMed(nextMed.id)}
              >
                <CheckCircle2 size={22} />
                我已經吃藥了
              </button>
            </div>
          ) : (
            <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--status-good)' }}>
              ✅ 太棒了！今天的 {adherence.total} 項用藥都已經按時服用完畢。
            </div>
          )}
        </section>

        {/* 長輩大按鈕功能捷徑 */}
        <section className="senior-action-grid" aria-label="快速功能選單">
          <button type="button" className="senior-big-btn" onClick={() => onNavigate('vitals')}>
            <div className="brand-mark" style={{ width: '56px', height: '56px', background: 'var(--brand-primary)' }}>
              <HeartPulse size={30} />
            </div>
            <div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>紀錄血壓與血糖</div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                最近一次：{latestVital ? `${latestVital.systolic}/${latestVital.diastolic}` : '尚無紀錄'}
              </div>
            </div>
          </button>

          <button type="button" className="senior-big-btn" onClick={() => onNavigate('meds')}>
            <div className="brand-mark" style={{ width: '56px', height: '56px', background: 'var(--brand-secondary)' }}>
              <Pill size={30} />
            </div>
            <div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>我的吃藥清單</div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                完成進度 {adherence.taken} / {adherence.total}
              </div>
            </div>
          </button>

          <button type="button" className="senior-big-btn" onClick={() => onNavigate('wellness')}>
            <div className="brand-mark" style={{ width: '56px', height: '56px', background: 'var(--brand-primary)' }}>
              <MapPin size={30} />
            </div>
            <div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>飲食紅綠燈與動腦</div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                栗嘻嘻測驗已答對 {brainCorrectCount} 題
              </div>
            </div>
          </button>

          <button type="button" className="senior-big-btn" onClick={() => onNavigate('logs')}>
            <div className="brand-mark" style={{ width: '56px', height: '56px', background: 'var(--brand-secondary)' }}>
              <ClipboardList size={30} />
            </div>
            <div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>家人留言與心情筆記</div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                共有 {careLogs.length} 則照護紀錄
              </div>
            </div>
          </button>
        </section>

        {/* 喝水打卡 + 身體感受點選 + 成就徽章 + 下次回診提醒 + 一鍵打給家人 */}
        {renderWaterCard()}
        {renderFeelingAndBadges()}

        {nextClinic && (
          <section className="card" style={{ background: 'var(--bg-warm-soft)', borderColor: 'var(--brand-secondary)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--brand-secondary)' }}>
                  🏥 近期回診提醒：{nextClinic.date} {nextClinic.time}
                </div>
                <div style={{ fontSize: '0.95rem', marginTop: '0.2rem' }}>
                  {nextClinic.title}（{nextClinic.location}）・ 記得帶健保卡與藥袋喔！
                </div>
              </div>
              <button type="button" className="btn btn-secondary" onClick={() => onNavigate('vitals')}>
                先列印血壓報表
              </button>
            </div>
          </section>
        )}

        <section className="card">
          <div className="card-header" style={{ marginBottom: '0.85rem' }}>
            <h2 className="card-title">
              <Phone size={22} color="var(--brand-primary)" />
              一鍵打給「{elder.nickname}」的家人（常用聯絡電話）
            </h2>
            {onAddFamilyContact && (
              <button
                type="button"
                className="btn btn-primary"
                style={{ minHeight: '38px', padding: '0.35rem 0.85rem', fontSize: '0.88rem' }}
                onClick={() => setShowAddFamily((prev) => !prev)}
              >
                <UserPlus size={18} />
                {showAddFamily ? '收起表單' : '新增家人'}
              </button>
            )}
          </div>

          {showAddFamily && onAddFamilyContact && (
            <AddFamilyForm
              onAddFamily={(contact) => {
                onAddFamilyContact(contact);
                setShowAddFamily(false);
              }}
              onCancel={() => setShowAddFamily(false)}
            />
          )}

          {elder.emergencyContacts.length === 0 ? (
            <div style={{ padding: '0.9rem', borderRadius: 'var(--radius-sm)', border: '1px dashed var(--border-color)', color: 'var(--text-muted)', textAlign: 'center' }}>
              此守護對象尚未新增家人聯絡人，請點擊右上角「新增家人」建立。
            </div>
          ) : (
            <div className="grid-3">
              {elder.emergencyContacts.map((contact) => (
                <div
                  key={contact.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                  }}
                >
                  <a
                    href={`tel:${contact.phone.replace(/-/g, '')}`}
                    className="btn btn-secondary"
                    style={{ minHeight: '56px', justifyContent: 'flex-start', padding: '0.75rem 1rem', flex: 1 }}
                  >
                    <Phone size={20} color="var(--brand-primary)" />
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontWeight: 800 }}>{contact.name}</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {contact.relation} ・ {contact.phone}
                      </div>
                    </div>
                  </a>
                  {onDeleteFamilyContact && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ minHeight: '56px', padding: '0 0.65rem' }}
                      onClick={() => onDeleteFamilyContact(contact.id)}
                      aria-label={`移除 ${contact.name}`}
                      title="移除此聯絡人"
                    >
                      <Trash2 size={17} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // 家屬／照護者模式：完整 KPI 看板 + 趨勢圖 + 即時打卡 + 交接摘要
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <section className="card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
        <div>
          <div style={{ fontSize: '0.86rem', color: 'var(--brand-primary)', fontWeight: 700, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
            <Sparkles size={16} />
            <span>家屬遠距照護總覽 ・ 守護對象：</span>
            {elders.length > 1 && onSelectElder ? (
              <select
                aria-label="切換守護對象"
                className="select"
                style={{ width: 'auto', minHeight: '32px', padding: '0.15rem 0.6rem', fontSize: '0.85rem', fontWeight: 700 }}
                value={activeElderId}
                onChange={(e) => onSelectElder(e.target.value)}
              >
                {elders.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}（{item.age} 歲）
                  </option>
                ))}
              </select>
            ) : (
              <span>{elder.name}（{elder.age} 歲）</span>
            )}
          </div>
          <h1 style={{ margin: '0.25rem 0 0', fontSize: '1.45rem', fontWeight: 800 }}>
            {greeting}！今日健康與照護守護狀況一覽
          </h1>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          {elders.length > 1 && (
            <div className="pill-group" role="group" aria-label="個人與總覽切換">
              <button
                type="button"
                className={`pill-btn ${dashboardScope === 'personal' ? 'active' : ''}`}
                onClick={() => setDashboardScope('personal')}
              >
                <UserRound size={15} />
                個人（{elder.nickname}）
              </button>
              <button
                type="button"
                className={`pill-btn ${dashboardScope === 'overview' ? 'active' : ''}`}
                onClick={() => setDashboardScope('overview')}
              >
                <Users size={15} />
                總覽（{elders.length} 位）
              </button>
            </div>
          )}
          {onOpenEditElder && (
            <button type="button" className="btn btn-secondary" onClick={onOpenEditElder}>
              <Pencil size={17} />
              編輯檔案
            </button>
          )}
          {onOpenAddElder && (
            <button type="button" className="btn btn-secondary" onClick={onOpenAddElder}>
              <ShieldPlus size={18} />
              新增守護對象
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={speakDailyBrief}>
            <Volume2 size={18} />
            語音摘要
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('vitals')}>
            + 新增健康量測
          </button>
        </div>
      </section>

      {dashboardScope === 'overview' && elders.length > 1 ? (
        <section className="card">
          <div className="card-header" style={{ marginBottom: '0.9rem' }}>
            <h2 className="card-title">
              <Users size={22} color="var(--brand-primary)" />
              所有守護對象分開總覽（共 {elders.length} 位）
            </h2>
          </div>
          <div className="grid-2">
            {elders.map((person) => {
              const data = elderDataMap[person.id] || {};
              const pMeds = data.medications || [];
              const pVitals = data.vitals || [];
              const pLogs = data.careLogs || [];
              const pAdherence = getMedAdherence(pMeds);
              const pLatest = pVitals[pVitals.length - 1];
              const pBp = pLatest ? evaluateBloodPressure(pLatest.systolic, pLatest.diastolic) : null;
              const isCurrent = person.id === activeElderId;

              return (
                <div
                  key={person.id}
                  style={{
                    padding: '1rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-page)',
                    border: isCurrent ? '2px solid var(--brand-primary)' : '1px solid var(--border-color)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <div>
                      <div style={{ fontSize: '1.12rem', fontWeight: 800 }}>
                        {person.name}（{person.age} 歲）
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        {person.residence} ・ 血型 {person.bloodType} ・ 家人 {person.emergencyContacts?.length || 0} 位
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`btn ${isCurrent ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ minHeight: '36px', padding: '0.25rem 0.75rem', fontSize: '0.84rem' }}
                      onClick={() => {
                        if (onSelectElder) onSelectElder(person.id);
                        setDashboardScope('personal');
                      }}
                    >
                      進入個人頁面
                    </button>
                  </div>

                  <div className="tag-list">
                    <span className="tag">今日服藥 {pAdherence.taken}/{pAdherence.total} 項</span>
                    <span className="tag">
                      最新血壓：{pLatest ? `${pLatest.systolic}/${pLatest.diastolic}` : '尚未量測'}
                    </span>
                    {pBp && <span className={`status-badge status-${pBp.level}`}>{pBp.label}</span>}
                  </div>

                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    {pLogs[0]
                      ? `最新紀錄（${pLogs[0].createdAt}）：${pLogs[0].note}`
                      : '尚無照護交接紀錄。'}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <>

      {/* 4 大健康 KPI */}
      <section className="grid-4" aria-label="核心健康指標">
        <div className="kpi-card">
          <div className="kpi-label">
            <span>今日服藥達成率</span>
            <Pill size={18} color="var(--brand-secondary)" />
          </div>
          <div className="kpi-value">{adherence.percent}%</div>
          <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            已服用 {adherence.taken} / {adherence.total} 項藥物
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>最新血壓（{latestVital?.label ?? '--'}）</span>
            <HeartPulse size={18} color="var(--brand-primary)" />
          </div>
          <div className="kpi-value">
            {latestVital ? `${latestVital.systolic}/${latestVital.diastolic}` : '--'}
          </div>
          <div>
            {bpEval && <span className={`status-badge status-${bpEval.level}`}>{bpEval.label}</span>}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>最新{latestVital?.glucoseType ?? ''}血糖</span>
            <Activity size={18} color="#2563eb" />
          </div>
          <div className="kpi-value">{latestVital ? `${latestVital.glucose} mg/dL` : '--'}</div>
          <div>
            {glucoseEval && <span className={`status-badge status-${glucoseEval.level}`}>{glucoseEval.label}</span>}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>栗嘻嘻動腦測驗</span>
            <CalendarClock size={18} color="#7c3aed" />
          </div>
          <div className="kpi-value">{brainCorrectCount} 題</div>
          <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            每日動腦活化記憶力
          </div>
        </div>
      </section>

      {/* 喝水打卡 + 體感點選／成就徽章 + 近 7 日血壓趨勢與今日用藥 */}
      {renderWaterCard()}
      {renderFeelingAndBadges()}

      <div className="grid-2">
        {/* 近 7 日血壓趨勢圖 */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <HeartPulse size={20} color="var(--brand-primary)" />
              近 7 日血壓變化趨勢
            </h2>
            <button type="button" className="btn btn-secondary" style={{ minHeight: '36px', padding: '0.3rem 0.75rem', fontSize: '0.85rem' }} onClick={() => onNavigate('vitals')}>
              完整分析
            </button>
          </div>
          <VitalsChart data={vitals.slice(-7)} mode="bp" />
        </section>

        {/* 今日用藥快速檢核 */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Pill size={20} color="var(--brand-secondary)" />
              今日用藥打卡清單
            </h2>
            <button type="button" className="btn btn-secondary" style={{ minHeight: '36px', padding: '0.3rem 0.75rem', fontSize: '0.85rem' }} onClick={() => onNavigate('meds')}>
              管理藥單
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {medications.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>此個案尚未建立用藥清單，請點擊右上角「管理藥單」新增。</p>
            ) : (
              medications.map((med) => (
              <div key={med.id} className={`med-item ${med.takenToday ? 'taken' : ''}`} style={{ padding: '0.75rem 0.9rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <PillGraphic name={med.name} appearance={med.pillAppearance} size={44} />
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      {med.slotLabel}（{med.time}）｜{med.name}
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      {med.dosage} ・ {med.takenToday ? `已於 ${med.takenAt} 服用` : '尚未服用'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn ${med.takenToday ? 'btn-secondary' : 'btn-primary'}`}
                  style={{ minHeight: '38px', padding: '0.35rem 0.85rem', fontSize: '0.86rem' }}
                  onClick={() => onToggleMed(med.id)}
                >
                  {med.takenToday ? '已服藥 ✓' : '標記服藥'}
                </button>
              </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* 常用小工具與最新家屬交接 */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <CalendarClock size={20} color="#2563eb" />
              長輩日常小工具與回診提醒
            </h2>
            <button type="button" className="btn btn-secondary" style={{ minHeight: '36px', padding: '0.3rem 0.75rem', fontSize: '0.85rem' }} onClick={() => onNavigate('tools')}>
              開啟日常小工具
            </button>
          </div>
          <div style={{ display: 'grid', gap: '0.65rem' }}>
            {nextClinic && (
              <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-warm-soft)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontWeight: 700 }}>🏥 {nextClinic.title}</div>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {nextClinic.date} {nextClinic.time} ・ {nextClinic.location}（記得帶健保卡與藥袋）
                </div>
              </div>
            )}
            <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-page)', border: '1px solid var(--border-color)' }}>
              <div style={{ fontWeight: 700 }}>⏰ 計時器 ・ 🔖 記憶小本本 ・ 🧮 大字計算機</div>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                量血壓前靜坐倒數、查詢眼鏡／健保卡位置與買菜算帳都可直接開啟使用。
              </div>
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <ClipboardList size={20} color="#7c3aed" />
              最新家屬照護交接
            </h2>
            <button type="button" className="btn btn-secondary" style={{ minHeight: '36px', padding: '0.3rem 0.75rem', fontSize: '0.85rem' }} onClick={() => onNavigate('logs')}>
              前往交接本
            </button>
          </div>
          {careLogs[0] ? (
            <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-page)', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem', fontSize: '0.86rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                <span>{careLogs[0].author}</span>
                <span>{careLogs[0].createdAt}</span>
              </div>
              <div className="tag-list" style={{ marginBottom: '0.45rem' }}>
                <span className="tag">精神：{careLogs[0].mood}</span>
                <span className="tag">食慾：{careLogs[0].appetite}</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.94rem' }}>{careLogs[0].note}</p>
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)' }}>尚無照護交接紀錄。</p>
          )}
        </section>
      </div>

      {/* 常用家人與緊急聯絡人 */}
      <section className="card">
        <div className="card-header" style={{ marginBottom: '0.85rem' }}>
          <h2 className="card-title">
            <Phone size={20} color="var(--brand-primary)" />
            「{elder.nickname}」的家人與照護聯絡人
          </h2>
          {onAddFamilyContact && (
            <button
              type="button"
              className="btn btn-primary"
              style={{ minHeight: '36px', padding: '0.3rem 0.8rem', fontSize: '0.85rem' }}
              onClick={() => setShowAddFamily((prev) => !prev)}
            >
              <UserPlus size={16} />
              {showAddFamily ? '收起表單' : '新增家人'}
            </button>
          )}
        </div>

        {showAddFamily && onAddFamilyContact && (
          <AddFamilyForm
            onAddFamily={(contact) => {
              onAddFamilyContact(contact);
              setShowAddFamily(false);
            }}
            onCancel={() => setShowAddFamily(false)}
          />
        )}

        {elder.emergencyContacts.length === 0 ? (
          <div style={{ padding: '0.9rem', borderRadius: 'var(--radius-sm)', border: '1px dashed var(--border-color)', color: 'var(--text-muted)', textAlign: 'center' }}>
            此守護對象尚未新增家人聯絡人，請點擊右上角「新增家人」建立。
          </div>
        ) : (
          <div className="grid-3">
            {elder.emergencyContacts.map((contact) => (
              <div key={contact.id} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <a
                  href={`tel:${contact.phone.replace(/-/g, '')}`}
                  className="btn btn-secondary"
                  style={{ minHeight: '54px', justifyContent: 'flex-start', padding: '0.65rem 0.9rem', flex: 1 }}
                >
                  <Phone size={18} color="var(--brand-primary)" />
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: 700 }}>{contact.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {contact.relation} ・ {contact.phone}
                    </div>
                  </div>
                </a>
                {onDeleteFamilyContact && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ minHeight: '54px', padding: '0 0.6rem' }}
                    onClick={() => onDeleteFamilyContact(contact.id)}
                    aria-label={`移除 ${contact.name}`}
                    title="移除此聯絡人"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
}
