const express = require('express');
const router = express.Router();
const { createTournament, getTournaments, getTournament, updatePointsTable } = require('../controllers/tournamentController');
const { protect, hostOnly } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.post('/', protect, hostOnly, upload.single('logo'), createTournament);
router.get('/', getTournaments); // public
router.get('/:id', getTournament); // public
router.patch('/:id/points', protect, hostOnly, updatePointsTable);

module.exports = router;
