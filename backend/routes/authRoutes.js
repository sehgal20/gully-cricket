const express = require('express');
const router = express.Router();
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.post('/register', upload.single('profilePhoto'), register);
router.post('/login', login);
router.get('/me', protect, getMe);

module.exports = router;
