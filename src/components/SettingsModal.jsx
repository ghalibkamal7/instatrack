import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';

export default function SettingsModal({ sessionId, onSave, onClose }) {
  const [value, setValue] = useState(sessionId || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(value.trim());
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="settings-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
            <KeyRound size={18} color="#e1306c" />
            Instagram Session Settings
          </h2>
          <button className="icon-btn" type="button" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <p>
          Instagram requires a logged-in <code>sessionid</code> cookie to load <strong>Stories</strong>, <strong>Highlights</strong>, and the <strong>Posts grid</strong>.
        </p>
        <ol style={{ fontSize: 12, color: '#a1a1aa', lineHeight: 1.6, paddingLeft: 18, margin: '0 0 14px' }}>
          <li>Open <strong>instagram.com</strong> in your browser and log in.</li>
          <li>Press <strong>F12</strong> (or Right-click → Inspect) → <strong>Application</strong> → <strong>Cookies</strong> → <code>https://www.instagram.com</code>.</li>
          <li>Copy the value of <code>sessionid</code> and paste it below (saved only in your browser).</li>
        </ol>

        <form onSubmit={handleSubmit}>
          <input
            type="password"
            placeholder="Paste Instagram sessionid cookie value..."
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            {sessionId && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  onSave('');
                  onClose();
                }}
              >
                Clear Session
              </button>
            )}
            <button type="submit" className="btn-primary">
              Save &amp; Apply
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
