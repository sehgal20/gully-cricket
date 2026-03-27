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
      newBowlerPhone,  // if over complete, who bowls next
      rotatestrike,    // explicit strike rotation override
    } = req.body;

    const match = await Match.findById(matchId);
    const innings = await Innings.findById(inningsId);
    if (!match || !innings) return res.status(404).json({ message: 'Not found' });

    const isExtra = ['wide', 'noball'].includes(type);
    const isLegalBall = !['wide'].includes(type); // noball counts as legal for over? No — noball does NOT count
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
    const resolvePlayer = async (phone) => {
      if (!phone) return { user: null, phone: '' };
      const u = await User.findOne({ phone });
      return { user: u?._id || null, phone };
    };

    const batsmanRef = await resolvePlayer(innings.currentBatsmen.onStrike);
    const bowlerRef = await resolvePlayer(innings.currentBowler);
    const dismissedRef = await resolvePlayer(dismissedPlayerPhone);
    const fielderRef = await resolvePlayer(fielderPhone);

    // Create ball record
    const ball = await Ball.create({
      match: matchId,
      innings: inningsId,
      inningsNumber: innings.inningsNumber,
      overNumber: innings.totalOvers,
      ballNumber: innings.totalBalls % 6 + 1,
      ballSequence: innings.totalBalls,
      batsman: batsmanRef.user,
      batsmanPhone: batsmanRef.phone,
      bowler: bowlerRef.user,
      bowlerPhone: bowlerRef.phone,
      type,
      runs: runs || 0,
      extraRuns,
      totalRuns,
      isWicket: isWicket || false,
      wicketType: wicketType || '',
      dismissedPlayer: dismissedRef.user,
      dismissedPlayerPhone: dismissedRef.phone,
      fielder: fielderRef.user,
      isFour,
      isSix,
      commentary: commentaryText,
    });

    // ---- Update Innings ----
    innings.totalRuns += totalRuns;
    if (isWicket) innings.totalWickets += 1;
    if (type === 'wide') innings.extras.wides += 1;
    if (type === 'noball') innings.extras.noBalls += 1;
    if (type === 'bye') innings.extras.byes += (runs || 0);
    if (type === 'legbye') innings.extras.legByes += (runs || 0);

    // Update batting
    const batIdx = innings.batting.findIndex((b) => b.phone === batsmanRef.phone);
    if (batIdx >= 0 && type !== 'wide') {
      innings.batting[batIdx].runs += runs || 0;
      innings.batting[batIdx].balls += countsBall ? 1 : 0;
      if (isFour) innings.batting[batIdx].fours += 1;
      if (isSix) innings.batting[batIdx].sixes += 1;
      if (isWicket) innings.batting[batIdx].isOut = true;
    }

    // Update bowling
    const bowlIdx = innings.bowling.findIndex((b) => b.phone === bowlerRef.phone);
    if (bowlIdx >= 0) {
      innings.bowling[bowlIdx].runs += totalRuns;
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
    if (ballsInOver === 0 && innings.totalBalls > 0) {
      innings.totalOvers += 1;
      // Maiden check
      const currentOverBalls = await Ball.find({
        innings: inningsId,
        overNumber: innings.totalOvers - 1,
      });
      const overRuns = currentOverBalls.reduce((s, b) => s + b.totalRuns, 0);
      if (overRuns === 0 && bowlIdx >= 0) innings.bowling[bowlIdx].maidens += 1;
      if (innings.bowling[bowlIdx]) innings.bowling[bowlIdx].overs += 1;
    }

    // Strike rotation
    const shouldRotate =
      rotatestrike !== undefined
        ? rotatestrike
        : runs % 2 !== 0 && !isExtra;
    if (shouldRotate && !isWicket) {
      const temp = innings.currentBatsmen.onStrike;
      innings.currentBatsmen.onStrike = innings.currentBatsmen.nonStrike;
      innings.currentBatsmen.nonStrike = temp;
    }

    // Wicket — new batsman comes in
    if (isWicket && newBatsmanPhone) {
      innings.currentBatsmen.onStrike = newBatsmanPhone;
      const exists = innings.batting.find((b) => b.phone === newBatsmanPhone);
      if (!exists) {
        const u = await User.findOne({ phone: newBatsmanPhone });
        innings.batting.push({
          user: u?._id || null,
          guestName: u ? '' : newBatsmanPhone,
          phone: newBatsmanPhone,
          battingOrder: innings.batting.length + 1,
        });
      }
    }

    // New over — new bowler
    if (ballsInOver === 0 && innings.totalBalls > 0 && newBowlerPhone) {
      innings.currentBowler = newBowlerPhone;
      const exists = innings.bowling.find((b) => b.phone === newBowlerPhone);
      if (!exists) {
        const u = await User.findOne({ phone: newBowlerPhone });
        innings.bowling.push({ user: u?._id || null, phone: newBowlerPhone });
      }
      // rotate strike at end of over
      const temp = innings.currentBatsmen.onStrike;
      innings.currentBatsmen.onStrike = innings.currentBatsmen.nonStrike;
      innings.currentBatsmen.nonStrike = temp;
    }

    // Check innings end
    const maxOvers = match.overs;
    const inningsOver =
      innings.totalWickets >= 10 ||
      innings.totalOvers >= maxOvers ||
      (innings.inningsNumber === 2 && innings.target && innings.totalRuns >= innings.target);

    if (inningsOver) {
      innings.isCompleted = true;
      if (innings.inningsNumber === 1) {
        match.status = 'innings_break';
        match.currentInnings = 2;
      } else {
        match.status = 'completed';
        // Determine result
        const inn1 = await Innings.findOne({ match: matchId, inningsNumber: 1 });
        if (innings.totalRuns > inn1.totalRuns) {
          const wicketsLeft = 10 - innings.totalWickets;
          match.result = {
            winner: innings.battingTeam,
            description: `${(await Team.findById(innings.battingTeam)).name} won by ${wicketsLeft} wicket${wicketsLeft !== 1 ? 's' : ''}`,
          };
        } else if (inn1.totalRuns > innings.totalRuns) {
          const run_diff = inn1.totalRuns - innings.totalRuns;
          match.result = {
            winner: inn1.battingTeam,
            description: `${(await Team.findById(inn1.battingTeam)).name} won by ${run_diff} run${run_diff !== 1 ? 's' : ''}`,
          };
        } else {
          match.result = { winner: null, description: 'Match tied!' };
        }
        // Update career stats
        await updateCareerStats(innings, inn1);
      }
    }

    await innings.save();
    await match.save();

    const payload = { ball, innings, match };
    if (req.io) req.io.to(`match_${matchId}`).emit('ball_update', payload);

    res.json(payload);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// Start second innings
const startSecondInnings = async (req, res) => {
  try {
    const { matchId, striker, nonStriker, bowler } = req.body;
    const match = await Match.findById(matchId);
    const firstInnings = await Innings.findOne({ match: matchId, inningsNumber: 1 });
    if (!match || !firstInnings) return res.status(404).json({ message: 'Not found' });

    const target = firstInnings.totalRuns + 1;
    const battingTeam = match.bowlingFirst; // second innings batting team
    const bowlingTeam = match.battingFirst;
    const team = await Team.findById(battingTeam);

    const getRef = (phone) => {
      const p = team.players.find((pl) => pl.phone === phone);
      return { user: p?.user || null, phone };
    };

    const innings = await Innings.create({
      match: matchId,
      inningsNumber: 2,
      battingTeam,
      bowlingTeam,
      target,
      currentBatsmen: { onStrike: striker, nonStrike: nonStriker },
      currentBowler: bowler,
      batting: [
        { ...getRef(striker), battingOrder: 1 },
        { ...getRef(nonStriker), battingOrder: 2 },
      ],
      bowling: [{ user: null, phone: bowler }],
    });

    match.status = 'live';
    await match.save();

    if (req.io) req.io.to(`match_${matchId}`).emit('innings2_started', { innings, target });

    res.json({ innings, target });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Ball-by-ball log
const getBallLog = async (req, res) => {
  try {
    const balls = await Ball.find({ innings: req.params.inningsId })
      .sort({ ballSequence: 1 })
      .populate('batsman', 'name')
      .populate('bowler', 'name');
    res.json(balls);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Update player career stats after match
async function updateCareerStats(innings2, innings1) {
  try {
    const allInnings = [innings1, innings2];
    for (const inn of allInnings) {
      for (const bat of inn.batting) {
        if (!bat.user) continue;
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
        const u = await User.findById(bat.user);
        if (u && bat.runs > u.stats.highestScore) {
          update.$set = { 'stats.highestScore': bat.runs };
        }
        await User.findByIdAndUpdate(bat.user, update);
      }
      for (const bowl of inn.bowling) {
        if (!bowl.user) continue;
        await User.findByIdAndUpdate(bowl.user, {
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
    const phones = new Set([
      ...innings1.batting.map((b) => b.phone),
      ...innings2.batting.map((b) => b.phone),
    ]);
    for (const phone of phones) {
      await User.findOneAndUpdate({ phone }, { $inc: { 'stats.matches': 1 } });
    }
  } catch (e) {
    console.error('Career stats update failed:', e.message);
  }
}

module.exports = { recordBall, startSecondInnings, getBallLog };
