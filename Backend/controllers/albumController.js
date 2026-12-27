const Album = require('../models/Album');
const Media = require('../models/Media');

// POST /api/albums
const createAlbum = async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ message: 'Album name is required' });

    const album = await Album.create({ name, description, createdBy: req.user._id });
    res.status(201).json(album);
  } catch (err) {
    console.error('createAlbum error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/albums
const getAlbums = async (req, res) => {
  try {
    const albums = await Album.find({ createdBy: req.user._id }).sort({ createdAt: -1 });

    // Attach cover image and count from populated media
    const result = await Promise.all(
      albums.map(async (album) => {
        const count = album.mediaItems.length;
        let coverImage = '';
        if (count > 0) {
          const first = await Media.findById(album.mediaItems[0]).select('data thumbnail type');
          coverImage = first?.data || first?.thumbnail || '';
        }
        return {
          _id:         album._id,
          name:        album.name,
          description: album.description,
          count,
          coverImage,
          createdAt:   album.createdAt,
        };
      })
    );
    res.json(result);
  } catch (err) {
    console.error('getAlbums error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/albums/:id
const getAlbumById = async (req, res) => {
  try {
    const album = await Album.findOne({ _id: req.params.id, createdBy: req.user._id });
    if (!album) return res.status(404).json({ message: 'Album not found' });

    // Populate media items (without heavy data field for list)
    const mediaItems = await Media.find({
      _id: { $in: album.mediaItems },
      inTrash: false,
    });

    res.json({
      _id:         album._id,
      name:        album.name,
      description: album.description,
      mediaItems,
      createdAt:   album.createdAt,
    });
  } catch (err) {
    console.error('getAlbumById error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/albums/:id  — rename / update description
const updateAlbum = async (req, res) => {
  try {
    const { name, description } = req.body;
    const album = await Album.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user._id },
      { ...(name && { name }), ...(description !== undefined && { description }) },
      { new: true }
    );
    if (!album) return res.status(404).json({ message: 'Album not found' });
    res.json({ _id: album._id, name: album.name, description: album.description });
  } catch (err) {
    console.error('updateAlbum error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/albums/:id/add  — add media ids to album
const addMediaToAlbum = async (req, res) => {
  try {
    const { mediaIds } = req.body; // array of media _ids
    if (!mediaIds?.length) return res.status(400).json({ message: 'No media ids provided' });

    const album = await Album.findOne({ _id: req.params.id, createdBy: req.user._id });
    if (!album) return res.status(404).json({ message: 'Album not found' });

    // Add only ids not already in album
    const toAdd = mediaIds.filter(id => !album.mediaItems.map(String).includes(String(id)));
    album.mediaItems.push(...toAdd);
    await album.save();

    res.json({ _id: album._id, count: album.mediaItems.length });
  } catch (err) {
    console.error('addMediaToAlbum error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/albums/:id/remove  — remove a media id from album
const removeMediaFromAlbum = async (req, res) => {
  try {
    const { mediaId } = req.body;
    const album = await Album.findOne({ _id: req.params.id, createdBy: req.user._id });
    if (!album) return res.status(404).json({ message: 'Album not found' });

    album.mediaItems = album.mediaItems.filter(id => String(id) !== String(mediaId));
    await album.save();

    res.json({ _id: album._id, count: album.mediaItems.length });
  } catch (err) {
    console.error('removeMediaFromAlbum error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/albums/:id
const deleteAlbum = async (req, res) => {
  try {
    const album = await Album.findOneAndDelete({ _id: req.params.id, createdBy: req.user._id });
    if (!album) return res.status(404).json({ message: 'Album not found' });
    res.json({ message: 'Album deleted' });
  } catch (err) {
    console.error('deleteAlbum error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { createAlbum, getAlbums, getAlbumById, addMediaToAlbum, removeMediaFromAlbum, deleteAlbum, updateAlbum };
