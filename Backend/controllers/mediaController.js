const Media = require('../models/Media');

// POST /api/media/upload  — accepts multiple files via multer memory storage
const uploadMedia = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0)
      return res.status(400).json({ message: 'No files provided' });

    const saved = await Promise.all(
      req.files.map(file => {
        const base64 = file.buffer.toString('base64');
        const type = file.mimetype.startsWith('video/') ? 'video' : 'image';
        return Media.create({
          originalName: file.originalname,
          mimetype:     file.mimetype,
          size:         file.size,
          type,
          data:         `data:${file.mimetype};base64,${base64}`,
          uploadedBy:   req.user._id,
        });
      })
    );

    res.status(201).json(saved.map(m => ({
      _id:          m._id,
      originalName: m.originalName,
      mimetype:     m.mimetype,
      size:         m.size,
      type:         m.type,
      data:         m.data,
      isFavorite:   m.isFavorite,
      inTrash:      m.inTrash,
      createdAt:    m.createdAt,
    })));
  } catch (err) {
    console.error('uploadMedia error:', err.message);
    res.status(500).json({ message: 'Upload failed' });
  }
};

// GET /api/media  — all media for logged-in user (not in trash)
const getMedia = async (req, res) => {
  try {
    const media = await Media.find({ uploadedBy: req.user._id, inTrash: false })
      .sort({ createdAt: -1 })
      .select('-data'); // exclude Base64 from list — fetched individually
    res.json(media);
  } catch (err) {
    console.error('getMedia error:', err.message);
    res.status(500).json({ message: 'Failed to fetch media' });
  }
};

// GET /api/media/:id  — single media item WITH data (for lightbox/display)
const getMediaById = async (req, res) => {
  try {
    const media = await Media.findOne({ _id: req.params.id, uploadedBy: req.user._id });
    if (!media) return res.status(404).json({ message: 'Not found' });
    res.json(media);
  } catch (err) {
    console.error('getMediaById error:', err.message);
    res.status(500).json({ message: 'Failed to fetch media' });
  }
};

// PUT /api/media/:id/favorite
const toggleFavorite = async (req, res) => {
  try {
    const media = await Media.findOne({ _id: req.params.id, uploadedBy: req.user._id });
    if (!media) return res.status(404).json({ message: 'Not found' });
    media.isFavorite = !media.isFavorite;
    await media.save();
    res.json({ _id: media._id, isFavorite: media.isFavorite });
  } catch (err) {
    console.error('toggleFavorite error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/media/:id/trash  — move to trash
const moveToTrash = async (req, res) => {
  try {
    const media = await Media.findOneAndUpdate(
      { _id: req.params.id, uploadedBy: req.user._id },
      { inTrash: true },
      { new: true }
    );
    if (!media) return res.status(404).json({ message: 'Not found' });
    res.json({ _id: media._id, inTrash: media.inTrash });
  } catch (err) {
    console.error('moveToTrash error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/media/:id/restore
const restoreMedia = async (req, res) => {
  try {
    const media = await Media.findOneAndUpdate(
      { _id: req.params.id, uploadedBy: req.user._id },
      { inTrash: false },
      { new: true }
    );
    if (!media) return res.status(404).json({ message: 'Not found' });
    res.json({ _id: media._id, inTrash: media.inTrash });
  } catch (err) {
    console.error('restoreMedia error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/media/trash  — items in trash
const getTrash = async (req, res) => {
  try {
    const media = await Media.find({ uploadedBy: req.user._id, inTrash: true })
      .sort({ updatedAt: -1 })
      .select('-data');
    res.json(media);
  } catch (err) {
    console.error('getTrash error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/media/favorites
const getFavorites = async (req, res) => {
  try {
    const media = await Media.find({ uploadedBy: req.user._id, isFavorite: true, inTrash: false })
      .sort({ createdAt: -1 })
      .select('-data');
    res.json(media);
  } catch (err) {
    console.error('getFavorites error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/media/:id  — permanent delete
const deleteMedia = async (req, res) => {
  try {
    const media = await Media.findOneAndDelete({ _id: req.params.id, uploadedBy: req.user._id });
    if (!media) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted permanently' });
  } catch (err) {
    console.error('deleteMedia error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/media/trash/clear  — delete all trash
const clearTrash = async (req, res) => {
  try {
    await Media.deleteMany({ uploadedBy: req.user._id, inTrash: true });
    res.json({ message: 'Trash cleared' });
  } catch (err) {
    console.error('clearTrash error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  uploadMedia, getMedia, getMediaById,
  toggleFavorite, moveToTrash, restoreMedia,
  getTrash, getFavorites, deleteMedia, clearTrash,
};
