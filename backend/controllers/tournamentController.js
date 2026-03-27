const Tournament = require('../models/Tournament');
const Match = require('../models/Match');

const createTournament = async (req, res) => {
  try {
    const { name, description, teams, overs, venue, startDate, endDate, format } = req.body;
    const tournament = await Tournament.create({
      name, description, teams, overs, venue, startDate, endDate, format,
      host: req.user._id,
      logo: req.file ? `/uploads/photos/${req.file.filename}` : '',
      pointsTable: teams.map((t) => ({ team: t, played: 0, won: 0, lost: 0, tied: 0, points: 0, nrr: 0 })),
    });
    res.status(201).json(tournament);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getTournaments = async (req, res) => {
  try {
    const tournaments = await Tournament.find()
      .populate('teams', 'name logo')
      .sort({ createdAt: -1 });
    res.json(tournaments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getTournament = async (req, res) => {
  try {
    const t = await Tournament.findById(req.params.id)
      .populate('teams', 'name logo shortName stats')
      .populate({ path: 'matches', populate: { path: 'teamA teamB', select: 'name shortName logo' } });
    if (!t) return res.status(404).json({ message: 'Tournament not found' });
    res.json(t);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const updatePointsTable = async (req, res) => {
  try {
    const { teamId, won, nrrDelta } = req.body;
    const t = await Tournament.findById(req.params.id);
    const entry = t.pointsTable.find((e) => String(e.team) === String(teamId));
    if (entry) {
      entry.played += 1;
      if (won === true) { entry.won += 1; entry.points += 2; }
      else if (won === false) { entry.lost += 1; }
      else { entry.tied += 1; entry.points += 1; }
      entry.nrr = (entry.nrr + (nrrDelta || 0)).toFixed(3) * 1;
    }
    await t.save();
    res.json(t.pointsTable);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { createTournament, getTournaments, getTournament, updatePointsTable };
