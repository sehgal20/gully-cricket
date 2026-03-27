const express = require('express');
const router = express.Router();
const { createMatch, getMyMatches, getMatchByShareCode, getMatch, recordToss, startMatch } = require('../controllers/matchController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, createMatch);
router.get('/my', protect, getMyMatches);
router.get('/live/:shareCode', getMatchByShareCode); // public
router.get('/:id', protect, getMatch);
router.post('/:id/toss', protect, recordToss);
router.post('/:id/start', protect, startMatch);

module.exports = router;
