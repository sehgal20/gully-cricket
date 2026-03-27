const mongoose = require('mongoose');

const playerEntrySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  // For unregistered players (guest)
  guestName: { type: String, default: '' },
  guestDob: { type: Date, default: null },
  guestPhoto: { type: String, default: '' },
  phone: { type: String, required: true },
  jerseyNumber: { type: Number },
  isCaptain: { type: Boolean, default: false },
  isWicketKeeper: { type: Boolean, default: false },
});

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    shortName: { type: String, trim: true, maxlength: 5 },
    logo: { type: String, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    players: [playerEntrySchema],

    // Team career stats
    stats: {
      matchesPlayed: { type: Number, default: 0 },
      won: { type: Number, default: 0 },
      lost: { type: Number, default: 0 },
      tied: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Team', teamSchema);
