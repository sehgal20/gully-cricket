const express = require('express');
const router = express.Router();
const matchMutation = require('../middleware/matchMutation');
const { createMatch, attachTeam, getMyMatches, getDemoMatch, getMatchByShareCode, getMatch, recordToss, startMatch } = require('../controllers/matchController');
const { protect, hostOnly } = require('../middleware/authMiddleware');

router.post('/', protect, hostOnly, createMatch);
router.patch('/:id/teams', protect, hostOnly, matchMutation(attachTeam));
router.get('/my', protect, getMyMatches);
router.get('/demo', getDemoMatch); // public spectator demo card
router.get('/live/:shareCode', getMatchByShareCode); // public
router.get('/:id', protect, getMatch);
router.post('/:id/toss', protect, hostOnly, matchMutation(recordToss));
router.post('/:id/start', protect, hostOnly, matchMutation(startMatch));

module.exports = router;
