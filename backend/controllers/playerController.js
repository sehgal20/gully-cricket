const User = require('../models/User');
const Ball = require('../models/Ball');

// GET /api/players/lookup/:phone
// Used when host enters a phone number — returns existing player data if found
const lookupByPhone = async (req, res) => {
  try {
    const user = await User.findOne({ phone: req.params.phone }).select('-password');
    if (!user) return res.status(404).json({ message: 'Player not found', exists: false });
    res.json({ exists: true, user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/players/:id  — public profile page
const getPlayerProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'Player not found' });

    // Recent innings (last 10)
    const recentBalls = await Ball.find({ batsman: user._id })
      .sort({ createdAt: -1 })
      .populate('match', 'title scheduledAt shareCode')
      .limit(50);

    res.json({ user, recentBalls });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/players  — search players
const searchPlayers = async (req, res) => {
  try {
    const { q } = req.query;
    const regex = new RegExp(q, 'i');
    const users = await User.find({
      $or: [{ name: regex }, { phone: regex }],
    })
      .select('-password')
      .limit(10);
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { lookupByPhone, getPlayerProfile, searchPlayers };
