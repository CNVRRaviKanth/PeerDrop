const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getPrivateKey } = require('../config/keys');

// Cookie options
const accessTokenOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax', // Should be 'none' if backend and frontend are on different domains in prod
  maxAge: 15 * 60 * 1000 // 15 minutes
};

const refreshTokenOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
};

const clearCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax'
};

const MAX_REFRESH_TOKENS = 5;

const pruneRefreshTokens = (tokens) => {
  const { getPublicKey } = require('../config/keys');
  const publicKey = getPublicKey();
  const valid = tokens.filter((token) => {
    try {
      jwt.verify(token, publicKey, { algorithms: ['RS256'] });
      return true;
    } catch {
      return false;
    }
  });
  return valid.slice(-MAX_REFRESH_TOKENS);
};

const isValidPassword = (password) => typeof password === 'string' && password.length >= 8;

// Generate tokens
const generateTokens = (userId) => {
  const privateKey = getPrivateKey();
  
  const accessToken = jwt.sign({ userId }, privateKey, {
    algorithm: 'RS256',
    expiresIn: '15m'
  });

  const refreshToken = jwt.sign({ userId }, privateKey, {
    algorithm: 'RS256',
    expiresIn: '7d'
  });

  return { accessToken, refreshToken };
};

// --- Controllers ---

const register = async (req, res) => {
  try {
    const { fullName, email, password } = req.body;

    // Basic validation
    if (!fullName || !email || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    if (!isValidPassword(password)) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long' });
    }

    // Check existing
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email already in use' });
    }

    // Hash password (cost 12 as requested)
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = new User({
      fullName,
      email,
      password: hashedPassword
    });
    
    await user.save();

    // Immediately log them in
    const { accessToken, refreshToken } = generateTokens(user._id);
    
    user.refreshTokens.push(refreshToken);
    await user.save();

    res.cookie('accessToken', accessToken, accessTokenOptions);
    res.cookie('refreshToken', refreshToken, refreshTokenOptions);

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Registration Error:', error);
    res.status(500).json({ success: false, message: 'Server error during registration' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const { accessToken, refreshToken } = generateTokens(user._id);

    // Add refresh token to db and prune expired/excess tokens
    user.refreshTokens = pruneRefreshTokens([...user.refreshTokens, refreshToken]);
    await user.save();

    res.cookie('accessToken', accessToken, accessTokenOptions);
    res.cookie('refreshToken', refreshToken, refreshTokenOptions);

    res.json({
      success: true,
      message: 'Logged in successfully',
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ success: false, message: 'Server error during login' });
  }
};

const refresh = async (req, res) => {
  try {
    const incomingRefreshToken = req.cookies.refreshToken;

    if (!incomingRefreshToken) {
      return res.status(401).json({ success: false, message: 'Refresh token required' });
    }

    // Verify token
    let decoded;
    try {
      const { getPublicKey } = require('../config/keys');
      decoded = jwt.verify(incomingRefreshToken, getPublicKey(), { algorithms: ['RS256'] });
    } catch (e) {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
    }

    const user = await User.findById(decoded.userId);
    if (!user || !user.refreshTokens.includes(incomingRefreshToken)) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token session' });
    }

    // Rotate token (remove old, add new) and prune expired/excess tokens
    const remaining = user.refreshTokens.filter(t => t !== incomingRefreshToken);
    
    const { accessToken, refreshToken } = generateTokens(user._id);
    user.refreshTokens = pruneRefreshTokens([...remaining, refreshToken]);
    await user.save();

    res.cookie('accessToken', accessToken, accessTokenOptions);
    res.cookie('refreshToken', refreshToken, refreshTokenOptions);

    res.json({ success: true, message: 'Token refreshed successfully' });

  } catch (error) {
    console.error('Refresh Error:', error);
    res.status(500).json({ success: false, message: 'Server error during refresh' });
  }
};

const logout = async (req, res) => {
  try {
    const { refreshToken } = req.cookies;

    if (refreshToken) {
      // Decode without verification just to find the user id
      const decoded = jwt.decode(refreshToken);
      if (decoded && decoded.userId) {
        // Remove token from db
        await User.findByIdAndUpdate(decoded.userId, {
          $pull: { refreshTokens: refreshToken }
        });
      }
    }

    res.clearCookie('accessToken', clearCookieOptions);
    res.clearCookie('refreshToken', clearCookieOptions);
    res.json({ success: true, message: 'Logged out successfully' });

  } catch (error) {
    console.error('Logout Error:', error);
    res.status(500).json({ success: false, message: 'Server error during logout' });
  }
};

const getMe = async (req, res) => {
  // Uses auth middleware, so req.user is guaranteed to be valid
  res.json({
    success: true,
    user: req.user
  });
};

const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new passwords are required' });
    }
    if (!isValidPassword(newPassword)) {
      return res.status(400).json({ success: false, message: 'New password must be at least 8 characters long' });
    }

    const user = await User.findById(req.user._id);

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Incorrect current password' });
    }

    // Hash new password and invalidate all prior refresh sessions
    const salt = await bcrypt.genSalt(12);
    user.password = await bcrypt.hash(newPassword, salt);
    const { accessToken, refreshToken } = generateTokens(user._id);
    user.refreshTokens = [refreshToken];
    await user.save();

    res.cookie('accessToken', accessToken, accessTokenOptions);
    res.cookie('refreshToken', refreshToken, refreshTokenOptions);

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    console.error('Update Password Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const deleteAccount = async (req, res) => {
  try {
    const Transfer = require('../models/Transfer');
    
    // Delete all transfers associated with this user
    await Transfer.deleteMany({ sender: req.user._id });
    
    // Delete the user
    await User.findByIdAndDelete(req.user._id);

    res.clearCookie('accessToken', clearCookieOptions);
    res.clearCookie('refreshToken', clearCookieOptions);
    res.json({ success: true, message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Delete Account Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  register,
  login,
  refresh,
  logout,
  getMe,
  updatePassword,
  deleteAccount
};
