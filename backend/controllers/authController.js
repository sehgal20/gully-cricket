const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { name, phone, password, dob } = req.body;
    if (await User.findOne({ phone }))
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
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { phone, password } = req.body;
    const user = await User.findOne({ phone });
    if (!user || !(await user.matchPassword(password)))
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
    res.status(500).json({ message: err.message });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');
  res.json(user);
};

module.exports = { register, login, getMe };
