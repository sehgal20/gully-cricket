export default function Scoreboard({ match, innings, currentInnings }) {
  const inn = currentInnings || innings?.[innings?.length - 1]
  if (!inn) return null

  const battingTeam = match?.teamA?._id === inn?.battingTeam || match?.teamA === inn?.battingTeam
    ? match?.teamA : match?.teamB

  const totalBalls = inn.totalBalls || 0
  const completedOvers = Math.floor(totalBalls / 6)
  const ballsInOver = totalBalls % 6
  const oversDisplay = `${completedOvers}.${ballsInOver}`

  const crr = totalBalls > 0
    ? ((inn.totalRuns / totalBalls) * 6).toFixed(2)
    : '0.00'

  const striker = inn.batting?.find(b => b.phone === inn.currentBatsmen?.onStrike)
  const nonStriker = inn.batting?.find(b => b.phone === inn.currentBatsmen?.nonStrike)
  const bowler = inn.bowling?.find(b => b.phone === inn.currentBowler)

  return (
    <div style={{ background: 'var(--bg2)', borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid var(--border)' }}>
      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg, var(--green-dark), var(--green))', padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 13, opacity: 0.8, fontWeight: 600, letterSpacing: '0.05em' }}>
              {inn.inningsNumber === 1 ? '1ST INNINGS' : '2ND INNINGS'}
              {inn.target && <span style={{ marginLeft: 8, background: 'rgba(0,0,0,0.3)', padding: '2px 8px', borderRadius: 4 }}>TARGET: {inn.target}</span>}
            </div>
            <div style={{ fontFamily: 'Bebas Neue', fontSize: 42, lineHeight: 1, marginTop: 4 }}>
              {inn.totalRuns}/{inn.totalWickets}
            </div>
            <div style={{ fontSize: 14, opacity: 0.85 }}>
              {oversDisplay} OV &nbsp;•&nbsp; CRR: {crr}
              {inn.target && ` • Need ${Math.max(0, inn.target - inn.totalRuns)}`}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 13, opacity: 0.7, fontWeight: 600 }}>EXTRAS</div>
            <div style={{ fontFamily: 'Bebas Neue', fontSize: 28 }}>
              {(inn.extras?.wides || 0) + (inn.extras?.noBalls || 0) + (inn.extras?.byes || 0) + (inn.extras?.legByes || 0)}
            </div>
            <div style={{ fontSize: 11, opacity: 0.7 }}>
              W:{inn.extras?.wides || 0} NB:{inn.extras?.noBalls || 0} B:{inn.extras?.byes || 0}
            </div>
          </div>
        </div>
      </div>

      {/* Batsmen */}
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text3)', marginBottom: 8 }}>BATTING</div>
        {[striker, nonStriker].filter(Boolean).map((bat, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color: 'var(--gold)', fontSize: 12 }}>{bat.phone === inn.currentBatsmen?.onStrike ? '▶' : ''}</span>
              <span style={{ fontWeight: 600 }}>
                {bat.player?.name || bat.guestName || bat.phone}
              </span>
              {bat.isOut && <span style={{ color: 'var(--red)', fontSize: 11 }}>OUT</span>}
            </div>
            <div style={{ textAlign: 'right', fontFamily: 'Bebas Neue', fontSize: 18 }}>
              {bat.runs}
              <span style={{ fontSize: 13, color: 'var(--text3)', marginLeft: 4 }}>({bat.balls})</span>
              {bat.fours > 0 && <span style={{ fontSize: 11, color: '#60a5fa', marginLeft: 8 }}>4s:{bat.fours}</span>}
              {bat.sixes > 0 && <span style={{ fontSize: 11, color: '#f87171', marginLeft: 6 }}>6s:{bat.sixes}</span>}
            </div>
          </div>
        ))}
      </div>

      {/* Bowler */}
      {bowler && (
        <div style={{ padding: '10px 16px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text3)', marginBottom: 6 }}>BOWLING</div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 600 }}>{bowler.player?.name || bowler.guestName || bowler.phone}</span>
            <span style={{ fontFamily: 'Bebas Neue', fontSize: 16, color: 'var(--text2)' }}>
              {bowler.overs}.{bowler.balls} - {bowler.wickets}/{bowler.runs}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
