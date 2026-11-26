const User = require('../models/User');
const Ball = require('../models/Ball');

// GET /api/players/lookup/:phone
// Used when host enters a phone number — returns existing player data if found
const lookupByPhone = async (req, res) => {
  try {
    const user = await User.findOne({ phone: req.params.phone }).select('name profilePhoto stats');
    if (!user) return res.status(404).json({ message: 'Player not found', exists: false });
    res.json({ exists: true, user });
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

// GET /api/players/:id  — public profile page
const getPlayerProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('name profilePhoto stats');
    if (!user) return res.status(404).json({ message: 'Player not found' });

    // Recent innings (last 10)
    const recentBalls = await Ball.find({ batsman: user._id })
      .sort({ createdAt: -1 })
      .select('-batsmanPhone -bowlerPhone -dismissedPlayerPhone')
      .populate('match', 'title scheduledAt shareCode')
      .limit(50);

    res.json({ user, recentBalls });
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

// GET /api/players  — search players
const searchPlayers = async (req, res) => {
  try {
    const { q } = req.query;
    if (typeof q !== 'string' || !q.trim() || q.length > 64) return res.json([]);
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const users = await User.find({
      name: regex,
    })
      .select('name profilePhoto stats')
      .limit(10);
    res.json(users);
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

module.exports = { lookupByPhone, getPlayerProfile, searchPlayers };
