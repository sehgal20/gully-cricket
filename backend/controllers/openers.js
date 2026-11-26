const Team = require('../models/Team');

const playerReference = (player) => ({
  player: player.user || null,
  guestName: player.guestName || '',
  phone: player.phone,
});

async function getOpeners(battingTeamId, bowlingTeamId, striker, nonStriker, bowler) {
  if (striker === nonStriker) return null;
  const [battingTeam, bowlingTeam] = await Promise.all([
    Team.findById(battingTeamId), Team.findById(bowlingTeamId),
  ]);
  const first = battingTeam?.players.find((player) => player.phone === striker);
  const second = battingTeam?.players.find((player) => player.phone === nonStriker);
  const openingBowler = bowlingTeam?.players.find((player) => player.phone === bowler);
  if (!first || !second || !openingBowler) return null;
  return {
    batting: [{ ...playerReference(first), battingOrder: 1 }, { ...playerReference(second), battingOrder: 2 }],
    bowling: [playerReference(openingBowler)],
  };
}

module.exports = { getOpeners, playerReference };
