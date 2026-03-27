const express = require('express');
const router = express.Router();
const { getBattingLeaderboard, getBowlingLeaderboard, getSixHitters } = require('../controllers/leaderboardController');

router.get('/batting', getBattingLeaderboard);
router.get('/bowling', getBowlingLeaderboard);
router.get('/sixes', getSixHitters);

module.exports = router;
