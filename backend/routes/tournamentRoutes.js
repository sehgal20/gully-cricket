const express = require('express');
const router = express.Router();
const { createTournament, getTournaments, getTournament, updatePointsTable } = require('../controllers/tournamentController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.post('/', protect, upload.single('logo'), createTournament);
router.get('/', getTournaments); // public
router.get('/:id', getTournament); // public
router.patch('/:id/points', protect, updatePointsTable);

module.exports = router;
