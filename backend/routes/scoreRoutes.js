const express = require('express');
const router = express.Router();
const matchMutation = require('../middleware/matchMutation');
const { recordBall, startSecondInnings, getBallLog } = require('../controllers/scoreController');
const { protect, hostOnly } = require('../middleware/authMiddleware');

router.post('/ball', protect, hostOnly, matchMutation(recordBall));
router.post('/innings2', protect, hostOnly, matchMutation(startSecondInnings));
router.get('/balls/:inningsId', getBallLog); // public for live view

module.exports = router;
