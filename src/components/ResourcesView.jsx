import React, { useMemo, useState } from 'react';
import { CalendarCheck2, CheckSquare, MapPin, Phone, Plus, Search, Square } from 'lucide-react';
import { SENIOR_RESOURCES } from '../data/initialData';

const CATEGORIES = ['全部', '日間照顧', '友善醫療', '社區共餐', '輔具資源', '健康促進', '政府補助'];

export default function ResourcesView({ schedules, onToggleSchedule, onAddSchedule }) {
  const [selectedCategory, setSelectedCategory] = useState('全部');
  const [keyword, setKeyword] = useState('');
  const [showAddSch, setShowAddSch] = useState(false);
  const [schForm, setSchForm] = useState({
    title: '',
    category: '醫療回診',
    date: new Date().toISOString().split('T')[0],
    time: '10:00',
    location: '',
    companion: '',
  });

  const filteredResources = useMemo(() => {
    return SENIOR_RESOURCES.filter((res) => {
      const catMatch = selectedCategory === '全部' || res.category === selectedCategory;
      const q = keyword.trim().toLowerCase();
      const kwMatch =
        !q ||
        res.name.toLowerCase().includes(q) ||
        res.district.toLowerCase().includes(q) ||
        res.description.toLowerCase().includes(q) ||
        res.tags.some((t) => t.toLowerCase().includes(q));
      return catMatch && kwMatch;
    });
  }, [selectedCategory, keyword]);

  const handleScheduleSubmit = (e) => {
    e.preventDefault();
    if (!schForm.title.trim()) return;
    onAddSchedule({
      ...schForm,
      title: schForm.title.trim(),
      location: schForm.location.trim() || '待確認地點',
      companion: schForm.companion.trim() || '家屬陪同',
    });
    setSchForm({
      title: '',
      category: '醫療回診',
      date: new Date().toISOString().split('T')[0],
      time: '10:00',
      location: '',
      companion: '',
    });
    setShowAddSch(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* 陪伴行程與回診安排 */}
      <section className="card">
        <div className="card-header">
          <h1 className="card-title">
            <CalendarCheck2 size={24} color="var(--brand-primary)" />
            陪伴行程、復健與回診管理
          </h1>
          <button type="button" className="btn btn-primary" onClick={() => setShowAddSch((v) => !v)}>
            <Plus size={18} />
            {showAddSch ? '收合表單' : '新增陪伴行程'}
          </button>
        </div>

        {showAddSch && (
          <form
            onSubmit={handleScheduleSubmit}
            style={{
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-page)',
              border: '1.5px solid var(--brand-primary)',
              marginBottom: '1rem',
              display: 'grid',
              gap: '0.8rem',
            }}
          >
            <div className="form-grid">
              <div className="field">
                <label htmlFor="sch-title">行程名稱 *</label>
                <input
                  id="sch-title"
                  className="input"
                  required
                  placeholder="例如：心臟內科定期回診"
                  value={schForm.title}
                  onChange={(e) => setSchForm((p) => ({ ...p, title: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="sch-cat">類別</label>
                <select
                  id="sch-cat"
                  className="select"
                  value={schForm.category}
                  onChange={(e) => setSchForm((p) => ({ ...p, category: e.target.value }))}
                >
                  <option value="醫療回診">醫療回診</option>
                  <option value="健康促進">健康促進</option>
                  <option value="居家復健">居家復健</option>
                  <option value="社交陪伴">社交陪伴</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="sch-date">日期</label>
                <input
                  id="sch-date"
                  type="date"
                  className="input"
                  value={schForm.date}
                  onChange={(e) => setSchForm((p) => ({ ...p, date: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="sch-time">時間</label>
                <input
                  id="sch-time"
                  type="time"
                  className="input"
                  value={schForm.time}
                  onChange={(e) => setSchForm((p) => ({ ...p, time: e.target.value }))}
                />
              </div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="sch-loc">地點／無障礙資訊</label>
                <input
                  id="sch-loc"
                  className="input"
                  placeholder="例如：台大醫院東址 2F（有電梯）"
                  value={schForm.location}
                  onChange={(e) => setSchForm((p) => ({ ...p, location: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="sch-comp">陪同人員</label>
                <input
                  id="sch-comp"
                  className="input"
                  placeholder="例如：長子林志明接送"
                  value={schForm.companion}
                  onChange={(e) => setSchForm((p) => ({ ...p, companion: e.target.value }))}
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowAddSch(false)}>
                取消
              </button>
              <button type="submit" className="btn btn-primary">
                加入行程
              </button>
            </div>
          </form>
        )}

        <div style={{ display: 'grid', gap: '0.65rem' }}>
          {schedules.map((sch) => (
            <div
              key={sch.id}
              className={`med-item ${sch.completed ? 'taken' : ''}`}
              style={{ opacity: sch.completed ? 0.85 : 1 }}
            >
              <div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                  <span className="tag">{sch.category}</span>
                  <strong style={{ textDecoration: sch.completed ? 'line-through' : 'none' }}>{sch.title}</strong>
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                  {sch.date} {sch.time} ・ {sch.location} ・ 陪同：{sch.companion}
                </div>
              </div>
              <button
                type="button"
                className={`btn ${sch.completed ? 'btn-secondary' : 'btn-primary'}`}
                onClick={() => onToggleSchedule(sch.id)}
              >
                {sch.completed ? <CheckSquare size={18} /> : <Square size={18} />}
                {sch.completed ? '已完成' : '標記完成'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 在地銀髮長照與友善資源檢索 */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <MapPin size={22} color="var(--brand-secondary)" />
            在地銀髮友善據點與長照資源導覽
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1rem' }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={18}
              style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
            />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: '2.5rem' }}
              placeholder="搜尋據點名稱、行政區（如：大安區）、或標籤（如：電梯、輔具、共餐）..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>

          <div className="tag-list">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`pill-btn ${selectedCategory === cat ? 'active' : ''}`}
                style={{ border: '1px solid var(--border-color)' }}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredResources.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>找不到符合「{keyword}」的銀髮資源，請嘗試其他關鍵字。</p>
        ) : (
          <div className="grid-2">
            {filteredResources.map((res) => (
              <article
                key={res.id}
                style={{
                  border: '1.5px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem',
                  background: 'var(--bg-page)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1.06rem', fontWeight: 800 }}>{res.name}</h3>
                    <span className="status-badge status-good" style={{ flexShrink: 0 }}>
                      {res.category}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                    {res.district} ・ {res.hours}
                  </div>
                  <p style={{ margin: '0.55rem 0', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                    {res.description}
                  </p>
                  <div className="tag-list">
                    {res.tags.map((tag) => (
                      <span key={tag} className="tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div
                  style={{
                    borderTop: '1px solid var(--border-color)',
                    paddingTop: '0.7rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                  }}
                >
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{res.address}</span>
                  <a href={`tel:${res.phone.replace(/-/g, '')}`} className="btn btn-secondary" style={{ minHeight: '38px', padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}>
                    <Phone size={15} />
                    {res.phone}
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
