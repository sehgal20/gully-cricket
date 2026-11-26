const User = require('../models/User');

// GET /api/leaderboard/batting
const getBattingLeaderboard = async (req, res) => {
  try {
    const players = await User.find({ 'stats.innings': { $gt: 0 } })
      .select('name profilePhoto stats')
      .sort({ 'stats.runs': -1 })
      .limit(50);
    res.json(players);
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

// GET /api/leaderboard/bowling
const getBowlingLeaderboard = async (req, res) => {
  try {
    const players = await User.find({ 'stats.wickets': { $gt: 0 } })
      .select('name profilePhoto stats')
      .sort({ 'stats.wickets': -1 })
      .limit(50);
    res.json(players);
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

// GET /api/leaderboard/sixhitters
const getSixHitters = async (req, res) => {
  try {
    const players = await User.find({ 'stats.sixes': { $gt: 0 } })
      .select('name profilePhoto stats')
      .sort({ 'stats.sixes': -1 })
      .limit(50);
    res.json(players);
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

module.exports = { getBattingLeaderboard, getBowlingLeaderboard, getSixHitters };
