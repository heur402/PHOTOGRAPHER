const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, changePassword, updateAvatar, getStorageStats } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

router.get('/profile',  protect, getProfile);
router.put('/profile',  protect, updateProfile);
router.put('/password', protect, changePassword);
router.put('/avatar',   protect, updateAvatar);
router.get('/storage',  protect, getStorageStats);

module.exports = router;
