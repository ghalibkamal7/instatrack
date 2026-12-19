const { fetchInstagramProfile } = require('../../server/instagram');

module.exports = async (req, res) => {
  try {
    const username = req.query.username || '';
    const sessionId = req.headers['x-ig-session'] || '';
    const data = await fetchInstagramProfile(username, sessionId);
    res.status(200).json(data);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to fetch profile' });
  }
};
