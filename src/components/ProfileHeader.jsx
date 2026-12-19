import React from 'react';
import { BadgeCheck, ExternalLink, Lock, Play } from 'lucide-react';
import { formatCount, proxyUrl } from '../utils';

export default function ProfileHeader({ profile, storiesCount, mode, onOpenStories }) {
  const hasStories = storiesCount > 0;

  return (
    <section className="profile-card">
      <div className="avatar-wrap">
        <div
          className={`avatar-ring ${hasStories ? 'has-stories' : ''}`}
          onClick={hasStories ? onOpenStories : undefined}
          role={hasStories ? 'button' : undefined}
          tabIndex={hasStories ? 0 : undefined}
          title={hasStories ? `View ${storiesCount} active stories` : 'No active stories'}
        >
          <img src={proxyUrl(profile.avatarUrl)} alt={profile.username} />
        </div>
        {hasStories && <span className="story-badge">{storiesCount} STORIES</span>}
      </div>

      <div className="profile-info">
        <div className="profile-top">
          <h1 className="profile-username">
            @{profile.username}
            {profile.isVerified && (
              <span className="badge-verified" title="Verified">
                <BadgeCheck size={18} />
              </span>
            )}
            {profile.isPrivate && <Lock size={16} color="#a1a1aa" title="Private Account" />}
          </h1>
          <span className={`mode-tag ${mode}`}>
            {mode === 'live' ? 'Live Data' : mode === 'partial' ? 'Live Profile' : 'Demo Preview'}
          </span>
          {hasStories && (
            <button className="btn-primary" type="button" onClick={onOpenStories}>
              <Play size={13} fill="currentColor" />
              Watch Story
            </button>
          )}
        </div>

        <div className="profile-stats">
          <span>
            <strong>{formatCount(profile.postsCount)}</strong> posts
          </span>
          <span>
            <strong>{formatCount(profile.followersCount)}</strong> followers
          </span>
          <span>
            <strong>{formatCount(profile.followingCount)}</strong> following
          </span>
        </div>

        {profile.fullName && <div className="profile-fullname">{profile.fullName}</div>}
        {profile.bio && <p className="profile-bio">{profile.bio}</p>}
        {profile.externalUrl && (
          <a
            className="profile-link"
            href={profile.externalUrl}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={13} />
            {profile.externalUrl.replace(/^https?:\/\//, '')}
          </a>
        )}
      </div>
    </section>
  );
}
