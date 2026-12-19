import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Heart, MessageCircle, X } from 'lucide-react';
import { formatCount, proxyUrl, timeAgo } from '../utils';

export default function PostModal({ post, profile, onClose }) {
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    setSlide(0);
  }, [post?.id]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!post) return null;

  const items =
    post.type === 'carousel' && post.carouselItems?.length
      ? post.carouselItems
      : [{ type: post.type === 'video' ? 'video' : 'image', mediaUrl: post.mediaUrl }];

  const current = items[slide] || items[0];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <button className="modal-close" type="button" onClick={onClose} aria-label="Close">
        <X size={20} />
      </button>

      <div className="post-modal" onClick={(e) => e.stopPropagation()}>
        <div className="post-media-pane">
          {current.type === 'video' ? (
            <video src={proxyUrl(current.mediaUrl)} controls autoPlay playsInline />
          ) : (
            <img src={proxyUrl(current.mediaUrl)} alt={post.caption || 'Post'} />
          )}

          {items.length > 1 && (
            <>
              {slide > 0 && (
                <button
                  className="carousel-btn prev"
                  type="button"
                  onClick={() => setSlide((s) => s - 1)}
                  aria-label="Previous slide"
                >
                  <ChevronLeft size={18} />
                </button>
              )}
              {slide < items.length - 1 && (
                <button
                  className="carousel-btn next"
                  type="button"
                  onClick={() => setSlide((s) => s + 1)}
                  aria-label="Next slide"
                >
                  <ChevronRight size={18} />
                </button>
              )}
            </>
          )}
        </div>

        <div className="post-details-pane">
          <div className="story-user" style={{ color: '#f4f4f5', textShadow: 'none' }}>
            <img src={proxyUrl(profile.avatarUrl)} alt={profile.username} />
            <span>@{profile.username}</span>
            <span className="story-time" style={{ color: '#a1a1aa' }}>
              {timeAgo(post.takenAt)}
            </span>
          </div>

          <div className="post-caption">{post.caption || 'No caption.'}</div>

          <div className="post-footer">
            <div style={{ display: 'flex', gap: '16px', fontSize: '14px', color: '#d4d4d8' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Heart size={16} color="#e1306c" />
                {formatCount(post.likesCount)}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <MessageCircle size={16} />
                {formatCount(post.commentsCount)}
              </span>
            </div>

            <a
              className="btn-ghost"
              href={`/api/proxy?url=${encodeURIComponent(current.mediaUrl)}&download=1`}
              download
            >
              <Download size={14} />
              Download
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
