const crypto = require('crypto');
const Album  = require('../models/Album');
const Media  = require('../models/Media');

// ── POST /api/share  { type: 'album'|'media', id, expiresIn: hours|null }
const createShare = async (req, res) => {
  try {
    const { type, id, expiresIn } = req.body; // expiresIn in hours, null = never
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

// ── DELETE /api/share  { type, id }  — revoke share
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

// ── GET /api/share/album/:token  — public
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

// ── GET /api/share/media/:token  — public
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

// ── GET /api/share/media/:token/stream  — public video stream
const streamSharedMedia = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    const { getBucket } = require('../config/gridfs');

    const media = await Media.findOne({ shareToken: req.params.token });
    if (!media) return res.status(404).json({ message: 'Not found' });
    if (media.expiresAt && media.expiresAt < new Date())
      return res.status(410).json({ message: 'Link expired' });
    if (!media.gridfsId) return res.status(400).json({ message: 'Not a video' });

    const bucket = getBucket();
    const fileId = new mongoose.Types.ObjectId(media.gridfsId);
    const files  = await bucket.find({ _id: fileId }).toArray();
    if (!files.length) return res.status(404).json({ message: 'Video file not found' });

    const fileSize    = files[0].length;
    const rangeHeader = req.headers.range;

    if (rangeHeader) {
      const [startStr, endStr] = rangeHeader.replace(/bytes=/, '').split('-');
      const start    = parseInt(startStr, 10);
      const end      = endStr ? parseInt(endStr, 10) : fileSize - 1;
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
    console.error('streamSharedMedia error:', err.message);
    res.status(500).json({ message: 'Streaming failed' });
  }
};

module.exports = { createShare, revokeShare, getSharedAlbum, getSharedMedia, streamSharedMedia };
