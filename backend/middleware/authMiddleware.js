const { demoEnabled, isDemoAccount } = require('../config/demo');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  const authorization = /^Bearer ([^\s]+)$/i.exec(req.get('authorization') || '');
  if (!authorization) return res.status(401).json({ message: 'Authorization required' });

  try {
    const { id } = jwt.verify(authorization[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof id !== 'string') return res.status(401).json({ message: 'Invalid token' });
    req.user = await User.findById(id);
    if (!req.user || (isDemoAccount(req.user) && !demoEnabled())) return res.status(401).json({ message: 'Account unavailable' });
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

const hostOnly = (req, res, next) => {
  if (['tester', 'host', 'admin'].includes(req.user?.role)) return next();
  return res.status(403).json({ message: 'Host access required' });
};

const ownsResource = (user, owner) => user.role === 'admin' || String(user._id) === String(owner);

module.exports = { protect, hostOnly, ownsResource };
