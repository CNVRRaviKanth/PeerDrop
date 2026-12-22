const jwt = require('jsonwebtoken');
const { getPublicKey } = require('../config/keys');
const User = require('../models/User');

const requireAuth = async (req, res, next) => {
  try {
    // Check if token exists in cookies
    const token = req.cookies.accessToken;

    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    // Verify RS256 token
    const publicKey = getPublicKey();
    const decoded = jwt.verify(token, publicKey, { algorithms: ['RS256'] });

    // Ensure user still exists
    const user = await User.findById(decoded.userId).select('-password -refreshTokens');
    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
};

module.exports = {
  requireAuth
};
