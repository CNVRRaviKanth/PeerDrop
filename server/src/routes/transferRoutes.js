const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middlewares/auth');
const Transfer = require('../models/Transfer');

router.post('/', requireAuth, async (req, res) => {
  try {
    const { fileName, fileSize, fileHash, direction } = req.body;

    if (
      typeof fileName !== 'string' || !fileName.trim() || fileName.length > 255 ||
      typeof fileSize !== 'number' || !Number.isFinite(fileSize) || fileSize < 0 ||
      typeof fileHash !== 'string' || !fileHash.trim() ||
      !['sent', 'received'].includes(direction)
    ) {
      return res.status(400).json({ success: false, message: 'Invalid transfer metadata' });
    }

    const transfer = new Transfer({
      sender: req.user._id,
      fileName: fileName.trim(),
      fileSize,
      fileHash: fileHash.trim(),
      direction
    });

    await transfer.save();
    
    res.status(201).json({ success: true, transfer });
  } catch (error) {
    console.error('Save Transfer Error:', error);
    res.status(500).json({ success: false, message: 'Server error saving transfer metadata' });
  }
});

router.get('/', requireAuth, async (req, res) => {
  try {
    const transfers = await Transfer.find({ sender: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, transfers });
  } catch (error) {
    console.error('Get Transfers Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching transfers' });
  }
});

module.exports = router;
