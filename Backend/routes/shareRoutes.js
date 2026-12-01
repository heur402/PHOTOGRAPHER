const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  createShare, revokeShare,
  getSharedAlbum, streamSharedAlbumMedia,
  getSharedMedia, streamSharedMedia,
} = require('../controllers/shareController');

router.post('/',                              protect, createShare);
router.delete('/',                            protect, revokeShare);
router.get('/album/:token',                   getSharedAlbum);
router.get('/album/:token/stream/:mediaId',   streamSharedAlbumMedia);
router.get('/media/:token',                   getSharedMedia);
router.get('/media/:token/stream',            streamSharedMedia);

module.exports = router;
