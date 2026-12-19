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
          Instagram blocks anonymous requests for active <strong>Stories</strong>, <strong>Highlights</strong>, and rate-limited profiles.
          Paste your browser&apos;s Instagram <code>sessionid</code> cookie below (stored locally in your browser) to enable live fetching.
        </p>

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
