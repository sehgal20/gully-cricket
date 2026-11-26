const { ownsResource } = require('../middleware/authMiddleware');
const Tournament = require('../models/Tournament');
const Team = require('../models/Team');

const createTournament = async (req, res) => {
  try {
    const { name, description, teams, overs, venue, startDate, endDate, format } = req.body;
    const teamIds = typeof teams === 'string' ? JSON.parse(teams) : teams;
    const ownerFilter = req.user.role === 'admin' ? {} : { owner: req.user._id };
    if (!Array.isArray(teamIds) || teamIds.length < 2 || new Set(teamIds).size !== teamIds.length ||
      await Team.countDocuments({ _id: { $in: teamIds }, ...ownerFilter }) !== teamIds.length)
      return res.status(400).json({ message: 'Choose valid tournament teams' });
    const tournament = await Tournament.create({
      name, description, teams: teamIds, overs, venue, startDate, endDate, format,
      host: req.user._id,
      logo: req.file ? `/uploads/photos/${req.file.filename}` : '',
      pointsTable: teamIds.map((t) => ({ team: t, played: 0, won: 0, lost: 0, tied: 0, points: 0, nrr: 0 })),
    });
    res.status(201).json(tournament);
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

const getTournaments = async (req, res) => {
  try {
    const tournaments = await Tournament.find()
      .populate('teams pointsTable.team', 'name logo')
      .sort({ createdAt: -1 });
    res.json(tournaments);
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

const getTournament = async (req, res) => {
  try {
    const t = await Tournament.findById(req.params.id)
      .populate('teams pointsTable.team', 'name logo shortName stats')
      .populate({ path: 'matches', populate: { path: 'teamA teamB', select: 'name shortName logo' } });
    if (!t) return res.status(404).json({ message: 'Tournament not found' });
    res.json(t);
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

const updatePointsTable = async (req, res) => {
  try {
    const { teamId, won, nrrDelta } = req.body;
    const t = await Tournament.findById(req.params.id);
    if (!t) return res.status(404).json({ message: 'Tournament not found' });
    if (!ownsResource(req.user, t.host)) return res.status(403).json({ message: 'Tournament access denied' });
    if ((won != null && typeof won !== 'boolean') || (nrrDelta != null && !Number.isFinite(nrrDelta)))
      return res.status(400).json({ message: 'Invalid result' });
    const entry = t.pointsTable.find((e) => String(e.team) === String(teamId));
    if (!entry) return res.status(404).json({ message: 'Team not found in tournament' });
    entry.played += 1;
    if (won === true) { entry.won += 1; entry.points += 2; }
    else if (won === false) { entry.lost += 1; }
    else { entry.tied += 1; entry.points += 1; }
    entry.nrr = Number((entry.nrr + (nrrDelta || 0)).toFixed(3));
    await t.save();
    res.json(t.pointsTable);
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

module.exports = { createTournament, getTournaments, getTournament, updatePointsTable };
