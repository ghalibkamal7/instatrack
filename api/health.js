module.exports = (_req, res) => {
  res.status(200).json({ ok: true, hasEnvSession: Boolean(process.env.IG_SESSION_ID) });
};
