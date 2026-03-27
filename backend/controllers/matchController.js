const Match = require('../models/Match');
const Team = require('../models/Team');
const Innings = require('../models/Innings');

// POST /api/matches
const createMatch = async (req, res) => {
  try {
    const { title, teamA, teamB, overs, venue, scheduledAt, tournament } = req.body;
    const match = await Match.create({
      title,
      host: req.user._id,
      teamA,
      teamB,
      overs,
      venue,
      scheduledAt,
      tournament: tournament || null,
    });
    const populated = await match.populate(['teamA', 'teamB']);
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/matches  — list matches for host
const getMyMatches = async (req, res) => {
  try {
    const matches = await Match.find({ host: req.user._id })
      .populate('teamA teamB', 'name shortName logo')
      .sort({ createdAt: -1 });
    res.json(matches);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/matches/live/:shareCode  — public scorecard
const getMatchByShareCode = async (req, res) => {
  try {
    const match = await Match.findOne({ shareCode: req.params.shareCode })
      .populate('teamA teamB', 'name shortName logo players')
      .populate('toss.winner', 'name')
      .populate('battingFirst bowlingFirst', 'name shortName');
    if (!match) return res.status(404).json({ message: 'Match not found' });

    const innings = await Innings.find({ match: match._id })
      .populate('batting.player', 'name profilePhoto')
      .populate('bowling.player', 'name profilePhoto');

    res.json({ match, innings });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/matches/:id
const getMatch = async (req, res) => {
  try {
    // Step 1: fetch match with full teamA and teamB (includes players array)
    const match = await Match.findById(req.params.id)
      .populate('teamA')
      .populate('teamB');

    if (!match) return res.status(404).json({ message: 'Match not found' });

    // Step 2: manually resolve battingFirst/bowlingFirst as team objects
    // We use the already-populated teamA/teamB so no extra DB call needed
    const battingFirstId = String(match.battingFirst || '');
    const teamAId = String(match.teamA?._id || '');
    const teamBId = String(match.teamB?._id || '');

    const resolved = {
      ...match.toObject(),
      battingFirst: battingFirstId === teamAId ? match.teamA.toObject()
                  : battingFirstId === teamBId ? match.teamB.toObject()
                  : null,
      bowlingFirst: battingFirstId === teamAId ? match.teamB.toObject()
                  : battingFirstId === teamBId ? match.teamA.toObject()
                  : null,
    };

    const innings = await Innings.find({ match: match._id });
    res.json({ match: resolved, innings });
  } catch (err) {
    console.error('getMatch error:', err);
    res.status(500).json({ message: err.message });
  }
};

// POST /api/matches/:id/toss
const recordToss = async (req, res) => {
  try {
    const { calledBy, tossWinnerTeamId, choice } = req.body;
    const result = Math.random() < 0.5 ? 'heads' : 'tails';
    const tossWon = calledBy === result;

    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ message: 'Match not found' });

    const winnerId = tossWon
      ? tossWinnerTeamId
      : String(match.teamA) === String(tossWinnerTeamId)
        ? match.teamB
        : match.teamA;

    match.toss = { winner: winnerId, calledBy, result, choice };
    match.battingFirst = choice === 'bat' ? winnerId : (String(match.teamA) === String(winnerId) ? match.teamB : match.teamA);
    match.bowlingFirst = String(match.battingFirst) === String(match.teamA) ? match.teamB : match.teamA;
    match.status = 'toss';
    await match.save();

    res.json({ match, tossResult: result, tossWon });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/matches/:id/start
const startMatch = async (req, res) => {
  try {
    const { striker, nonStriker, bowler } = req.body;
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ message: 'Match not found' });

    const battingTeam = await Team.findById(match.battingFirst);
    const bowlingTeam = await Team.findById(match.bowlingFirst);

    const getPlayerRef = (phone, team) => {
      const p = team.players.find((pl) => pl.phone === phone);
      return { user: p?.user || null, guestName: p?.guestName || '', phone };
    };

    const innings = await Innings.create({
      match: match._id,
      inningsNumber: 1,
      battingTeam: match.battingFirst,
      bowlingTeam: match.bowlingFirst,
      currentBatsmen: { onStrike: striker, nonStrike: nonStriker },
      currentBowler: bowler,
      batting: [
        { ...getPlayerRef(striker, battingTeam), battingOrder: 1 },
        { ...getPlayerRef(nonStriker, battingTeam), battingOrder: 2 },
      ],
      bowling: [{ ...getPlayerRef(bowler, bowlingTeam) }],
    });

    match.status = 'live';
    await match.save();

    if (req.io) req.io.to(`match_${match._id}`).emit('match_started', { match, innings });

    res.json({ match, innings });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { createMatch, getMyMatches, getMatchByShareCode, getMatch, recordToss, startMatch };