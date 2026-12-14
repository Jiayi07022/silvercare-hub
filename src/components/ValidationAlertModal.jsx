import React from 'react';
import { AlertTriangle, Volume2, X } from 'lucide-react';

/**
 * 長輩友善輸入錯誤彈窗：以大字體、清楚紅框與語音輔助提醒數值填錯，避免誤存錯誤健康數據
 */
export default function ValidationAlertModal({ errors, onClose, onSpeak }) {
  const errorEntries = Object.entries(errors);
  if (errorEntries.length === 0) return null;

  const speakMessage = errorEntries.map(([, msg]) => msg).join('；');

  return (
    <div className="modal-backdrop" role="alertdialog" aria-modal="true" aria-labelledby="validation-modal-title">
      <div className="modal-panel" style={{ borderColor: 'var(--status-danger)', borderWidth: '3px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
          <h2
            id="validation-modal-title"
            style={{
              margin: 0,
              fontSize: '1.35rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.55rem',
              color: 'var(--status-danger)',
            }}
          >
            <AlertTriangle size={28} />
            數值好像打錯囉！
          </h2>
          <button type="button" className="btn btn-secondary" onClick={onClose} aria-label="關閉提醒視窗">
            <X size={20} />
          </button>
        </div>

        <p style={{ margin: '0 0 0.9rem', fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)' }}>
          為了避免記錄到錯誤的健康數值，系統暫時幫您擋下來了，請再確認以下欄位：
        </p>

        <div
          style={{
            background: 'var(--bg-danger-soft)',
            border: '2px solid var(--status-danger)',
            borderRadius: 'var(--radius-md)',
            padding: '1rem 1.15rem',
            marginBottom: '1.2rem',
            display: 'grid',
            gap: '0.6rem',
          }}
        >
          {errorEntries.map(([fieldKey, message]) => (
            <div key={fieldKey} style={{ fontSize: '1.04rem', fontWeight: 700, color: 'var(--status-danger)' }}>
              • {message}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.75rem' }}>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ minHeight: '50px' }}
            onClick={() => onSpeak(`數值有誤，請確認：${speakMessage}`)}
          >
            <Volume2 size={20} />
            唸給我聽錯誤原因
          </button>

          <button
            type="button"
            className="btn btn-primary"
            style={{ minHeight: '52px', padding: '0.75rem 1.5rem', fontSize: '1.05rem' }}
            onClick={onClose}
          >
            我知道了，回去修改
          </button>
        </div>
      </div>
    </div>
  );
}
