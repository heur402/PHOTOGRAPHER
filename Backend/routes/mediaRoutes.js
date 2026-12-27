const express = require('express');
const router = express.Router();
const multer = require('multer');
const { protect } = require('../middleware/authMiddleware');
const {
  uploadMedia, getMedia, getMediaById, streamMedia,
  toggleFavorite, moveToTrash, restoreMedia,
  getTrash, getFavorites, deleteMedia, clearTrash, updateDescription,
} = require('../controllers/mediaController');

// Memory storage — no disk, 50MB limit to support larger videos
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image and video files are allowed'));
    }
  },
});

// Order matters — specific routes before :id
router.get('/trash',            protect, getTrash);
router.get('/favorites',        protect, getFavorites);
router.delete('/trash/clear',   protect, clearTrash);

router.post('/upload',          protect, upload.array('files', 20), uploadMedia);
router.get('/',                 protect, getMedia);
router.get('/:id/stream',       streamMedia); // auth handled inside via ?token= query param
router.get('/:id',              protect, getMediaById);
router.put('/:id/favorite',     protect, toggleFavorite);
router.put('/:id/description',  protect, updateDescription);
router.put('/:id/trash',        protect, moveToTrash);
router.put('/:id/restore',      protect, restoreMedia);
router.delete('/:id',           protect, deleteMedia);

module.exports = router;
