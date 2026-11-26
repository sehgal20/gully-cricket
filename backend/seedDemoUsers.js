const mongoose = require('mongoose');
const { demoDatabase, isDemoDatabase } = require('./config/demo');
const { randomBytes } = require('node:crypto');
require('dotenv').config();
const User = require('./models/User');
const Team = require('./models/Team');
const Match = require('./models/Match');

const demoAccounts = [
  { name: 'Demo Tester', phone: '101', role: 'tester' },
  { name: 'Demo Spectator', phone: '102', role: 'player' },
  { name: 'Demo Host', phone: '103', role: 'host' },
  { name: 'Demo Admin', phone: '104', role: 'admin' },
];

const makePlayers = (teamCode, names, tester = false) => names.map((guestName, index) => {
  const isTester = tester && index === 0;
  return {
    phone: isTester ? '101' : `9${teamCode}${String(index + 1).padStart(6, '0')}`,
    guestName: isTester ? '' : guestName,
    user: isTester ? undefined : null,
    jerseyNumber: index + 1,
    isCaptain: index === 0,
    isWicketKeeper: index === 1,
  };
});

const teamDefinitions = [
  {
    name: 'Gully Warriors', shortName: 'GWL', code: '101', tester: true,
    names: ['Demo Tester', 'Arjun Mehta', 'Kabir Singh', 'Rohan Das', 'Dev Patel', 'Ishaan Rao', 'Aman Khan', 'Vikram Joshi', 'Neil Shah', 'Kunal Roy', 'Samar Gill'],
  },
  {
    name: 'Street Strikers', shortName: 'STS', code: '102', tester: false,
    names: ['Aditya Verma', 'Yash Malhotra', 'Rahul Nair', 'Manav Gupta', 'Aryan Bose', 'Rehan Ali', 'Dhruv Kapoor', 'Vivaan Jain', 'Ankit Suri', 'Parth Iyer', 'Zaid Mirza'],
  },
];

async function seedDemoUsers() {
  try {
    const uri = process.env.DEMO_MONGO_URI;
    if (process.env.NODE_ENV !== 'test' ||
        !isDemoDatabase(uri) ||
        isDemoDatabase(process.env.MONGO_URI)) {
      console.error('Set NODE_ENV=test and a separate loopback DEMO_MONGO_URI targeting gully_cricket_demo_test');
      process.exitCode = 1;
      return;
    }
    await mongoose.connect(uri, { dbName: demoDatabase, serverSelectionTimeoutMS: 5000 });

    const users = {};
    for (const account of demoAccounts) {
      let user = await User.findOne({ phone: account.phone });
      if (user && (user.name !== account.name || user.role !== account.role))
        throw new Error('A demo account conflicts with an existing user');
      if (!user) {
        const password = randomBytes(18).toString('base64url');
        user = await User.create({ ...account, password });
        console.log(`New local demo login (${account.role}): ${account.phone} / ${password}`);
      }
      users[account.phone] = user;
      console.log(`Ready: ${account.role} — ${account.phone}`);
    }

    const teams = [];
    for (const definition of teamDefinitions) {
      let team = await Team.findOne({ owner: { $in: [users['103']._id, users['101']._id] }, shortName: definition.shortName });
      const players = makePlayers(definition.code, definition.names, definition.tester);
      if (definition.tester) players[0].user = users['101']._id;
      if (!team) team = await Team.create({
        owner: users['101']._id, name: definition.name, shortName: definition.shortName, players,
      });
      teams.push(team);
    }

    const host = users['101']._id;
    const title = 'Demo Match \u2014 Gully Warriors vs Street Strikers';
    let match = await Match.findOne({ host, title });
    if (!match) match = await Match.create({
      host, title, teamA: teams[0]._id, teamB: teams[1]._id,
      overs: 5, venue: 'Gully Cricket Demo Ground', status: 'toss',
    });

    console.log(`Demo match ready: ${match._id}`);
  } catch (error) {
    console.error(`Could not seed demo users: ${error.name}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDemoUsers();
