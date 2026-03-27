const express = require('express');
const router = express.Router();
const { lookupByPhone, getPlayerProfile, searchPlayers } = require('../controllers/playerController');
const { protect } = require('../middleware/authMiddleware');

router.get('/search', protect, searchPlayers);
router.get('/lookup/:phone', protect, lookupByPhone);
router.get('/:id', getPlayerProfile); // public

module.exports = router;
