const IG_APP_ID = '936619743392459';
const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function normalizeUsername(input = '') {
  let clean = input.trim();
  // Handle full Instagram URLs
  const urlMatch = clean.match(/instagram\.com\/([A-Za-z0-9._]+)/i);
  if (urlMatch && urlMatch[1]) {
    clean = urlMatch[1];
  }
  clean = clean.replace(/^@+/, '').split(/[/?#]/)[0].trim();
  return clean.toLowerCase();
}

function buildHeaders(sessionId) {
  const headers = {
    'User-Agent': USER_AGENT,
    'X-IG-App-ID': IG_APP_ID,
    Accept: 'application/json, text/plain, */*',
    'Accept-Language': 'en-US,en;q=0.9',
    Referer: 'https://www.instagram.com/',
    Origin: 'https://www.instagram.com',
  };
  if (sessionId) {
    headers['Cookie'] = `sessionid=${sessionId};`;
  }
  return headers;
}

function pickBestMedia(candidates = []) {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  const sorted = [...candidates].sort((a, b) => (b.width || 0) - (a.width || 0));
  return sorted[0]?.url || null;
}

function mapStoryItem(item) {
  const isVideo = item.media_type === 2 || Boolean(item.video_versions?.length);
  const videoUrl = isVideo ? pickBestMedia(item.video_versions) : null;
  const imageUrl = pickBestMedia(item.image_versions2?.candidates);
  return {
    id: String(item.pk || item.id),
    type: isVideo && videoUrl ? 'video' : 'image',
    mediaUrl: videoUrl || imageUrl,
    thumbnailUrl: imageUrl || videoUrl,
    takenAt: item.taken_at ? new Date(item.taken_at * 1000).toISOString() : new Date().toISOString(),
    duration: item.video_duration ? Math.ceil(item.video_duration) : 6,
  };
}

function mapGraphNode(node) {
  const isCarousel = node.__typename === 'GraphSidecar' && node.edge_sidecar_to_children?.edges?.length;
  const isVideo = Boolean(node.is_video);

  let carouselItems = [];
  if (isCarousel) {
    carouselItems = node.edge_sidecar_to_children.edges.map(({ node: child }) => ({
      type: child.is_video ? 'video' : 'image',
      mediaUrl: child.is_video ? child.video_url || child.display_url : child.display_url,
      thumbnailUrl: child.display_url,
    }));
  }

  return {
    id: String(node.id),
    shortcode: node.shortcode,
    type: isCarousel ? 'carousel' : isVideo ? 'video' : 'image',
    thumbnailUrl: node.thumbnail_src || node.display_url,
    mediaUrl: isVideo ? node.video_url || node.display_url : node.display_url,
    carouselItems,
    caption: node.edge_media_to_caption?.edges?.[0]?.node?.text || '',
    likesCount: node.edge_liked_by?.count ?? node.edge_media_preview_like?.count ?? 0,
    commentsCount: node.edge_media_to_comment?.count ?? 0,
    takenAt: node.taken_at_timestamp
      ? new Date(node.taken_at_timestamp * 1000).toISOString()
      : new Date().toISOString(),
    isReel: node.product_type === 'clips' || Boolean(isVideo && node.product_type !== 'feed'),
  };
}

function decodeHtmlEntities(str = '') {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&#064;/g, '@')
    .replace(/&#x2022;/g, '•')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function parseCompactNumber(str = '') {
  const clean = str.replace(/,/g, '').trim().toUpperCase();
  const match = clean.match(/^([\d.]+)\s*([KMB])?$/);
  if (!match) return 0;
  const num = parseFloat(match[1]);
  const suffix = match[2];
  if (suffix === 'K') return Math.round(num * 1_000);
  if (suffix === 'M') return Math.round(num * 1_000_000);
  if (suffix === 'B') return Math.round(num * 1_000_000_000);
  return Math.round(num);
}

async function fetchPublicProfileMeta(username) {
  const res = await fetch(`https://www.instagram.com/${encodeURIComponent(username)}/`, {
    headers: {
      'User-Agent': 'facebookexternalhit/1.1',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });
  if (!res.ok) {
    throw new Error(`PUBLIC_HTTP_${res.status}`);
  }
  const html = await res.text();
  const ogTitle = html.match(/property="og:title"\s+content="([^"]+)"/i)?.[1] || '';
  const ogDesc = html.match(/property="og:description"\s+content="([^"]+)"/i)?.[1] || '';
  const ogImg = html.match(/property="og:image"\s+content="([^"]+)"/i)?.[1] || '';

  if (!ogTitle && !ogDesc) {
    throw new Error('NO_OG_METADATA');
  }

  const decodedTitle = decodeHtmlEntities(ogTitle);
  const decodedDesc = decodeHtmlEntities(ogDesc);
  const avatarUrl = decodeHtmlEntities(ogImg);

  const nameMatch = decodedTitle.match(/^(.+?)\s*\(@[^)]+\)/);
  const fullName = nameMatch ? nameMatch[1].trim() : username;

  const statsMatch = decodedDesc.match(
    /([\d.,KMB]+)\s+Followers?,\s*([\d.,KMB]+)\s+Following,\s*([\d.,KMB]+)\s+Posts?/i
  );

  return {
    id: username,
    username,
    fullName,
    bio: 'Public profile preview — add your Instagram sessionid in Settings to load full bio, Stories, Highlights & Posts.',
    externalUrl: `https://instagram.com/${username}`,
    avatarUrl,
    isVerified: false,
    isPrivate: false,
    followersCount: statsMatch ? parseCompactNumber(statsMatch[1]) : 0,
    followingCount: statsMatch ? parseCompactNumber(statsMatch[2]) : 0,
    postsCount: statsMatch ? parseCompactNumber(statsMatch[3]) : 0,
  };
}

async function fetchJson(url, headers) {
  const res = await fetch(url, { headers, redirect: 'manual' });
  if (res.status >= 300 && res.status < 400) {
    throw new Error(`AUTH_REDIRECT_${res.status}`);
  }
  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    throw new Error(`HTTP_${res.status}`);
  }
  if (!contentType.includes('application/json')) {
    throw new Error('NON_JSON_RESPONSE');
  }
  return res.json();
}

function generateDemoData(username, notice) {
  const seed = username.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();
  const daysAgo = (d) => new Date(now - d * 86400 * 1000).toISOString();

  const prettyName = username
    .replace(/[._]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return {
    mode: 'demo',
    notice,
    profile: {
      id: String(1000000 + seed),
      username,
      fullName: prettyName || 'Instagram Creator',
      bio: `Official @${username} showcase • Photography, visual stories & daily reels ✨\n📍 Demo preview mode — add sessionid in Settings for live data`,
      externalUrl: `https://instagram.com/${username}`,
      avatarUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-avatar/300/300`,
      isVerified: seed % 2 === 0,
      isPrivate: false,
      followersCount: 124500 + (seed % 900) * 100,
      followingCount: 312 + (seed % 180),
      postsCount: 9,
    },
    stories: [
      {
        id: 'story-1',
        type: 'image',
        mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-s1/720/1280`,
        thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-s1/720/1280`,
        takenAt: hoursAgo(2),
        duration: 5,
      },
      {
        id: 'story-2',
        type: 'image',
        mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-s2/720/1280`,
        thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-s2/720/1280`,
        takenAt: hoursAgo(5),
        duration: 5,
      },
      {
        id: 'story-3',
        type: 'image',
        mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-s3/720/1280`,
        thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-s3/720/1280`,
        takenAt: hoursAgo(9),
        duration: 5,
      },
    ],
    highlights: [
      {
        id: 'hl-1',
        title: 'Travel',
        coverUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-hl1/200/200`,
        items: [
          {
            id: 'hl-1-a',
            type: 'image',
            mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-hl1a/720/1280`,
            thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-hl1a/720/1280`,
            takenAt: daysAgo(12),
            duration: 5,
          },
          {
            id: 'hl-1-b',
            type: 'image',
            mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-hl1b/720/1280`,
            thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-hl1b/720/1280`,
            takenAt: daysAgo(11),
            duration: 5,
          },
        ],
      },
      {
        id: 'hl-2',
        title: 'Behind Scenes',
        coverUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-hl2/200/200`,
        items: [
          {
            id: 'hl-2-a',
            type: 'image',
            mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-hl2a/720/1280`,
            thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-hl2a/720/1280`,
            takenAt: daysAgo(25),
            duration: 5,
          },
        ],
      },
      {
        id: 'hl-3',
        title: 'Gear',
        coverUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-hl3/200/200`,
        items: [
          {
            id: 'hl-3-a',
            type: 'image',
            mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-hl3a/720/1280`,
            thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-hl3a/720/1280`,
            takenAt: daysAgo(40),
            duration: 5,
          },
        ],
      },
    ],
    posts: [
      {
        id: 'post-1',
        shortcode: 'DemoPost1',
        type: 'carousel',
        thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p1a/800/800`,
        mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p1a/800/800`,
        carouselItems: [
          {
            type: 'image',
            mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p1a/1080/1080`,
            thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p1a/1080/1080`,
          },
          {
            type: 'image',
            mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p1b/1080/1080`,
            thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p1b/1080/1080`,
          },
          {
            type: 'image',
            mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p1c/1080/1080`,
            thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p1c/1080/1080`,
          },
        ],
        caption: `Golden hour frames from @${username} ✨ Swipe through the carousel! #photography #visuals`,
        likesCount: 4820,
        commentsCount: 142,
        takenAt: daysAgo(1),
        isReel: false,
      },
      {
        id: 'post-2',
        shortcode: 'DemoReel2',
        type: 'video',
        thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p2/800/1000`,
        mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        carouselItems: [],
        caption: `Quick reel clip from the latest shoot 🎬 #reels #${username}`,
        likesCount: 12940,
        commentsCount: 389,
        takenAt: daysAgo(3),
        isReel: true,
      },
      {
        id: 'post-3',
        shortcode: 'DemoPost3',
        type: 'image',
        thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p3/800/800`,
        mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p3/1080/1080`,
        carouselItems: [],
        caption: 'Minimal mornings and quiet light. ☕️',
        likesCount: 3150,
        commentsCount: 74,
        takenAt: daysAgo(5),
        isReel: false,
      },
      {
        id: 'post-4',
        shortcode: 'DemoPost4',
        type: 'image',
        thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p4/800/800`,
        mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p4/1080/1080`,
        carouselItems: [],
        caption: 'City lines after rain 🌧️',
        likesCount: 6410,
        commentsCount: 205,
        takenAt: daysAgo(8),
        isReel: false,
      },
      {
        id: 'post-5',
        shortcode: 'DemoReel5',
        type: 'video',
        thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p5/800/1000`,
        mediaUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
        carouselItems: [],
        caption: 'Weekend escape reel 🏔️',
        likesCount: 9830,
        commentsCount: 267,
        takenAt: daysAgo(11),
        isReel: true,
      },
      {
        id: 'post-6',
        shortcode: 'DemoPost6',
        type: 'carousel',
        thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p6a/800/800`,
        mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p6a/800/800`,
        carouselItems: [
          {
            type: 'image',
            mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p6a/1080/1080`,
            thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p6a/1080/1080`,
          },
          {
            type: 'image',
            mediaUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p6b/1080/1080`,
            thumbnailUrl: `https://picsum.photos/seed/${encodeURIComponent(username)}-p6b/1080/1080`,
          },
        ],
        caption: 'Two perspectives, same afternoon.',
        likesCount: 2790,
        commentsCount: 61,
        takenAt: daysAgo(15),
        isReel: false,
      },
    ],
  };
}

async function fetchInstagramProfile(rawUsername, customSessionId) {
  const username = normalizeUsername(rawUsername);
  if (!username) {
    throw new Error('Please enter a valid Instagram username or profile URL.');
  }

  const sessionId = (customSessionId || process.env.IG_SESSION_ID || '').trim();
  const headers = buildHeaders(sessionId);

  try {
    const profileJson = await fetchJson(
      `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`,
      headers
    );

    const user = profileJson?.data?.user;
    if (!user) {
      return generateDemoData(
        username,
        `User "@${username}" was not returned by Instagram. Showing Demo preview.`
      );
    }

    const posts = (user.edge_owner_to_timeline_media?.edges || []).map(({ node }) =>
      mapGraphNode(node)
    );

    let stories = [];
    let highlights = [];
    let notice = null;

    if (sessionId && user.id) {
      // Fetch live stories
      try {
        const storyJson = await fetchJson(
          `https://www.instagram.com/api/v1/feed/user/${user.id}/story/`,
          headers
        );
        const items = storyJson?.reel?.items || [];
        stories = items.map(mapStoryItem).filter((s) => s.mediaUrl);
      } catch {
        // Stories may be empty or expired
      }

      // Fetch highlights tray
      try {
        const hlJson = await fetchJson(
          `https://www.instagram.com/api/v1/highlights/${user.id}/highlights_tray/`,
          headers
        );
        const tray = hlJson?.tray || [];
        highlights = tray.slice(0, 10).map((hl) => ({
          id: hl.id,
          title: hl.title || 'Highlight',
          coverUrl: hl.cover_media?.cropped_image_version?.url || '',
          items: [],
        }));
      } catch {
        // Highlights optional
      }
    } else {
      notice =
        'Live profile & posts loaded! To also view active Stories & Highlights, add your Instagram sessionid cookie in Settings.';
    }

    return {
      mode: 'live',
      notice,
      profile: {
        id: String(user.id),
        username: user.username,
        fullName: user.full_name || user.username,
        bio: user.biography || '',
        externalUrl: user.external_url || '',
        avatarUrl: user.profile_pic_url_hd || user.profile_pic_url,
        isVerified: Boolean(user.is_verified),
        isPrivate: Boolean(user.is_private),
        followersCount: user.edge_followed_by?.count ?? 0,
        followingCount: user.edge_follow?.count ?? 0,
        postsCount: user.edge_owner_to_timeline_media?.count ?? posts.length,
      },
      stories,
      highlights,
      posts,
    };
  } catch (err) {
    // If anonymous API returned 404/401, try public OpenGraph metadata so real avatar & stats load
    if (!sessionId) {
      try {
        const publicProfile = await fetchPublicProfileMeta(username);
        return {
          mode: 'partial',
          notice:
            'Live profile picture & stats loaded! Instagram requires a sessionid cookie to load Stories, Highlights & Posts grid — click Configure Session to add yours.',
          profile: publicProfile,
          stories: [],
          highlights: [],
          posts: [],
        };
      } catch {
        // Fall through to demo data if public fetch also fails
      }
    }

    const reason = sessionId
      ? `Instagram rejected the request (${err.message}). Your sessionid may be expired or rate-limited. Showing Demo preview.`
      : `Instagram blocked anonymous fetching (${err.message}). Showing Demo preview — add your Instagram sessionid cookie in Settings to load live Stories & Posts.`;

    return generateDemoData(username, reason);
  }
}

async function fetchHighlightItems(highlightId, customSessionId) {
  const sessionId = (customSessionId || process.env.IG_SESSION_ID || '').trim();
  if (!sessionId) {
    return [];
  }
  const headers = buildHeaders(sessionId);
  const data = await fetchJson(
    `https://www.instagram.com/api/v1/feed/reels_media/?reel_ids=${encodeURIComponent(highlightId)}`,
    headers
  );
  const reel = data?.reels?.[highlightId] || data?.reels_media?.[0];
  return (reel?.items || []).map(mapStoryItem).filter((s) => s.mediaUrl);
}

module.exports = {
  normalizeUsername,
  fetchInstagramProfile,
  fetchHighlightItems,
};
