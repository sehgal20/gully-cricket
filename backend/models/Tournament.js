const mongoose = require('mongoose');

const tournamentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    logo: { type: String, default: '' },
    host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    teams: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Team' }],
    matches: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Match' }],
    overs: { type: Number, default: 10 },
    venue: { type: String, default: '' },
    startDate: { type: Date },
    endDate: { type: Date },
    format: {
      type: String,
      enum: ['league', 'knockout', 'league+knockout'],
      default: 'league',
    },
    status: {
      type: String,
      enum: ['upcoming', 'live', 'completed'],
      default: 'upcoming',
    },
    pointsTable: [
      {
        team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
        played: { type: Number, default: 0 },
        won: { type: Number, default: 0 },
        lost: { type: Number, default: 0 },
        tied: { type: Number, default: 0 },
        points: { type: Number, default: 0 },
        nrr: { type: Number, default: 0 },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Tournament', tournamentSchema);
