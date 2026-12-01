const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name:     { type: String, required: true, trim: true },
    email:    { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    avatar:   { type: String, default: '' }, // base64 data URL
  },
  { timestamps: true }
);

// Hash password before saving (bcryptjs v3 uses callbacks, not Promises)
userSchema.pre('save', function (next) {
  if (!this.isModified('password')) return next();
  const user = this;
  bcrypt.genSalt(10, (err, salt) => {
    if (err) return next(err);
    bcrypt.hash(user.password, salt, (err, hash) => {
      if (err) return next(err);
      user.password = hash;
      next();
    });
  });
});

// Compare plain password with hashed
userSchema.methods.matchPassword = function (enteredPassword) {
  return new Promise((resolve, reject) => {
    bcrypt.compare(enteredPassword, this.password, (err, isMatch) => {
      if (err) return reject(err);
      resolve(isMatch);
    });
  });
};

module.exports = mongoose.model('User', userSchema);
