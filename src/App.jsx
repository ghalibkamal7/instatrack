import React, { useEffect, useMemo, useState } from 'react';
import { Film, Grid, Info, Layers, Sparkles } from 'lucide-react';
import Navbar from './components/Navbar';
import ProfileHeader from './components/ProfileHeader';
import HighlightsRow from './components/HighlightsRow';
import MediaGrid from './components/MediaGrid';
import StoryViewer from './components/StoryViewer';
import PostModal from './components/PostModal';
import SettingsModal from './components/SettingsModal';

const SAMPLE_HANDLES = ['natgeo', 'nasa', 'instagram', 'cristiano'];

export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('all');
  const [storyViewer, setStoryViewer] = useState(null);
  const [selectedPost, setSelectedPost] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() =>
    window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
  );

  const [sessionId, setSessionId] = useState(() => localStorage.getItem('ig_session_id') || '');
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ig_history') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('ig_session_id', sessionId);
  }, [sessionId]);

  useEffect(() => {
    localStorage.setItem('ig_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const handleAppInstalled = () => {
      setInstallPrompt(null);
      setIsInstalled(true);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  const fetchHandle = async (handle, customSession = sessionId) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/profile/${encodeURIComponent(handle)}`, {
        headers: customSession ? { 'x-ig-session': customSession } : {},
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load profile');
      }
      setData(json);
      setTab('all');

      const cleanUser = json.profile?.username;
      if (cleanUser) {
        setHistory((prev) => [cleanUser, ...prev.filter((u) => u !== cleanUser)].slice(0, 8));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectHighlight = async (hl) => {
    if (hl.items && hl.items.length > 0) {
      setStoryViewer({
        items: hl.items,
        title: hl.title,
        avatarUrl: hl.coverUrl || data.profile.avatarUrl,
      });
      return;
    }

    // Lazy-load live highlight items
    try {
      const res = await fetch(`/api/highlight/${encodeURIComponent(hl.id)}`, {
        headers: sessionId ? { 'x-ig-session': sessionId } : {},
      });
      const json = await res.json();
      if (json.items?.length) {
        setStoryViewer({
          items: json.items,
          title: hl.title,
          avatarUrl: hl.coverUrl || data.profile.avatarUrl,
        });
      }
    } catch {
      // Ignore if unavailable
    }
  };

  const filteredPosts = useMemo(() => {
    if (!data?.posts) return [];
    if (tab === 'reels') return data.posts.filter((p) => p.type === 'video' || p.isReel);
    if (tab === 'carousels') return data.posts.filter((p) => p.type === 'carousel');
    return data.posts;
  }, [data, tab]);

  return (
    <div>
      <Navbar
        onSearch={(h) => fetchHandle(h)}
        loading={loading}
        onOpenSettings={() => setSettingsOpen(true)}
        hasSession={Boolean(sessionId)}
        canInstall={Boolean(installPrompt) && !isInstalled}
        onInstallApp={handleInstallApp}
      />

      <main className="container">
        {history.length > 0 && (
          <div className="history-row">
            <span className="history-label">Recent:</span>
            {history.map((u) => (
              <button
                key={u}
                type="button"
                className={`pill ${data?.profile?.username === u ? 'active' : ''}`}
                onClick={() => fetchHandle(u)}
              >
                @{u}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="notice-banner demo">
            <span>{error}</span>
          </div>
        )}

        {!data && !loading && (
          <div className="empty-state">
            <Sparkles size={36} color="#e1306c" />
            <h2>View any Instagram handle&apos;s Stories, Highlights &amp; Posts</h2>
            <p>
              Enter an Instagram username (e.g. <code>@natgeo</code>) or profile URL in the search bar above.
              Add your optional <code>sessionid</code> cookie in Settings for live Stories.
            </p>
            <div className="sample-handles">
              {SAMPLE_HANDLES.map((h) => (
                <button key={h} type="button" className="pill" onClick={() => fetchHandle(h)}>
                  Try @{h}
                </button>
              ))}
            </div>
          </div>
        )}

        {data && (
          <>
            {data.notice && (
              <div className={`notice-banner ${data.mode}`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Info size={16} style={{ flexShrink: 0 }} />
                  <span>{data.notice}</span>
                </div>
                <button className="btn-ghost" type="button" onClick={() => setSettingsOpen(true)}>
                  Configure Session
                </button>
              </div>
            )}

            <ProfileHeader
              profile={data.profile}
              storiesCount={data.stories?.length || 0}
              mode={data.mode}
              onOpenStories={() =>
                setStoryViewer({
                  items: data.stories,
                  title: `@${data.profile.username}`,
                  avatarUrl: data.profile.avatarUrl,
                })
              }
            />

            <HighlightsRow
              highlights={data.highlights}
              onSelectHighlight={handleSelectHighlight}
            />

            <div className="tabs">
              <button
                type="button"
                className={`tab-btn ${tab === 'all' ? 'active' : ''}`}
                onClick={() => setTab('all')}
              >
                <Grid size={14} /> Posts ({data.posts?.length || 0})
              </button>
              <button
                type="button"
                className={`tab-btn ${tab === 'reels' ? 'active' : ''}`}
                onClick={() => setTab('reels')}
              >
                <Film size={14} /> Reels &amp; Videos
              </button>
              <button
                type="button"
                className={`tab-btn ${tab === 'carousels' ? 'active' : ''}`}
                onClick={() => setTab('carousels')}
              >
                <Layers size={14} /> Carousels
              </button>
            </div>

            <MediaGrid posts={filteredPosts} onSelectPost={setSelectedPost} />
          </>
        )}
      </main>

      {storyViewer && (
        <StoryViewer
          items={storyViewer.items}
          title={storyViewer.title}
          avatarUrl={storyViewer.avatarUrl}
          onClose={() => setStoryViewer(null)}
        />
      )}

      {selectedPost && data?.profile && (
        <PostModal
          post={selectedPost}
          profile={data.profile}
          onClose={() => setSelectedPost(null)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          sessionId={sessionId}
          onSave={(newSession) => {
            setSessionId(newSession);
            if (data?.profile?.username) {
              fetchHandle(data.profile.username, newSession);
            }
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
