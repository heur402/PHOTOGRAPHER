const mongoose = require('mongoose');

const albumSchema = new mongoose.Schema(
  {
    name:        { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    coverImage:  { type: String, default: '' }, // base64 of first media item
    mediaItems:  [{ type: mongoose.Schema.Types.ObjectId, ref: 'Media' }],
    createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    shareToken:  { type: String, default: null },
    expiresAt:   { type: Date,   default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Album', albumSchema);
