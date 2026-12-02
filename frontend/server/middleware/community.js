const jwt = require('jsonwebtoken');
const Customer = require('../models/customer');
const { JWT_SECRET } = require('../config');

// Must be signed in (token comes from the login in controller/customer.js)
exports.auth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    const data = jwt.verify(token, JWT_SECRET);
    const user = await Customer.findById(data.id);
    if (!user) return res.status(401).json({ message: 'Please sign in with Google first.' });
    req.user = user;
    next();
  } catch (e) {
    res.status(401).json({ message: 'Please sign in with Google first (sign out and sign in again if you already did).' });
  }
};

// Only users with a verified Google email may create content
exports.verified = (req, res, next) => {
  if (req.user && req.user.isVerified) return next();
  res.status(403).json({ message: 'Only verified users can do this. Please sign out and sign in again with Google.' });
};

// Only moderators
exports.admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  res.status(403).json({ message: 'Moderators only.' });
};
