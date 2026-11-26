const { randomInt } = require('node:crypto');
const { demoEnabled } = require('../config/demo');
const { getOpeners } = require('./openers');
const { ownsResource } = require('../middleware/authMiddleware');
const Tournament = require('../models/Tournament');
const Match = require('../models/Match');
const Team = require('../models/Team');
const Ball = require('../models/Ball');
const Innings = require('../models/Innings');
const DEMO_MATCH_TITLE = 'Demo Match — Gully Warriors vs Street Strikers';

// POST /api/matches
const createMatch = async (req, res) => {
  try {
    const { title, teamA, teamB, overs, venue, scheduledAt, tournament } = req.body;
    const owner = req.user.role === 'admin' ? {} : { owner: req.user._id };
    if (!teamA || !teamB || teamA === teamB ||
        !Number.isInteger(overs) || overs < 1 || overs > 100 ||
        await Team.countDocuments({ _id: { $in: [teamA, teamB] }, ...owner }) !== 2)
      return res.status(400).json({ message: 'Choose two valid teams and between 1 and 100 overs' });
    if (tournament && !await Tournament.exists({
      _id: tournament, ...(req.user.role === 'admin' ? {} : { host: req.user._id }),
    })) return res.status(400).json({ message: 'Invalid tournament' });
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
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

// PATCH /api/matches/:id/teams — attach each saved roster to its match slot
const attachTeam = async (req, res) => {
  try {
    const { teamId, slot } = req.body;
    if (!['teamA', 'teamB'].includes(slot))
      return res.status(400).json({ message: 'Team slot must be teamA or teamB' });

    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ message: 'Match not found' });
    if (!ownsResource(req.user, match.host)) return res.status(403).json({ message: 'Match access denied' });

    if (!['upcoming', 'toss'].includes(match.status) || match.toss.winner)
      return res.status(409).json({ message: 'Teams cannot change after the toss' });
    if (String(match[slot === 'teamA' ? 'teamB' : 'teamA']) === teamId)
      return res.status(400).json({ message: 'Choose a different team' });
    const team = await Team.findOne({
      _id: teamId, ...(req.user.role === 'admin' ? {} : { owner: req.user._id }),
    });
    if (!team) return res.status(404).json({ message: 'Team not found for this host' });

    match[slot] = team._id;
    await match.save();
    res.json({ matchId: match._id, slot, team });
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

// GET /api/matches  — list matches for host
const getMyMatches = async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { host: req.user._id };
    const matches = await Match.find(filter)
      .populate('teamA teamB', 'name shortName logo')
      .sort({ createdAt: -1 });
    res.json(matches);
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

// GET /api/matches/demo — public link for the seeded spectator demo
const getDemoMatch = async (_req, res) => {
  if (!demoEnabled())
    return res.status(404).json({ message: 'Demo match unavailable' });
  try {
    const match = await Match.findOne({ title: DEMO_MATCH_TITLE })
      .populate('teamA teamB', 'name shortName logo');
    if (!match) return res.status(404).json({ message: 'Demo match not found. Run npm run seed:demo in backend.' });
    res.json({
      _id: match._id,
      title: match.title,
      shareCode: match.shareCode,
      status: match.status,
      overs: match.overs,
      venue: match.venue,
      teamA: match.teamA,
      teamB: match.teamB,
    });
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

// GET /api/matches/live/:shareCode  — public scorecard
const getMatchByShareCode = async (req, res) => {
  try {
    const match = await Match.findOne({ shareCode: req.params.shareCode })
      .select('-host')
      .populate('teamA teamB', 'name shortName logo');
    if (!match) return res.status(404).json({ message: 'Match not found' });

    const innings = await Innings.find({ match: match._id }).sort('inningsNumber')
      .populate('batting.player bowling.player', 'name profilePhoto').lean();
    const publicInnings = innings.map(({ currentBatsmen, currentBowler, batting, bowling, ...score }) => ({
      ...score,
      batting: batting.map(({ phone, ...entry }) => ({
        ...entry, isOnStrike: phone === currentBatsmen?.onStrike,
      })),
      bowling: bowling.map(({ phone, ...entry }) => ({
        ...entry, isCurrentBowler: phone === currentBowler,
      })),
    }));
    res.json({ match, innings: publicInnings });
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

// GET /api/matches/:id
const getMatch = async (req, res) => {
  try {
    // Step 1: fetch match with full teamA and teamB (includes players array)
    const match = await Match.findById(req.params.id)
      .populate({ path: 'teamA', populate: { path: 'players.user', select: 'name phone' } })
      .populate({ path: 'teamB', populate: { path: 'players.user', select: 'name phone' } });

    if (!match) return res.status(404).json({ message: 'Match not found' });
    if (!ownsResource(req.user, match.host)) return res.status(403).json({ message: 'Match access denied' });

    // Step 2: manually resolve battingFirst/bowlingFirst as team objects
    // We use the already-populated teamA/teamB so no extra DB call needed
    const battingFirstId = String(match.battingFirst || '');
    const teamAId = String(match.teamA?._id || '');
    const teamBId = String(match.teamB?._id || '');

    const resolved = {
      ...match.toObject(),
      battingFirst: battingFirstId && battingFirstId === teamAId ? match.teamA?.toObject() ?? null
                  : battingFirstId && battingFirstId === teamBId ? match.teamB?.toObject() ?? null
                  : null,
      bowlingFirst: battingFirstId && battingFirstId === teamAId ? match.teamB?.toObject() ?? null
                  : battingFirstId && battingFirstId === teamBId ? match.teamA?.toObject() ?? null
                  : null,
    };

    const innings = await Innings.find({ match: match._id }).sort('inningsNumber');
    const current = innings.find((entry) => !entry.isCompleted);
    const lastBall = current && await Ball.findOne({ innings: current._id }).sort({ _id: -1 })
      .select('bowlerPhone overNumber');
    const needsBowler = Boolean(current && current.totalBalls > 0 && current.totalBalls % 6 === 0 &&
      lastBall?.overNumber < current.totalOvers && lastBall.bowlerPhone === current.currentBowler);
    res.json({ match: resolved, innings, needsBowler });
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

// POST /api/matches/:id/toss
const recordToss = async (req, res) => {
  try {
    const { calledBy, choice, result: suppliedResult } = req.body;
    const flipping = choice === undefined;
    if (suppliedResult !== undefined ||
        (flipping ? !['heads', 'tails'].includes(calledBy) : !['bat', 'bowl'].includes(choice)))
      return res.status(400).json({ message: 'Invalid toss details' });
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ message: 'Match not found' });
    if (!ownsResource(req.user, match.host)) return res.status(403).json({ message: 'Match access denied' });
    const state = { _id: match._id, status: { $in: ['upcoming', 'toss'] } };
    let updated;
    if (flipping) {
      const result = randomInt(2) === 0 ? 'heads' : 'tails';
      const winner = calledBy === result ? match.teamA : match.teamB;
      updated = await Match.findOneAndUpdate(
        { ...state, 'toss.winner': null },
        { $set: { status: 'toss', toss: { winner, calledBy, result, choice: '' } } },
        { new: true, runValidators: true }
      );
    } else {
      const winner = match.toss.winner;
      if (!winner) return res.status(409).json({ message: 'Flip the coin before choosing to bat or bowl' });
      const otherTeam = String(match.teamA) === String(winner) ? match.teamB : match.teamA;
      updated = await Match.findOneAndUpdate(
        { ...state, 'toss.winner': winner, 'toss.choice': '' },
        { $set: {
          'toss.choice': choice,
          battingFirst: choice === 'bat' ? winner : otherTeam,
          bowlingFirst: choice === 'bat' ? otherTeam : winner,
        } },
        { new: true, runValidators: true }
      );
    }
    if (!updated) return res.status(409).json({ message: 'The toss step has already been recorded or the match has started' });

    req.io?.to(`match_${match._id}`).emit('score_changed');
    res.json({
      match: updated,
      tossResult: updated.toss.result,
      tossWon: updated.toss.calledBy === updated.toss.result,
    });
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

// POST /api/matches/:id/start
const startMatch = async (req, res) => {
  try {
    const { striker, nonStriker, bowler } = req.body;
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ message: 'Match not found' });
    if (!ownsResource(req.user, match.host)) return res.status(403).json({ message: 'Match access denied' });

    if (match.status !== 'toss' || !match.battingFirst || !match.bowlingFirst)
      return res.status(409).json({ message: 'Record the toss before starting the match' });

    const openers = await getOpeners(match.battingFirst, match.bowlingFirst, striker, nonStriker, bowler);
    if (!openers) return res.status(400).json({ message: 'Select distinct openers and a bowler from their rosters' });

    const innings = await Innings.findOne({ match: match._id, inningsNumber: 1 }) || await Innings.create({
      match: match._id,
      inningsNumber: 1,
      battingTeam: match.battingFirst,
      bowlingTeam: match.bowlingFirst,
      currentBatsmen: { onStrike: striker, nonStrike: nonStriker },
      currentBowler: bowler,
      ...openers,
    });

    match.status = 'live';
    await match.save();

    if (req.io) req.io.to(`match_${match._id}`).emit('score_changed');

    res.json({ match, innings });
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

module.exports = { createMatch, attachTeam, getMyMatches, getDemoMatch, getMatchByShareCode, getMatch, recordToss, startMatch };
