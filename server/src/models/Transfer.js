const mongoose = require('mongoose');

const transferSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  fileHash: {
    type: String,
    required: true
  },
  direction: {
    type: String,
    enum: ['sent', 'received'],
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Transfer', transferSchema);
