const { fetchHighlightItems } = require('../../server/instagram');

module.exports = async (req, res) => {
  try {
    const id = req.query.id || '';
    const sessionId = req.headers['x-ig-session'] || '';
    const items = await fetchHighlightItems(id, sessionId);
    res.status(200).json({ items });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to fetch highlight' });
  }
};
