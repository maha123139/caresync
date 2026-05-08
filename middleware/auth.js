const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function requireAuth(req, res) {
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.replace('Bearer ', '').trim();
  if (!token) { res.sendError('Unauthorized', 401); return null; }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) { res.sendError('User not found', 401); return null; }
    return user;
  } catch {
    res.sendError('Invalid or expired token', 401);
    return null;
  }
}

function generateToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

module.exports = { requireAuth, generateToken };
