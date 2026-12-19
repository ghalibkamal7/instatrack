import React, { useEffect, useState } from 'react';
import { Download, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { proxyUrl, timeAgo } from '../utils';

export default function StoryViewer({ items, title, avatarUrl, onClose }) {
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);

  const current = items[index];
  const durationMs = ((current?.duration || 5) * 1000);

  const goNext = () => {
    if (index < items.length - 1) {
      setIndex((i) => i + 1);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const goPrev = () => {
    if (index > 0) {
      setIndex((i) => i - 1);
      setProgress(0);
    } else {
      setProgress(0);
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    if (paused || !current) return;
    const step = 50;
    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + (step / durationMs) * 100;
        if (next >= 100) {
          return 100;
        }
        return next;
      });
    }, step);
    return () => clearInterval(timer);
  }, [index, paused, durationMs, current]);

  useEffect(() => {
    if (progress >= 100) {
      goNext();
    }
  }, [progress]);

  if (!current) return null;

  const mediaSrc = proxyUrl(current.mediaUrl);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <button className="modal-close" type="button" onClick={onClose} aria-label="Close">
        <X size={20} />
      </button>

      <div className="story-shell" onClick={(e) => e.stopPropagation()}>
        <div className="story-progress-row">
          {items.map((item, i) => (
            <div key={item.id} className="story-progress-track">
              <div
                className="story-progress-fill"
                style={{
                  width: i < index ? '100%' : i === index ? `${progress}%` : '0%',
                }}
              />
            </div>
          ))}
        </div>

        <div className="story-header">
          <div className="story-user">
            <img src={proxyUrl(avatarUrl)} alt={title} />
            <span>{title}</span>
            <span className="story-time">{timeAgo(current.takenAt)}</span>
          </div>

          <div className="story-controls">
            <button
              className="icon-btn"
              type="button"
              onClick={() => setPaused((p) => !p)}
              title={paused ? 'Play' : 'Pause'}
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
            </button>
            {current.type === 'video' && (
              <button
                className="icon-btn"
                type="button"
                onClick={() => setMuted((m) => !m)}
                title={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
            )}
            <a
              className="icon-btn"
              href={`/api/proxy?url=${encodeURIComponent(current.mediaUrl)}&download=1`}
              download
              title="Download Story"
            >
              <Download size={14} />
            </a>
          </div>
        </div>

        <div className="story-tap-left" onClick={goPrev} />
        <div className="story-tap-right" onClick={goNext} />

        {current.type === 'video' ? (
          <video
            key={current.id}
            className="story-media"
            src={mediaSrc}
            autoPlay
            playsInline
            muted={muted}
          />
        ) : (
          <img key={current.id} className="story-media" src={mediaSrc} alt="Story" />
        )}
      </div>
    </div>
  );
}
