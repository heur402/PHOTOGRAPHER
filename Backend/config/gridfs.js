const mongoose = require('mongoose');

let bucket;

const getBucket = () => {
  if (!bucket) {
    bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
      bucketName: 'videos',
    });
  }
  return bucket;
};

module.exports = { getBucket };
