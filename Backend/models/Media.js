const mongoose = require('mongoose');

const mediaSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    description:  { type: String, default: '' },
    mimetype:     { type: String, required: true },
    size:         { type: Number, required: true },
    type:         { type: String, enum: ['image', 'video'], required: true },
    data:         { type: String, default: '' },      // base64 for images only
    gridfsId:     { type: mongoose.Schema.Types.ObjectId, default: null }, // GridFS id for videos
    thumbnail:    { type: String, default: '' },      // base64 thumbnail for videos
    uploadedBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    isFavorite:   { type: Boolean, default: false },
    inTrash:      { type: Boolean, default: false },
    shareToken:   { type: String,  default: null },
    expiresAt:    { type: Date,    default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Media', mediaSchema);
