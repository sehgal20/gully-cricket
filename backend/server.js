const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');
const Match = require('./models/Match');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

dotenv.config();

const app = express();
app.disable('x-powered-by');
const server = http.createServer(app);
const clientOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
const allowClientOrigin = (origin, callback) => {
  const localViteOrigin = process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1):517[3-9]$/.test(origin || '');
  if (!origin || origin === clientOrigin || localViteOrigin) return callback(null, true);
  return callback(new Error('Origin not allowed by CORS'));
};

const io = new Server(server, {
  allowRequest: (req, callback) => allowClientOrigin(req.headers.origin, (err) => callback(null, !err)),
  maxHttpBufferSize: 16 * 1024,
  cors: {
    origin: allowClientOrigin,
    methods: ['GET', 'POST'],
  },
});

app.use(cors({ origin: allowClientOrigin }));
app.use(express.json());
app.use('/uploads', express.static('uploads', {
  setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
}));
app.use((req, _res, next) => {
  req.io = io;
  next();
});

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/players', require('./routes/playerRoutes'));
app.use('/api/teams', require('./routes/teamRoutes'));
app.use('/api/matches', require('./routes/matchRoutes'));
app.use('/api/score', require('./routes/scoreRoutes'));
app.use('/api/tournaments', require('./routes/tournamentRoutes'));
app.use('/api/leaderboard', require('./routes/leaderboardRoutes'));


app.use((err, _req, res, _next) => {
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'Image is too large' });
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  res.status(status).json({ message: status === 500 ? 'Request failed' : err.message });
});

io.on('connection', (socket) => {
  socket.on('join_match', async (shareCode, acknowledge) => {
    if (typeof acknowledge !== 'function' || typeof shareCode !== 'string' ||
        !/^[A-Z0-9]{1,24}$/.test(shareCode)) return;
    const now = Date.now();
    if (socket.data.lastJoin && now - socket.data.lastJoin < 1000) return acknowledge(false);
    socket.data.lastJoin = now;
    try {
      const match = await Match.findOne({ shareCode }).select('_id');
      if (!match || !socket.connected) return acknowledge(false);
      if (socket.data.matchRoom) await socket.leave(socket.data.matchRoom);
      socket.data.matchRoom = `match_${match._id}`;
      await socket.join(socket.data.matchRoom);
      acknowledge(true);
    } catch {
      acknowledge(false);
    }
  });
});

async function start() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32 || secret === 'replace-with-at-least-32-random-characters') {
    console.error('Startup failed: JWT_SECRET must contain at least 32 characters and must not use the example placeholder.');
    process.exitCode = 1;
    return;
  }
  if (!process.env.MONGO_URI) {
    console.error('Startup failed: MONGO_URI is missing.');
    process.exitCode = 1;
    return;
  }
  const port = Number(process.env.PORT || 5000);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    console.error('Startup failed: PORT must be an integer from 0 to 65535.');
    process.exitCode = 1;
    return;
  }
  await connectDB();
  server.once('error', async (err) => {
    console.error(err.code === 'EADDRINUSE'
      ? 'Startup failed: the configured HTTP port is already in use.'
      : 'Startup failed: could not listen on the configured HTTP port.');
    process.exitCode = 1;
    await mongoose.disconnect();
  });
  server.listen(port, () => console.log(`Server running on port ${server.address().port}`));
}

start().catch((err) => {
  let detail = 'MongoDB connection failed. Check the server and MONGO_URI settings.';
  if (err.name === 'MongoParseError') detail = 'MONGO_URI is invalid.';
  if (err.code === 18) detail = 'MongoDB rejected authentication.';
  console.error(`Startup failed: ${detail}`);
  process.exitCode = 1;
});
