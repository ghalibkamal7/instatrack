require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { fetchInstagramProfile, fetchHighlightItems } = require('./instagram');
const { handleMediaProxy } = require('./proxy');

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
app.get('/api/proxy', handleMediaProxy);

// Serve built frontend in production if dist exists
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));

app.listen(PORT, () => {
  console.log(`InstaTrack API server running on http://localhost:${PORT}`);
});
