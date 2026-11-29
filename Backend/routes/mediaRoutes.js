const express = require('express');
const router = express.Router();
const multer = require('multer');
const { protect } = require('../middleware/authMiddleware');
const {
  uploadMedia, getMedia, getMediaById,
  toggleFavorite, moveToTrash, restoreMedia,
  getTrash, getFavorites, deleteMedia, clearTrash,
} = require('../controllers/mediaController');

// Memory storage — file lives in req.file.buffer, never touches disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB per file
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
router.get('/:id',              protect, getMediaById);
router.put('/:id/favorite',     protect, toggleFavorite);
router.put('/:id/trash',        protect, moveToTrash);
router.put('/:id/restore',      protect, restoreMedia);
router.delete('/:id',           protect, deleteMedia);

module.exports = router;
