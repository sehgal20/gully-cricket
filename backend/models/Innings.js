const mongoose = require('mongoose');

const battingEntrySchema = new mongoose.Schema({
  player: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  guestName: { type: String, default: '' },
  phone: { type: String },
  runs: { type: Number, default: 0 },
  balls: { type: Number, default: 0 },
  fours: { type: Number, default: 0 },
  sixes: { type: Number, default: 0 },
  isOut: { type: Boolean, default: false },
  dismissal: { type: String, default: '' }, // e.g. "c Ram b Shyam"
  strikeRate: { type: Number, default: 0 },
  battingOrder: { type: Number },
});

const bowlingEntrySchema = new mongoose.Schema({
  player: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  guestName: { type: String, default: '' },
  phone: { type: String },
  overs: { type: Number, default: 0 },
  balls: { type: Number, default: 0 }, // balls in current over
  maidens: { type: Number, default: 0 },
  runs: { type: Number, default: 0 },
  wickets: { type: Number, default: 0 },
  wides: { type: Number, default: 0 },
  noBalls: { type: Number, default: 0 },
  economy: { type: Number, default: 0 },
});

const inningsSchema = new mongoose.Schema(
  {
    match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', required: true },
    inningsNumber: { type: Number, required: true }, // 1 or 2
    battingTeam: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    bowlingTeam: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },

    totalRuns: { type: Number, default: 0 },
    totalWickets: { type: Number, default: 0 },
    totalOvers: { type: Number, default: 0 },
    totalBalls: { type: Number, default: 0 },
    extras: {
      wides: { type: Number, default: 0 },
      noBalls: { type: Number, default: 0 },
      byes: { type: Number, default: 0 },
      legByes: { type: Number, default: 0 },
    },

    currentBatsmen: {
      onStrike: { type: String, default: '' }, // phone
      nonStrike: { type: String, default: '' }, // phone
    },
    currentBowler: { type: String, default: '' }, // phone

    batting: [battingEntrySchema],
    bowling: [bowlingEntrySchema],

    isCompleted: { type: Boolean, default: false },
    target: { type: Number, default: null }, // set for 2nd innings
  },
  { timestamps: true }
);

module.exports = mongoose.model('Innings', inningsSchema);
