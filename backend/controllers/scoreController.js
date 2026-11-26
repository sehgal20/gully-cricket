const { getOpeners, playerReference } = require('./openers');
const { ownsResource } = require('../middleware/authMiddleware');
const Match = require('../models/Match');
const Innings = require('../models/Innings');
const Ball = require('../models/Ball');
const User = require('../models/User');
const Team = require('../models/Team');

const COMMENTARY = {
  six: ['What a hit! SIX!', 'Massive SIX!', 'Gone into the stands! SIX!'],
  four: ['Cracking shot! FOUR!', 'Races to the boundary! FOUR!', 'Elegant drive, FOUR!'],
  wicket: ['OUT! Big wicket!', 'Timber! The stumps are shattered!', 'Gone! The crowd erupts!'],
  wide: ['Wide ball.', 'Down the leg side, wide.'],
  noball: ['No ball! Free hit coming up!'],
  dot: ['Dot ball.', 'Good delivery, no run.', 'Played and missed.'],
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// POST /api/score/ball
const recordBall = async (req, res) => {
  try {
    const {
      matchId, inningsId,
      type,        // 'normal' | 'wide' | 'noball' | 'bye' | 'legbye'
      runs,        // runs off bat
      isWicket, wicketType, dismissedPlayerPhone, fielderPhone,
      newBatsmanPhone, // if wicket, who comes in
      newBowlerPhone, expectedVersion,
      rotatestrike,    // explicit strike rotation override
      _skipBall,       // selecting the next bowler must not create a delivery
    } = req.body;

    const match = await Match.findById(matchId);
    if (!match || !ownsResource(req.user, match.host))
      return res.status(match ? 403 : 404).json({ message: 'Match unavailable' });
    if (typeof inningsId !== 'string' || !/^[a-f0-9]{24}$/i.test(inningsId))
      return res.status(400).json({ message: 'Invalid innings ID' });
    const innings = await Innings.findOne({ _id: inningsId, match: match._id });
    if (!innings) return res.status(404).json({ message: 'Innings not found' });
    if (match.status !== 'live' || innings.isCompleted || innings.inningsNumber !== match.currentInnings)
      return res.status(409).json({ message: 'This innings is not active' });
    if (expectedVersion !== undefined && expectedVersion !== (innings.__v || 0))
      return res.status(409).json({ message: 'The score changed. Refresh and retry.' });

    const lastBall = await Ball.findOne({ innings: innings._id }).sort({ _id: -1 }).select('bowlerPhone overNumber');
    const betweenOvers = innings.totalBalls > 0 && innings.totalBalls % 6 === 0 &&
      lastBall?.overNumber < innings.totalOvers && lastBall.bowlerPhone === innings.currentBowler;

    if (_skipBall) {
      if (!newBowlerPhone || !betweenOvers)
        return res.status(400).json({ message: 'A new bowler can only be selected between overs' });
      if (newBowlerPhone === innings.currentBowler)
        return res.status(400).json({ message: 'Choose a different bowler for the new over' });

      const bowlingTeam = await Team.findById(innings.bowlingTeam);
      const player = bowlingTeam?.players.find((entry) => entry.phone === newBowlerPhone);
      if (!player) return res.status(400).json({ message: 'Selected bowler is not in the bowling team roster' });

      innings.currentBowler = newBowlerPhone;
      if (!innings.bowling.some((entry) => entry.phone === newBowlerPhone)) {
        innings.bowling.push(playerReference(player));
      }
      innings.increment();
      await innings.save();
      const payload = { ball: null, innings, match };
      if (req.io) req.io.to(`match_${match._id}`).emit('score_changed');
      return res.json(payload);
    }

    if (betweenOvers) return res.status(409).json({ message: 'Choose the next bowler before recording a ball' });
    if (!['normal', 'wide', 'noball', 'bye', 'legbye'].includes(type) || !Number.isInteger(runs) || runs < 0 || runs > 36 ||
        (isWicket !== undefined && typeof isWicket !== 'boolean') ||
        (rotatestrike !== undefined && typeof rotatestrike !== 'boolean') ||
        (isWicket && !['bowled', 'caught', 'lbw', 'runout', 'stumped', 'hitwicket'].includes(wicketType)))
      return res.status(400).json({ message: 'Invalid delivery details' });
    if (isWicket && type !== 'normal')
      return res.status(400).json({ message: 'This scoring interface records wickets on regular deliveries' });
    const battingTeam = await Team.findById(innings.battingTeam);
    const maxWickets = Math.min(10, Math.max(1, (battingTeam?.players.length || 11) - 1));
    const dismissedPhone = isWicket ? dismissedPlayerPhone || innings.currentBatsmen.onStrike : '';
    let replacement;
    if (isWicket) {
      if (![innings.currentBatsmen.onStrike, innings.currentBatsmen.nonStrike].includes(dismissedPhone))
        return res.status(400).json({ message: 'Dismissed batter must be at the crease' });
      replacement = battingTeam?.players.find((player) => player.phone === newBatsmanPhone);
      const inningsWillEnd = innings.totalWickets + 1 >= maxWickets ||
        innings.totalBalls + 1 >= match.overs * 6 ||
        (innings.target && innings.totalRuns + runs >= innings.target);
      if (!inningsWillEnd && (!replacement || innings.batting.some((entry) => entry.phone === newBatsmanPhone)))
        return res.status(400).json({ message: 'Choose an unused batter from the roster' });
      if (inningsWillEnd) replacement = undefined;
    }

    const isExtra = ['wide', 'noball'].includes(type);
    const countsBall = type === 'normal' || type === 'bye' || type === 'legbye';

    const extraRuns = isExtra ? 1 : 0;
    const totalRuns = (runs || 0) + extraRuns;

    const isFour = runs === 4 && type === 'normal';
    const isSix = runs === 6 && type === 'normal';

    let commentaryText = '';
    if (isSix) commentaryText = pick(COMMENTARY.six);
    else if (isFour) commentaryText = pick(COMMENTARY.four);
    else if (isWicket) commentaryText = pick(COMMENTARY.wicket);
    else if (type === 'wide') commentaryText = pick(COMMENTARY.wide);
    else if (type === 'noball') commentaryText = pick(COMMENTARY.noball);
    else if (runs === 0) commentaryText = pick(COMMENTARY.dot);
    else commentaryText = `${runs} run${runs > 1 ? 's' : ''}.`;

    // Resolve player refs
    const resolvePlayer = (phone, entries) => ({
      user: entries.find((entry) => entry.phone === phone)?.player || null,
      phone: phone || '',
    });

    const batsmanRef = resolvePlayer(innings.currentBatsmen.onStrike, innings.batting);
    const bowlerRef = resolvePlayer(innings.currentBowler, innings.bowling);
    const dismissedRef = resolvePlayer(dismissedPhone, innings.batting);
    const fielderRef = typeof fielderPhone === 'string' && fielderPhone
      ? (await Team.findById(innings.bowlingTeam))?.players.find((entry) => entry.phone === fielderPhone)?.user
      : null;

    // Create ball record
    const ballSequence = await Ball.countDocuments({ innings: inningsId });
    const ball = await Ball.create({
      match: matchId,
      innings: inningsId,
      inningsNumber: innings.inningsNumber,
      overNumber: innings.totalOvers,
      ballNumber: innings.totalBalls % 6 + 1,
      ballSequence,
      batsman: batsmanRef.user,
      batsmanPhone: batsmanRef.phone,
      bowler: bowlerRef.user,
      bowlerPhone: bowlerRef.phone,
      type,
      runs: runs || 0,
      extraRuns,
      totalRuns,
      isWicket: isWicket || false,
      wicketType: isWicket ? wicketType : '',
      dismissedPlayer: dismissedRef.user,
      dismissedPlayerPhone: dismissedRef.phone,
      fielder: fielderRef || null,
      isFour,
      isSix,
      commentary: commentaryText,
    });

    // ---- Update Innings ----
    innings.totalRuns += totalRuns;
    if (isWicket) innings.totalWickets += 1;
    if (type === 'wide') innings.extras.wides += totalRuns;
    if (type === 'noball') innings.extras.noBalls += 1;
    if (type === 'bye') innings.extras.byes += (runs || 0);
    if (type === 'legbye') innings.extras.legByes += (runs || 0);

    // Update batting
    const batIdx = innings.batting.findIndex((b) => b.phone === batsmanRef.phone);
    if (batIdx >= 0 && type !== 'wide') {
      if (type === 'normal' || type === 'noball') innings.batting[batIdx].runs += runs;
      innings.batting[batIdx].balls += countsBall ? 1 : 0;
      if (isFour) innings.batting[batIdx].fours += 1;
      if (isSix) innings.batting[batIdx].sixes += 1;
    }

    if (isWicket) {
      const dismissed = innings.batting.find((entry) => entry.phone === dismissedPhone);
      if (dismissed) {
        dismissed.isOut = true;
        dismissed.dismissal = wicketType;
      }
    }

    // Update bowling
    const bowlIdx = innings.bowling.findIndex((b) => b.phone === bowlerRef.phone);
    if (bowlIdx >= 0) {
      if (!['bye', 'legbye'].includes(type)) innings.bowling[bowlIdx].runs += totalRuns;
      if (isWicket && !['runout'].includes(wicketType)) innings.bowling[bowlIdx].wickets += 1;
      if (type === 'wide') innings.bowling[bowlIdx].wides += 1;
      if (type === 'noball') innings.bowling[bowlIdx].noBalls += 1;
    }

    // Ball count for over tracking
    if (countsBall) {
      innings.totalBalls += 1;
      if (innings.bowling[bowlIdx]) innings.bowling[bowlIdx].balls += 1;
    }

    const ballsInOver = innings.totalBalls % 6;
    const overComplete = countsBall && ballsInOver === 0;
    if (overComplete) {
      innings.totalOvers += 1;
      // Maiden check
      const currentOverBalls = await Ball.find({
        innings: inningsId,
        overNumber: innings.totalOvers - 1,
      });
      const overRuns = currentOverBalls.reduce((s, b) => s + (['bye', 'legbye'].includes(b.type) ? 0 : b.totalRuns), 0);
      if (overRuns === 0 && bowlIdx >= 0) innings.bowling[bowlIdx].maidens += 1;
      if (innings.bowling[bowlIdx]) {
        innings.bowling[bowlIdx].overs += 1;
        innings.bowling[bowlIdx].balls = 0;
      }
    }

    // Strike rotation
    const shouldRotate =
      rotatestrike !== undefined
        ? rotatestrike
        : runs % 2 !== 0;
    if (shouldRotate && !isWicket) {
      const temp = innings.currentBatsmen.onStrike;
      innings.currentBatsmen.onStrike = innings.currentBatsmen.nonStrike;
      innings.currentBatsmen.nonStrike = temp;
    }

    if (replacement) {
      const position = dismissedPhone === innings.currentBatsmen.onStrike ? 'onStrike' : 'nonStrike';
      innings.currentBatsmen[position] = replacement.phone;
      innings.batting.push({ ...playerReference(replacement), battingOrder: innings.batting.length + 1 });
    }

    if (overComplete) {
      const { onStrike, nonStrike } = innings.currentBatsmen;
      innings.currentBatsmen.onStrike = nonStrike;
      innings.currentBatsmen.nonStrike = onStrike;
    }

    // Check innings end
    const maxOvers = match.overs;
    const inningsOver =
      innings.totalWickets >= maxWickets ||
      innings.totalOvers >= maxOvers ||
      (innings.inningsNumber === 2 && innings.target && innings.totalRuns >= innings.target);

    let firstInnings;
    if (inningsOver) {
      innings.isCompleted = true;
      if (innings.inningsNumber === 1) {
        match.status = 'innings_break';
        match.currentInnings = 2;
      } else {
        match.status = 'completed';
        // Determine result
        firstInnings = await Innings.findOne({ match: match._id, inningsNumber: 1 });
        if (innings.totalRuns > firstInnings.totalRuns) {
          const wicketsLeft = maxWickets - innings.totalWickets;
          match.result = {
            winner: innings.battingTeam,
            description: `${(await Team.findById(innings.battingTeam)).name} won by ${wicketsLeft} wicket${wicketsLeft !== 1 ? 's' : ''}`,
          };
        } else if (firstInnings.totalRuns > innings.totalRuns) {
          const run_diff = firstInnings.totalRuns - innings.totalRuns;
          match.result = {
            winner: firstInnings.battingTeam,
            description: `${(await Team.findById(firstInnings.battingTeam)).name} won by ${run_diff} run${run_diff !== 1 ? 's' : ''}`,
          };
        } else {
          match.result = { winner: null, description: 'Match tied!' };
        }
      }
    }

    innings.increment();
    await innings.save();
    if (match.isModified()) await match.save();
    if (firstInnings) await updateCareerStats(innings, firstInnings);

    const payload = { ball, innings, match };
    if (req.io) req.io.to(`match_${match._id}`).emit('score_changed');

    res.json(payload);
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

// Start second innings
const startSecondInnings = async (req, res) => {
  try {
    const { matchId, striker, nonStriker, bowler } = req.body;
    const match = await Match.findById(matchId);
    if (!match) return res.status(404).json({ message: 'Match not found' });
    if (!ownsResource(req.user, match.host)) return res.status(403).json({ message: 'Match access denied' });
    if (match.status !== 'innings_break') return res.status(409).json({ message: 'The first innings must be complete' });
    const firstInnings = await Innings.findOne({ match: matchId, inningsNumber: 1, isCompleted: true });
    if (!firstInnings) return res.status(409).json({ message: 'Completed first innings unavailable' });

    const target = firstInnings.totalRuns + 1;
    const battingTeam = firstInnings.bowlingTeam;
    const bowlingTeam = firstInnings.battingTeam;
    const openers = await getOpeners(battingTeam, bowlingTeam, striker, nonStriker, bowler);
    if (!openers) return res.status(400).json({ message: 'Select distinct openers and a bowler from their rosters' });

    const innings = await Innings.findOne({ match: match._id, inningsNumber: 2 }) || await Innings.create({
      match: match._id,
      inningsNumber: 2,
      battingTeam,
      bowlingTeam,
      target,
      currentBatsmen: { onStrike: striker, nonStrike: nonStriker },
      currentBowler: bowler,
      ...openers,
    });

    match.status = 'live';
    match.currentInnings = 2;
    await match.save();

    if (req.io) req.io.to(`match_${match._id}`).emit('score_changed');

    res.json({ innings, target });
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

// Ball-by-ball log
const getBallLog = async (req, res) => {
  try {
    const balls = await Ball.find({ innings: req.params.inningsId })
      .sort({ _id: 1 })
      .select('-batsmanPhone -bowlerPhone -dismissedPlayerPhone')
      .populate('batsman', 'name')
      .populate('bowler', 'name');
    res.json(balls);
  } catch (err) {
    if (['CastError', 'ValidationError', 'SyntaxError'].includes(err.name))
      return res.status(400).json({ message: 'Invalid request data' });
    res.status(500).json({ message: 'Request failed' });
  }
};

// Update player career stats after match
async function updateCareerStats(innings2, innings1) {
  try {
    const allInnings = [innings1, innings2];
    for (const inn of allInnings) {
      for (const bat of inn.batting) {
        if (!bat.player) continue;
        const update = {
          $inc: {
            'stats.matches': 0,
            'stats.innings': 1,
            'stats.runs': bat.runs,
            'stats.ballsFaced': bat.balls,
            'stats.fours': bat.fours,
            'stats.sixes': bat.sixes,
          },
        };
        if (!bat.isOut) update.$inc['stats.notOuts'] = 1;
        if (bat.runs >= 100) update.$inc['stats.hundreds'] = 1;
        else if (bat.runs >= 50) update.$inc['stats.fifties'] = 1;
        update.$max = { 'stats.highestScore': bat.runs };
        await User.findByIdAndUpdate(bat.player, update);
      }
      for (const bowl of inn.bowling) {
        if (!bowl.player) continue;
        await User.findByIdAndUpdate(bowl.player, {
          $inc: {
            'stats.wickets': bowl.wickets,
            'stats.runsConceded': bowl.runs,
            'stats.maidens': bowl.maidens,
            'stats.oversBowled': bowl.overs,
          },
        });
      }
    }
    // increment matches for all unique players
    const playerIds = [...new Set(allInnings.flatMap((inn) =>
      [...inn.batting, ...inn.bowling].filter((entry) => entry.player).map((entry) => String(entry.player))))];
    await User.updateMany({ _id: { $in: playerIds } }, { $inc: { 'stats.matches': 1 } });
  } catch (e) {
    console.error('Career stats update failed:', e.name);
  }
}

module.exports = { recordBall, startSecondInnings, getBallLog };
