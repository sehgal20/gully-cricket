const express = require('express');
const router = express.Router();
const { recordBall, startSecondInnings, getBallLog } = require('../controllers/scoreController');
const { protect } = require('../middleware/authMiddleware');

router.post('/ball', protect, recordBall);
router.post('/innings2', protect, startSecondInnings);
router.get('/balls/:inningsId', getBallLog); // public for live view

module.exports = router;
