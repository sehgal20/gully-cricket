const express = require('express');
const { rateLimit } = require('express-rate-limit');
const router = express.Router();
const { lookupByPhone, getPlayerProfile, searchPlayers } = require('../controllers/playerController');
const { protect, hostOnly } = require('../middleware/authMiddleware');

const lookupLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 90,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many player lookups. Try again later.' },
});

router.get('/search', protect, hostOnly, lookupLimit, searchPlayers);
router.get('/lookup/:phone', protect, hostOnly, lookupLimit, lookupByPhone);
router.get('/:id', getPlayerProfile); // public

module.exports = router;
