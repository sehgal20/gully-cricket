const { demoEnabled, isDemoAccount } = require('../config/demo');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const validLogin = (phone, password) =>
  typeof phone === 'string' && /^\d{3,15}$/.test(phone.trim()) &&
  typeof password === 'string' && password.length > 0 && Buffer.byteLength(password) <= 72;

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d', algorithm: 'HS256' });

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { name, phone, password, dob } = req.body;
    if (!validLogin(phone, password) || password.length < 8 || typeof name !== 'string' || !name.trim())
      return res.status(400).json({ message: 'Enter a name, valid phone, and password of at least 8 characters and at most 72 bytes' });
    if (await User.findOne({ phone: phone.trim() }))
      return res.status(400).json({ message: 'Phone already registered' });

    const user = await User.create({
      name,
      phone,
      password,
      dob,
      role: 'host', // everyone who registers can host
      profilePhoto: req.file ? `/uploads/photos/${req.file.filename}` : '',
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      phone: user.phone,
      role: user.role,
      profilePhoto: user.profilePhoto,
      token: generateToken(user._id),
    });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Phone already registered' });
    if (err.name === 'ValidationError') return res.status(400).json({ message: 'Invalid account details' });
    res.status(500).json({ message: 'Account request failed' });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { phone, password } = req.body;
    if (!validLogin(phone, password))
      return res.status(401).json({ message: 'Invalid phone or password' });
    const user = await User.findOne({ phone: phone.trim() }).select('+password');
    if (!user || (isDemoAccount(user) && !demoEnabled()) || !(await user.matchPassword(password)))
      return res.status(401).json({ message: 'Invalid phone or password' });

    res.json({
      _id: user._id,
      name: user.name,
      phone: user.phone,
      role: user.role,
      profilePhoto: user.profilePhoto,
      stats: user.stats,
      token: generateToken(user._id),
    });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Phone already registered' });
    if (err.name === 'ValidationError') return res.status(400).json({ message: 'Invalid account details' });
    res.status(500).json({ message: 'Account request failed' });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json(req.user);
};

module.exports = { register, login, getMe };
