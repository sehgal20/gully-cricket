const express = require('express');
const router = express.Router();
const { createTeam, getMyTeams, getTeam } = require('../controllers/teamController');
const { protect, hostOnly } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.post('/', protect, hostOnly, upload.single('logo'), createTeam);
router.get('/my', protect, getMyTeams);
router.get('/:id', protect, getTeam);

module.exports = router;
