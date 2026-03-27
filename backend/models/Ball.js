const mongoose = require('mongoose');

const ballSchema = new mongoose.Schema(
  {
    match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', required: true },
    innings: { type: mongoose.Schema.Types.ObjectId, ref: 'Innings', required: true },
    inningsNumber: { type: Number, required: true },

    overNumber: { type: Number, required: true },   // 0-indexed
    ballNumber: { type: Number, required: true },   // 1-6 (legal balls)
    ballSequence: { type: Number, required: true }, // absolute ball count incl extras

    batsman: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    batsmanPhone: { type: String },
    bowler: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    bowlerPhone: { type: String },

    // Outcome
    type: {
      type: String,
      enum: ['normal', 'wide', 'noball', 'bye', 'legbye'],
      default: 'normal',
    },
    runs: { type: Number, default: 0 },         // runs scored off bat
    extraRuns: { type: Number, default: 1 },    // extra runs (wide=1, noball=1)
    totalRuns: { type: Number, default: 0 },    // runs + extras

    isWicket: { type: Boolean, default: false },
    wicketType: {
      type: String,
      enum: ['bowled', 'caught', 'lbw', 'runout', 'stumped', 'hitwicket', ''],
      default: '',
    },
    dismissedPlayer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    dismissedPlayerPhone: { type: String, default: '' },
    fielder: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    isFour: { type: Boolean, default: false },
    isSix: { type: Boolean, default: false },

    commentary: { type: String, default: '' }, // auto-generated e.g. "Ram hits a SIX!"
  },
  { timestamps: true }
);

module.exports = mongoose.model('Ball', ballSchema);
