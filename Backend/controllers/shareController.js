const crypto   = require('crypto');
const mongoose = require('mongoose');
const Album    = require('../models/Album');
const Media    = require('../models/Media');
const { getBucket } = require('../config/gridfs');

// ── shared GridFS pipe ────────────────────────────────────────────────────────
const pipeGridFS = async (req, res, media) => {
  if (!media.gridfsId) return res.status(400).json({ message: 'Not a video' });
  const bucket = getBucket();
  const fileId = new mongoose.Types.ObjectId(media.gridfsId);
  const files  = await bucket.find({ _id: fileId }).toArray();
  if (!files.length) return res.status(404).json({ message: 'Video file not found' });

  const fileSize    = files[0].length;
  const rangeHeader = req.headers.range;
  if (rangeHeader) {
    const [startStr, endStr] = rangeHeader.replace(/bytes=/, '').split('-');
    const start     = parseInt(startStr, 10);
    const end       = endStr ? parseInt(endStr, 10) : fileSize - 1;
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
};

// ── POST /api/share  { type, id, expiresIn } ─────────────────────────────────
const createShare = async (req, res) => {
  try {
    const { type, id, expiresIn } = req.body;
    if (!type || !id) return res.status(400).json({ message: 'type and id required' });

    const token     = crypto.randomBytes(24).toString('hex');
    const expiresAt = expiresIn ? new Date(Date.now() + expiresIn * 3600 * 1000) : null;

    if (type === 'album') {
      const album = await Album.findOne({ _id: id, createdBy: req.user._id });
      if (!album) return res.status(404).json({ message: 'Album not found' });
      album.shareToken = token;
      album.expiresAt  = expiresAt;
      await album.save();
    } else if (type === 'media') {
      const media = await Media.findOne({ _id: id, uploadedBy: req.user._id });
      if (!media) return res.status(404).json({ message: 'Media not found' });
      media.shareToken = token;
      media.expiresAt  = expiresAt;
      await media.save();
    } else {
      return res.status(400).json({ message: 'Invalid type' });
    }

    res.json({ token, expiresAt });
  } catch (err) {
    console.error('createShare error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// ── DELETE /api/share  { type, id } ──────────────────────────────────────────
const revokeShare = async (req, res) => {
  try {
    const { type, id } = req.body;
    if (type === 'album') {
      await Album.findOneAndUpdate({ _id: id, createdBy: req.user._id }, { shareToken: null, expiresAt: null });
    } else {
      await Media.findOneAndUpdate({ _id: id, uploadedBy: req.user._id }, { shareToken: null, expiresAt: null });
    }
    res.json({ message: 'Share revoked' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ── GET /api/share/album/:token ───────────────────────────────────────────────
const getSharedAlbum = async (req, res) => {
  try {
    const album = await Album.findOne({ shareToken: req.params.token });
    if (!album) return res.status(404).json({ message: 'Share link not found' });
    if (album.expiresAt && album.expiresAt < new Date())
      return res.status(410).json({ message: 'This share link has expired' });

    const mediaItems = await Media.find({
      _id: { $in: album.mediaItems },
      inTrash: false,
    }).select('_id originalName mimetype size type data gridfsId createdAt');

    res.json({
      _id:         album._id,
      name:        album.name,
      description: album.description,
      mediaItems,
      expiresAt:   album.expiresAt,
    });
  } catch (err) {
    console.error('getSharedAlbum error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// ── GET /api/share/album/:token/stream/:mediaId ───────────────────────────────
// Stream a video that belongs to a shared album — auth via album share token
const streamSharedAlbumMedia = async (req, res) => {
  try {
    const album = await Album.findOne({ shareToken: req.params.token });
    if (!album) return res.status(404).json({ message: 'Share link not found' });
    if (album.expiresAt && album.expiresAt < new Date())
      return res.status(410).json({ message: 'Link expired' });

    // Verify the requested media actually belongs to this album
    const mediaId = req.params.mediaId;
    if (!album.mediaItems.map(String).includes(String(mediaId)))
      return res.status(403).json({ message: 'Media not in this album' });

    const media = await Media.findOne({ _id: mediaId, inTrash: false });
    if (!media) return res.status(404).json({ message: 'Media not found' });

    await pipeGridFS(req, res, media);
  } catch (err) {
    console.error('streamSharedAlbumMedia error:', err.message);
    res.status(500).json({ message: 'Streaming failed' });
  }
};

// ── GET /api/share/media/:token ───────────────────────────────────────────────
const getSharedMedia = async (req, res) => {
  try {
    const media = await Media.findOne({ shareToken: req.params.token });
    if (!media) return res.status(404).json({ message: 'Share link not found' });
    if (media.expiresAt && media.expiresAt < new Date())
      return res.status(410).json({ message: 'This share link has expired' });

    res.json({
      _id:          media._id,
      originalName: media.originalName,
      mimetype:     media.mimetype,
      size:         media.size,
      type:         media.type,
      data:         media.data,
      gridfsId:     media.gridfsId,
      expiresAt:    media.expiresAt,
      createdAt:    media.createdAt,
    });
  } catch (err) {
    console.error('getSharedMedia error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// ── GET /api/share/media/:token/stream ───────────────────────────────────────
const streamSharedMedia = async (req, res) => {
  try {
    const media = await Media.findOne({ shareToken: req.params.token });
    if (!media) return res.status(404).json({ message: 'Not found' });
    if (media.expiresAt && media.expiresAt < new Date())
      return res.status(410).json({ message: 'Link expired' });
    await pipeGridFS(req, res, media);
  } catch (err) {
    console.error('streamSharedMedia error:', err.message);
    res.status(500).json({ message: 'Streaming failed' });
  }
};

module.exports = {
  createShare, revokeShare,
  getSharedAlbum, streamSharedAlbumMedia,
  getSharedMedia, streamSharedMedia,
};
