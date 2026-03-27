import { useEffect, useState, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import axios from 'axios'
import io from 'socket.io-client'

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export default function LiveScorecard() {
  const { shareCode } = useParams()
  const [match, setMatch] = useState(null)
  const [innings, setInnings] = useState([])
  const [tab, setTab] = useState('score') // 'score' | 'batting' | 'bowling'
  const [notFound, setNotFound] = useState(false)
  const socketRef = useRef(null)

  useEffect(() => {
    fetchData()
    socketRef.current = io(SOCKET_URL)
    socketRef.current.on('ball_update', ({ innings: updatedInnings, match: updatedMatch }) => {
      if (updatedMatch) setMatch(updatedMatch)
      if (updatedInnings) setInnings(prev => {
        const idx = prev.findIndex(i => i._id === updatedInnings._id)
        if (idx >= 0) { const copy = [...prev]; copy[idx] = updatedInnings; return copy }
        return [...prev, updatedInnings]
      })
    })
    return () => socketRef.current?.disconnect()
  }, [shareCode])

  const fetchData = async () => {
    try {
      const { data } = await axios.get(`/api/matches/live/${shareCode}`)
      setMatch(data.match)
      setInnings(data.innings)
      socketRef.current?.emit('join_match', data.match._id)
    } catch { setNotFound(true) }
  }

  if (notFound) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
      <div style={{ fontSize: 64 }}>🏏</div>
      <h2 style={{ fontFamily: 'Bebas Neue', fontSize: 32, color: 'var(--text2)' }}>MATCH NOT FOUND</h2>
      <Link to="/" className="btn btn-outline">GO HOME</Link>
    </div>
  )

  if (!match) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ color: 'var(--text3)', fontFamily: 'Bebas Neue', fontSize: 24 }}>LOADING MATCH...</p>
    </div>
  )

  const currentInnings = innings.find(i => !i.isCompleted) || innings[innings.length - 1]
  const inn1 = innings.find(i => i.inningsNumber === 1)
  const inn2 = innings.find(i => i.inningsNumber === 2)
  const isLive = match.status === 'live'
  const isCompleted = match.status === 'completed'

  const getTeamName = (teamId) => {
    if (!teamId) return ''
    const tid = teamId?._id || teamId
    if (String(match.teamA?._id || match.teamA) === String(tid)) return match.teamA?.name || 'Team A'
    return match.teamB?.name || 'Team B'
  }

  const getTeamLogo = (teamId) => {
    const tid = teamId?._id || teamId
    if (String(match.teamA?._id || match.teamA) === String(tid)) return match.teamA?.logo
    return match.teamB?.logo
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', fontFamily: 'Rajdhani, sans-serif', color: 'var(--text)' }}>
      {/* Hero Header */}
      <div style={{ background: 'linear-gradient(160deg, var(--green-dark) 0%, #0b0e0d 80%)', padding: '24px 16px 0' }}>
        <div style={{ maxWidth: 480, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <span style={{ fontFamily: 'Bebas Neue', fontSize: 20, color: 'var(--green-light)', letterSpacing: '0.1em' }}>🏏 GULLY CRICKET</span>
            {isLive && <span className="badge badge-live">🔴 LIVE</span>}
            {isCompleted && <span className="badge badge-green">COMPLETED</span>}
            {!isLive && !isCompleted && <span className="badge badge-gray">{match.status?.toUpperCase()}</span>}
          </div>

          {/* Teams */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <TeamBlock name={match.teamA?.name} logo={match.teamA?.logo} inn={inn1 && String(inn1.battingTeam) === String(match.teamA?._id) ? inn1 : inn2} />
            <div style={{ textAlign: 'center', padding: '0 12px' }}>
              <div style={{ fontFamily: 'Bebas Neue', fontSize: 22, color: 'var(--text3)' }}>VS</div>
              {match.venue && <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>📍 {match.venue}</div>}
            </div>
            <TeamBlock name={match.teamB?.name} logo={match.teamB?.logo} inn={inn1 && String(inn1.battingTeam) === String(match.teamB?._id) ? inn1 : inn2} right />
          </div>

          {/* Result */}
          {isCompleted && match.result?.description && (
            <div style={{ background: 'rgba(245,197,24,0.15)', border: '1px solid var(--gold)', borderRadius: 10, padding: '10px 16px', marginBottom: 16, textAlign: 'center' }}>
              <span style={{ color: 'var(--gold)', fontWeight: 700, fontSize: 16 }}>🏆 {match.result.description}</span>
            </div>
          )}

          {/* Target info */}
          {inn2 && !inn2.isCompleted && inn2.target && (
            <div style={{ background: 'rgba(26,122,60,0.2)', borderRadius: 10, padding: '10px 16px', marginBottom: 16, textAlign: 'center' }}>
              <span style={{ color: 'var(--green-light)', fontWeight: 700 }}>
                Target: {inn2.target} • Need {inn2.target - inn2.totalRuns} runs in {(match.overs * 6 - inn2.totalBalls)} balls
              </span>
            </div>
          )}

          {/* Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
            {['score', 'batting', 'bowling'].map(t => (
              <button key={t} onClick={() => setTab(t)}
                style={{
                  flex: 1, padding: '12px 0', border: 'none',
                  background: 'none', cursor: 'pointer',
                  color: tab === t ? 'var(--green-light)' : 'var(--text3)',
                  borderBottom: tab === t ? '2px solid var(--green-light)' : '2px solid transparent',
                  fontFamily: 'Bebas Neue', fontSize: 16, letterSpacing: '0.08em',
                }}>
                {t.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: 480, margin: '0 auto', padding: '16px' }}>
        {tab === 'score' && currentInnings && (
          <div>
            <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text3)', marginBottom: 12 }}>
              CURRENT INNINGS — {getTeamName(currentInnings.battingTeam)}
            </p>
            {/* Batsmen on crease */}
            {currentInnings.batting.filter(b => !b.isOut).slice(0, 2).map((bat, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ color: 'var(--gold)', width: 12 }}>{bat.phone === currentInnings.currentBatsmen?.onStrike ? '▶' : ''}</span>
                  <span style={{ fontWeight: 600 }}>{bat.player?.name || bat.guestName || bat.phone}</span>
                  {bat.phone === currentInnings.currentBatsmen?.onStrike && <span style={{ fontSize: 11, color: 'var(--text3)' }}>*</span>}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontFamily: 'Bebas Neue', fontSize: 22 }}>{bat.runs}</span>
                  <span style={{ color: 'var(--text3)', fontSize: 14, marginLeft: 4 }}>({bat.balls})</span>
                  <div style={{ fontSize: 11, color: 'var(--text3)' }}>SR: {bat.balls > 0 ? ((bat.runs / bat.balls) * 100).toFixed(0) : 0}</div>
                </div>
              </div>
            ))}

            {/* Current bowler */}
            {currentInnings.currentBowler && (() => {
              const b = currentInnings.bowling.find(b => b.phone === currentInnings.currentBowler)
              if (!b) return null
              return (
                <div style={{ marginTop: 16 }}>
                  <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text3)', marginBottom: 8 }}>CURRENT BOWLER</p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0' }}>
                    <span style={{ fontWeight: 600 }}>{b.player?.name || b.guestName || b.phone}</span>
                    <span style={{ fontFamily: 'Bebas Neue', fontSize: 18, color: 'var(--text2)' }}>
                      {b.overs}.{b.balls} — {b.wickets}/{b.runs}
                    </span>
                  </div>
                </div>
              )
            })()}
          </div>
        )}

        {tab === 'batting' && innings.map(inn => (
          <div key={inn._id} style={{ marginBottom: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ fontSize: 18, color: 'var(--green-light)' }}>{getTeamName(inn.battingTeam)} BATTING</h3>
              <span style={{ fontFamily: 'Bebas Neue', fontSize: 20 }}>{inn.totalRuns}/{inn.totalWickets} ({Math.floor(inn.totalBalls / 6)}.{inn.totalBalls % 6})</span>
            </div>
            <div style={{ background: 'var(--surface)', borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto auto', gap: 0, padding: '8px 12px', background: 'var(--surface2)', fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', color: 'var(--text3)' }}>
                <span>BATTER</span><span>R</span><span>B</span><span>4s</span><span>6s</span>
              </div>
              {inn.batting.map((bat, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto auto', gap: 0, padding: '10px 12px', borderTop: '1px solid var(--border)', fontSize: 14 }}>
                  <div>
                    <span style={{ fontWeight: 600 }}>{bat.player?.name || bat.guestName || bat.phone}</span>
                    {bat.isOut && <div style={{ fontSize: 11, color: 'var(--text3)' }}>{bat.dismissal || 'out'}</div>}
                    {!bat.isOut && <div style={{ fontSize: 11, color: 'var(--green-light)' }}>not out</div>}
                  </div>
                  <span style={{ fontFamily: 'Bebas Neue', fontSize: 18, paddingLeft: 8 }}>{bat.runs}</span>
                  <span style={{ color: 'var(--text3)', paddingLeft: 8 }}>{bat.balls}</span>
                  <span style={{ color: '#60a5fa', paddingLeft: 8 }}>{bat.fours}</span>
                  <span style={{ color: '#f87171', paddingLeft: 8 }}>{bat.sixes}</span>
                </div>
              ))}
              <div style={{ padding: '10px 12px', borderTop: '1px solid var(--border)', fontSize: 13, color: 'var(--text3)' }}>
                Extras: {(inn.extras?.wides || 0) + (inn.extras?.noBalls || 0) + (inn.extras?.byes || 0) + (inn.extras?.legByes || 0)}
                <span style={{ marginLeft: 8 }}>(W: {inn.extras?.wides || 0}, NB: {inn.extras?.noBalls || 0})</span>
              </div>
            </div>
          </div>
        ))}

        {tab === 'bowling' && innings.map(inn => (
          <div key={inn._id} style={{ marginBottom: 28 }}>
            <h3 style={{ fontSize: 18, color: 'var(--green-light)', marginBottom: 10 }}>{getTeamName(inn.bowlingTeam)} BOWLING</h3>
            <div style={{ background: 'var(--surface)', borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto auto', padding: '8px 12px', background: 'var(--surface2)', fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', color: 'var(--text3)' }}>
                <span>BOWLER</span><span>O</span><span>M</span><span>R</span><span>W</span>
              </div>
              {inn.bowling.map((bowl, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto auto', padding: '10px 12px', borderTop: '1px solid var(--border)', fontSize: 14 }}>
                  <span style={{ fontWeight: 600 }}>{bowl.player?.name || bowl.guestName || bowl.phone}</span>
                  <span style={{ paddingLeft: 8 }}>{bowl.overs}.{bowl.balls}</span>
                  <span style={{ paddingLeft: 8, color: 'var(--text3)' }}>{bowl.maidens}</span>
                  <span style={{ paddingLeft: 8 }}>{bowl.runs}</span>
                  <span style={{ paddingLeft: 8, color: 'var(--red)', fontFamily: 'Bebas Neue', fontSize: 18 }}>{bowl.wickets}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{ textAlign: 'center', padding: '24px 16px', borderTop: '1px solid var(--border)', marginTop: 24 }}>
        <Link to="/register" style={{ color: 'var(--green-light)', fontWeight: 700, fontSize: 14 }}>
          🏏 Join Gully Cricket — Track your career stats
        </Link>
      </div>
    </div>
  )
}

function TeamBlock({ name, logo, inn, right }) {
  const runs = inn?.totalRuns ?? '-'
  const wickets = inn?.totalWickets ?? ''
  const overs = inn ? `${Math.floor((inn.totalBalls || 0) / 6)}.${(inn.totalBalls || 0) % 6}` : ''

  return (
    <div style={{ textAlign: right ? 'right' : 'left', flex: 1 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexDirection: right ? 'row-reverse' : 'row' }}>
        {logo
          ? <img src={logo} alt="" style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', border: '2px solid var(--border)' }} />
          : <div style={{ width: 44, height: 44, borderRadius: 8, background: 'var(--surface2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>🛡️</div>
        }
        <div>
          <div style={{ fontWeight: 700, fontSize: 14 }}>{name}</div>
          {inn && <div style={{ fontFamily: 'Bebas Neue', fontSize: 28, lineHeight: 1 }}>{runs}{wickets !== '' ? `/${wickets}` : ''}</div>}
          {overs && <div style={{ fontSize: 11, color: 'var(--text3)' }}>({overs} ov)</div>}
        </div>
      </div>
    </div>
  )
}
