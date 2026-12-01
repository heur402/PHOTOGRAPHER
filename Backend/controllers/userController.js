const User = require('../models/User');
const Media = require('../models/Media');

// GET /api/user/profile
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error('getProfile error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/user/profile  — update name and/or email
const updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body;
    if (!name || !email)
      return res.status(400).json({ message: 'Name and email are required' });

    // Check email not taken by another user
    const existing = await User.findOne({ email });
    if (existing && existing._id.toString() !== req.user._id.toString())
      return res.status(409).json({ message: 'Email is already in use by another account' });

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, email },
      { new: true, runValidators: true }
    ).select('-password');

    res.json(user);
  } catch (err) {
    console.error('updateProfile error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/user/password  — change password
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword)
      return res.status(400).json({ message: 'Both current and new password are required' });

    if (newPassword.length < 6)
      return res.status(400).json({ message: 'New password must be at least 6 characters' });

    const user = await User.findById(req.user._id);
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch)
      return res.status(401).json({ message: 'Current password is incorrect' });

    user.password = newPassword;
    await user.save(); // triggers pre-save bcrypt hook

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    console.error('changePassword error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/user/avatar
const updateAvatar = async (req, res) => {
  try {
    const { avatar } = req.body;
    if (!avatar) return res.status(400).json({ message: 'No avatar provided' });
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar },
      { new: true }
    ).select('-password');
    res.json({ avatar: user.avatar });
  } catch (err) {
    console.error('updateAvatar error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/user/storage
const getStorageStats = async (req, res) => {
  try {
    const media = await Media.find({ uploadedBy: req.user._id, inTrash: false }).select('size type');
    const totalBytes  = media.reduce((sum, m) => sum + (m.size || 0), 0);
    const photoBytes  = media.filter(m => m.type === 'image').reduce((sum, m) => sum + (m.size || 0), 0);
    const videoBytes  = media.filter(m => m.type === 'video').reduce((sum, m) => sum + (m.size || 0), 0);
    const limitBytes  = 15 * 1024 * 1024 * 1024; // 15 GB
    res.json({ totalBytes, photoBytes, videoBytes, limitBytes, count: media.length });
  } catch (err) {
    console.error('getStorageStats error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getProfile, updateProfile, changePassword, updateAvatar, getStorageStats };
