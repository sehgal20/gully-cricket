const Team = require('../models/Team');
const User = require('../models/User');

// POST /api/teams
const createTeam = async (req, res) => {
  try {
    const { name, shortName } = req.body;
    const players = typeof req.body.players === 'string'
      ? JSON.parse(req.body.players)
      : req.body.players;    // players = [{phone, jerseyNumber, isCaptain, isWicketKeeper, guestName, guestDob}]
    const enrichedPlayers = await Promise.all(
      (players || []).map(async (p) => {
        const user = await User.findOne({ phone: p.phone });
        return {
          user: user?._id || null,
          phone: p.phone,
          guestName: user ? '' : p.guestName || '',
          guestDob: user ? null : p.guestDob || null,
          guestPhoto: p.guestPhoto || '',
          jerseyNumber: p.jerseyNumber,
          isCaptain: p.isCaptain || false,
          isWicketKeeper: p.isWicketKeeper || false,
        };
      })
    );

    const team = await Team.create({
      name,
      shortName,
      owner: req.user._id,
      logo: req.file ? `/uploads/photos/${req.file.filename}` : '',
      players: enrichedPlayers,
    });

    res.status(201).json(team);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getMyTeams = async (req, res) => {
  try {
    const teams = await Team.find({ owner: req.user._id })
      .populate('players.user', 'name profilePhoto stats');
    res.json(teams);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('players.user', 'name profilePhoto phone stats');
    if (!team) return res.status(404).json({ message: 'Team not found' });
    res.json(team);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { createTeam, getMyTeams, getTeam };
