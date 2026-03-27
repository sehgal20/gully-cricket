const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

dotenv.config();
connectDB();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
});

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/players', require('./routes/playerRoutes'));
app.use('/api/teams', require('./routes/teamRoutes'));
app.use('/api/matches', require('./routes/matchRoutes'));
app.use('/api/score', require('./routes/scoreRoutes'));
app.use('/api/tournaments', require('./routes/tournamentRoutes'));
app.use('/api/leaderboard', require('./routes/leaderboardRoutes'));

// Attach io to req so controllers can emit
app.use((req, _res, next) => {
  req.io = io;
  next();
});

io.on('connection', (socket) => {
  socket.on('join_match', (matchId) => {
    socket.join(`match_${matchId}`);
  });
  socket.on('disconnect', () => {});
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🏏 Server running on port ${PORT}`));
