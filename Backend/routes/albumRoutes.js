const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  createAlbum, getAlbums, getAlbumById,
  addMediaToAlbum, removeMediaFromAlbum, deleteAlbum, updateAlbum,
} = require('../controllers/albumController');

router.post('/',              protect, createAlbum);
router.get('/',               protect, getAlbums);
router.get('/:id',            protect, getAlbumById);
router.put('/:id',            protect, updateAlbum);
router.put('/:id/add',        protect, addMediaToAlbum);
router.put('/:id/remove',     protect, removeMediaFromAlbum);
router.delete('/:id',         protect, deleteAlbum);

module.exports = router;
