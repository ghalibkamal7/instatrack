require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { Readable } = require('stream');
const { fetchInstagramProfile, fetchHighlightItems } = require('./instagram');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, hasEnvSession: Boolean(process.env.IG_SESSION_ID) });
});

// Fetch profile, stories, highlights, and posts for a handle
app.get('/api/profile/:username', async (req, res) => {
  try {
    const sessionId = req.headers['x-ig-session'] || '';
    const data = await fetchInstagramProfile(req.params.username, sessionId);
    res.json(data);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to fetch profile' });
  }
});

// Lazy-load items for a specific highlight reel
app.get('/api/highlight/:id', async (req, res) => {
  try {
    const sessionId = req.headers['x-ig-session'] || '';
    const items = await fetchHighlightItems(req.params.id, sessionId);
    res.json({ items });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to fetch highlight' });
  }
});

// Media proxy to bypass Instagram CDN Cross-Origin-Resource-Policy restrictions
app.get('/api/proxy', async (req, res) => {
  const targetUrl = req.query.url;
  if (!targetUrl || typeof targetUrl !== 'string') {
    return res.status(400).send('Missing url');
  }

  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return res.status(400).send('Invalid url');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return res.status(400).send('Unsupported protocol');
  }

  try {
    const upstreamHeaders = {
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      Referer: 'https://www.instagram.com/',
    };
    if (req.headers.range) {
      upstreamHeaders.Range = req.headers.range;
    }

    const upstream = await fetch(targetUrl, { headers: upstreamHeaders });
    if (!upstream.ok && upstream.status !== 206) {
      return res.status(upstream.status).send('Upstream media error');
    }

    const contentType = upstream.headers.get('content-type');
    if (contentType) res.setHeader('Content-Type', contentType);
    const contentLength = upstream.headers.get('content-length');
    if (contentLength) res.setHeader('Content-Length', contentLength);
    const contentRange = upstream.headers.get('content-range');
    if (contentRange) res.setHeader('Content-Range', contentRange);

    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    if (req.query.download === '1') {
      res.setHeader('Content-Disposition', 'attachment');
    }

    res.status(upstream.status);
    if (upstream.body) {
      Readable.fromWeb(upstream.body).pipe(res);
    } else {
      res.end();
    }
  } catch (err) {
    res.status(502).send('Proxy fetch failed');
  }
});

// Serve built frontend in production if dist exists
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));

app.listen(PORT, () => {
  console.log(`InstaTrack API server running on http://localhost:${PORT}`);
});
