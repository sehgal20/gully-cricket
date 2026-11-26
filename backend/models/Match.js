const { randomBytes } = require('node:crypto');
const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema(
  {
    title: { type: String, default: '' },
    host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tournament: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament', default: null },

    teamA: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    teamB: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },

    // Match config
    overs: { type: Number, required: true },
    venue: { type: String, default: '' },
    scheduledAt: { type: Date },

    // Toss
    toss: {
      winner: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
      choice: { type: String, enum: ['bat', 'bowl', ''], default: '' },
      calledBy: { type: String, enum: ['heads', 'tails', ''], default: '' },
      result: { type: String, enum: ['heads', 'tails', ''], default: '' },
    },

    // Teams batting order
    battingFirst: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    bowlingFirst: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },

    status: {
      type: String,
      enum: ['upcoming', 'toss', 'live', 'innings_break', 'completed', 'abandoned'],
      default: 'upcoming',
    },

    currentInnings: { type: Number, default: 1 }, // 1 or 2

    result: {
      winner: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
      description: { type: String, default: '' }, // e.g. "Team A won by 5 wickets"
    },

    shareCode: { type: String, unique: true }, // short code for public URL
  },
  { timestamps: true }
);

// Auto-generate shareCode
matchSchema.pre('save', function (next) {
  if (!this.shareCode) {
    this.shareCode = randomBytes(9).toString('hex').toUpperCase();
  }
  next();
});

module.exports = mongoose.model('Match', matchSchema);
