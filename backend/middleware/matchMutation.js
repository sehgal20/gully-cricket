const activeMatches = new Set();

// Serialize writes to the same match within this server process.
module.exports = (handler) => async (req, res, next) => {
  const id = req.params.id ?? req.body?.matchId;
  if (typeof id !== 'string' || !/^[a-f0-9]{24}$/i.test(id))
    return res.status(400).json({ message: 'Invalid match ID' });
  const key = id.toLowerCase();
  if (activeMatches.has(key)) return res.status(409).json({ message: 'Match is being updated. Refresh and retry.' });
  activeMatches.add(key);
  try {
    await handler(req, res, next);
  } finally {
    activeMatches.delete(key);
  }
};
