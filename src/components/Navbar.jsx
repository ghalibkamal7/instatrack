import React, { useState } from 'react';
import { Download, Instagram, Search, Settings, Loader2 } from 'lucide-react';

export default function Navbar({
  onSearch,
  loading,
  onOpenSettings,
  hasSession,
  canInstall,
  onInstallApp,
}) {
  const [input, setInput] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim()) {
      onSearch(input.trim());
    }
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <div className="brand-icon">
            <Instagram size={18} />
          </div>
          <span>InstaTrack</span>
        </div>

        <form className="search-form" onSubmit={handleSubmit}>
          <Search size={16} color="#a1a1aa" />
          <input
            type="text"
            placeholder="Enter @handle or instagram.com/username..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Instagram handle"
          />
          <button className="btn-primary" type="submit" disabled={loading || !input.trim()}>
            {loading ? <Loader2 size={14} className="spin" /> : null}
            {loading ? 'Loading' : 'View'}
          </button>
        </form>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {canInstall && (
            <button className="btn-ghost" type="button" onClick={onInstallApp} title="Install App">
              <Download size={15} />
              <span>Install</span>
            </button>
          )}
          <button className="btn-ghost" type="button" onClick={onOpenSettings}>
            <Settings size={15} />
            <span>{hasSession ? 'Session Active' : 'Settings'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
