export function proxyUrl(url) {
  if (!url) return '';
  // Proxy Instagram CDN URLs so Cross-Origin-Resource-Policy does not block them
  if (url.includes('cdninstagram.com') || url.includes('fbcdn.net')) {
    return `/api/proxy?url=${encodeURIComponent(url)}`;
  }
  return url;
}

export function formatCount(num = 0) {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export function timeAgo(iso) {
  if (!iso) return '';
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins || 1}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}
