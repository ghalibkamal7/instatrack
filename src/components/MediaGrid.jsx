import React from 'react';
import { Film, Heart, Layers, MessageCircle } from 'lucide-react';
import { formatCount, proxyUrl } from '../utils';

export default function MediaGrid({ posts, onSelectPost }) {
  if (!posts || posts.length === 0) {
    return (
      <div className="empty-state">
        <p>No posts found in this view.</p>
      </div>
    );
  }

  return (
    <div className="media-grid">
      {posts.map((post) => (
        <button
          key={post.id}
          type="button"
          className="grid-item"
          onClick={() => onSelectPost(post)}
        >
          <img src={proxyUrl(post.thumbnailUrl)} alt={post.caption || 'Instagram post'} loading="lazy" />

          {post.type === 'carousel' && (
            <span className="grid-type-badge" title="Carousel">
              <Layers size={14} />
            </span>
          )}
          {post.type === 'video' && (
            <span className="grid-type-badge" title={post.isReel ? 'Reel' : 'Video'}>
              <Film size={14} />
            </span>
          )}

          <div className="grid-overlay">
            <span>
              <Heart size={16} fill="currentColor" />
              {formatCount(post.likesCount)}
            </span>
            <span>
              <MessageCircle size={16} fill="currentColor" />
              {formatCount(post.commentsCount)}
            </span>
          </div>
        </button>
      ))}
    </div>
  );
}
