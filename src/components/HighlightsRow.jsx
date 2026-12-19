import React from 'react';
import { proxyUrl } from '../utils';

export default function HighlightsRow({ highlights, onSelectHighlight }) {
  if (!highlights || highlights.length === 0) return null;

  return (
    <div className="highlights-row" aria-label="Story Highlights">
      {highlights.map((hl) => (
        <button
          key={hl.id}
          type="button"
          className="highlight-item"
          onClick={() => onSelectHighlight(hl)}
        >
          <div className="highlight-circle">
            <img src={proxyUrl(hl.coverUrl)} alt={hl.title} />
          </div>
          <span className="highlight-title">{hl.title}</span>
        </button>
      ))}
    </div>
  );
}
