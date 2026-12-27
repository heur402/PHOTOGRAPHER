const mongoose = require('mongoose');
const { Readable } = require('stream');
const Media = require('../models/Media');
const { getBucket } = require('../config/gridfs');

// ── helpers ──────────────────────────────────────────────────────────────────

const uploadToGridFS = (buffer, filename, mimetype) =>
  new Promise((resolve, reject) => {
    const bucket = getBucket();
    const readable = Readable.from(buffer);
    const uploadStream = bucket.openUploadStream(filename, { contentType: mimetype });
    readable.pipe(uploadStream);
    uploadStream.on('finish', () => resolve(uploadStream.id));
    uploadStream.on('error', reject);
  });

const deleteFromGridFS = (id) => {
  try {
    return getBucket().delete(new mongoose.Types.ObjectId(id));
  } catch { return Promise.resolve(); }
};

const safeMap = (m) => ({
  _id:          m._id,
  originalName: m.originalName,
  description:  m.description || '',
  mimetype:     m.mimetype,
  size:         m.size,
  type:         m.type,
  data:         m.data,
  thumbnail:    m.thumbnail || '',
  gridfsId:     m.gridfsId,
  isFavorite:   m.isFavorite,
  inTrash:      m.inTrash,
  shareToken:   m.shareToken || null,
  createdAt:    m.createdAt,
});

// ── POST /api/media/upload ────────────────────────────────────────────────────
const uploadMedia = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0)
      return res.status(400).json({ message: 'No files provided' });

    const saved = await Promise.all(
      req.files.map(async (file) => {
        const isVideo = file.mimetype.startsWith('video/');
        // thumbnails sent as JSON map: { [originalname]: base64string }
        const thumbnails = req.body.thumbnails ? JSON.parse(req.body.thumbnails) : {};

        if (isVideo) {
          const gridfsId = await uploadToGridFS(file.buffer, file.originalname, file.mimetype);
          return Media.create({
            originalName: file.originalname,
            description:  req.body.description || '',
            mimetype:     file.mimetype,
            size:         file.size,
            type:         'video',
            data:         '',
            thumbnail:    thumbnails[file.originalname] || '',
            gridfsId,
            uploadedBy:   req.user._id,
          });
        } else {
          // Store image as base64 in document
          const base64 = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
          return Media.create({
            originalName: file.originalname,
            description:  req.body.description || '',
            mimetype:     file.mimetype,
            size:         file.size,
            type:         'image',
            data:         base64,
            uploadedBy:   req.user._id,
          });
        }
      })
    );

    res.status(201).json(saved.map(safeMap));
  } catch (err) {
    console.error('uploadMedia error:', err.message);
    res.status(500).json({ message: 'Upload failed: ' + err.message });
  }
};

// ── GET /api/media ────────────────────────────────────────────────────────────
const getMedia = async (req, res) => {
  try {
    const media = await Media.find({ uploadedBy: req.user._id, inTrash: false })
      .sort({ createdAt: -1 });
    res.json(media.map(safeMap));
  } catch (err) {
    console.error('getMedia error:', err.message);
    res.status(500).json({ message: 'Failed to fetch media' });
  }
};

// ── GET /api/media/:id ────────────────────────────────────────────────────────
const getMediaById = async (req, res) => {
  try {
    const media = await Media.findOne({ _id: req.params.id, uploadedBy: req.user._id });
    if (!media) return res.status(404).json({ message: 'Not found' });
    res.json(safeMap(media));
  } catch (err) {
    console.error('getMediaById error:', err.message);
    res.status(500).json({ message: 'Failed to fetch media' });
  }
};

// GET /api/media/:id/stream — video streaming with Range support
const streamMedia = async (req, res) => {
  try {
    // Accept token from query param (for <video src> tags that can't set headers)
    const token = req.headers.authorization?.split(' ')[1] || req.query.token;
    if (!token) return res.status(401).json({ message: 'No token' });

    const jwt = require('jsonwebtoken');
    const User = require('../models/User');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) return res.status(401).json({ message: 'Not authorized' });

    const media = await Media.findOne({ _id: req.params.id, uploadedBy: user._id });
    if (!media || !media.gridfsId)
      return res.status(404).json({ message: 'Video not found' });

    const bucket = getBucket();
    const fileId = new mongoose.Types.ObjectId(media.gridfsId);

    // Get file info for Content-Length
    const files = await bucket.find({ _id: fileId }).toArray();
    if (!files.length) return res.status(404).json({ message: 'Video file not found in storage' });

    const fileSize = files[0].length;
    const rangeHeader = req.headers.range;

    if (rangeHeader) {
      // Partial content for video seeking
      const [startStr, endStr] = rangeHeader.replace(/bytes=/, '').split('-');
      const start = parseInt(startStr, 10);
      const end   = endStr ? parseInt(endStr, 10) : fileSize - 1;
      const chunkSize = end - start + 1;

      res.writeHead(206, {
        'Content-Range':  `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges':  'bytes',
        'Content-Length': chunkSize,
        'Content-Type':   media.mimetype,
      });

      bucket.openDownloadStream(fileId, { start, end: end + 1 }).pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type':   media.mimetype,
        'Accept-Ranges':  'bytes',
      });
      bucket.openDownloadStream(fileId).pipe(res);
    }
  } catch (err) {
    console.error('streamMedia error:', err.message);
    res.status(500).json({ message: 'Streaming failed' });
  }
};

// ── PUT /api/media/:id/favorite ───────────────────────────────────────────────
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

// ── PUT /api/media/:id/trash ──────────────────────────────────────────────────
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

// ── PUT /api/media/:id/restore ────────────────────────────────────────────────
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

// ── GET /api/media/trash ──────────────────────────────────────────────────────
const getTrash = async (req, res) => {
  try {
    const media = await Media.find({ uploadedBy: req.user._id, inTrash: true })
      .sort({ updatedAt: -1 });
    res.json(media.map(safeMap));
  } catch (err) {
    console.error('getTrash error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// ── GET /api/media/favorites ──────────────────────────────────────────────────
const getFavorites = async (req, res) => {
  try {
    const media = await Media.find({ uploadedBy: req.user._id, isFavorite: true, inTrash: false })
      .sort({ createdAt: -1 });
    res.json(media.map(safeMap));
  } catch (err) {
    console.error('getFavorites error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// ── PUT /api/media/:id/description ───────────────────────────────────────────
const updateDescription = async (req, res) => {
  try {
    const media = await Media.findOneAndUpdate(
      { _id: req.params.id, uploadedBy: req.user._id },
      { description: (req.body.description || '').trim() },
      { new: true }
    );
    if (!media) return res.status(404).json({ message: 'Not found' });
    res.json({ _id: media._id, description: media.description });
  } catch (err) {
    console.error('updateDescription error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// ── DELETE /api/media/:id ─────────────────────────────────────────────────────
const deleteMedia = async (req, res) => {
  try {
    const media = await Media.findOneAndDelete({ _id: req.params.id, uploadedBy: req.user._id });
    if (!media) return res.status(404).json({ message: 'Not found' });
    if (media.gridfsId) await deleteFromGridFS(media.gridfsId);
    res.json({ message: 'Deleted permanently' });
  } catch (err) {
    console.error('deleteMedia error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// ── DELETE /api/media/trash/clear ─────────────────────────────────────────────
const clearTrash = async (req, res) => {
  try {
    const trashed = await Media.find({ uploadedBy: req.user._id, inTrash: true });
    await Promise.all(trashed.filter(m => m.gridfsId).map(m => deleteFromGridFS(m.gridfsId)));
    await Media.deleteMany({ uploadedBy: req.user._id, inTrash: true });
    res.json({ message: 'Trash cleared' });
  } catch (err) {
    console.error('clearTrash error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  uploadMedia, getMedia, getMediaById, streamMedia,
  toggleFavorite, moveToTrash, restoreMedia,
  getTrash, getFavorites, deleteMedia, clearTrash, updateDescription,
};
