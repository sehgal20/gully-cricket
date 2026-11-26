import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import Scoreboard from '../components/Scoreboard'
import ScoreButtons from '../components/ScoreButtons'
import { QRCodeSVG } from 'qrcode.react'

export default function LiveScoring() {
  const { matchId } = useParams()
  const navigate = useNavigate()
  const [match, setMatch] = useState(null)
  const [innings, setInnings] = useState(null)
  const [allInnings, setAllInnings] = useState([])
  const [lastBall, setLastBall] = useState(null)
  const [showQR, setShowQR] = useState(false)
  const [showWicketModal, setShowWicketModal] = useState(false)
  const [showOverModal, setShowOverModal] = useState(false)
  const [wicketData, setWicketData] = useState({ wicketType: 'bowled', newBatsman: '' })
  const [nextBowler, setNextBowler] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchMatch()
  }, [matchId])

  const fetchMatch = async () => {
    try {
      const { data } = await axios.get(`/api/matches/${matchId}`)
      setMatch(data.match)
      setAllInnings(data.innings)
      setShowOverModal(data.needsBowler)
      const current = data.innings.find(i => !i.isCompleted)
      setInnings(current || data.innings[data.innings.length - 1])
    } catch { toast.error('Failed to load match') }
  }

  const handleBall = async (ballData) => {
    if (!innings || loading) return
    if (ballData.isWicket) {
      setWicketData(prev => ({ ...prev, pendingBall: ballData }))
      setShowWicketModal(true)
      return
    }
    await submitBall(ballData)
  }

  const submitBall = async (ballData, extra = {}) => {
    setLoading(true)
    try {
      const payload = {
        matchId,
        inningsId: innings._id,
        expectedVersion: innings.__v || 0,
        ...ballData,
        ...extra,
      }
      const { data } = await axios.post('/api/score/ball', payload)
      setLastBall(data.ball)
      setInnings(data.innings)
      setAllInnings(prev => prev.map(entry => entry._id === data.innings._id ? data.innings : entry))
      setMatch(prev => ({ ...prev, ...data.match, teamA: prev.teamA, teamB: prev.teamB }))

      // Check if over complete
      const newTotalBalls = data.innings.totalBalls
      const isOverComplete = !ballData._skipBall && newTotalBalls > 0 && newTotalBalls % 6 === 0 && !['wide', 'noball'].includes(ballData.type)
      if (isOverComplete && !data.innings.isCompleted) {
        setShowOverModal(true)
      }
      if (data.innings.isCompleted && data.match.status === 'innings_break') {
        toast.success('Innings complete! Starting 2nd innings setup...')
        setTimeout(() => navigate(`/match/${matchId}/toss`), 2000)
      }
      if (data.match.status === 'completed') {
        toast.success(`Match completed! ${data.match.result?.description}`)
        setTimeout(() => navigate(`/live/${data.match.shareCode}`), 2500)
      }
      return true
    } catch (err) {
      if (err.response?.status === 409) await fetchMatch()
      toast.error(err.response?.data?.message || 'Failed to record ball')
    } finally {
      setLoading(false)
    }
  }

  const confirmWicket = async () => {
    const { pendingBall, wicketType, newBatsman } = wicketData
    if (loading || !await submitBall(pendingBall, { isWicket: true, wicketType, newBatsmanPhone: newBatsman })) return
    setShowWicketModal(false)
    setWicketData({ wicketType: 'bowled', newBatsman: '' })
  }

  const confirmNewOver = async () => {
    if (!nextBowler) return toast.error('Select next bowler')
    if (loading || !await submitBall({ type: 'normal', runs: 0, _skipBall: true, newBowlerPhone: nextBowler })) return
    setShowOverModal(false)
    setNextBowler('')
  }

  if (!match || !innings) return (
    <div className="page" style={{ textAlign: 'center', paddingTop: 80 }}>
      <div style={{ fontSize: 32, marginBottom: 16 }}>🏏</div>
      <p style={{ color: 'var(--text3)' }}>Loading match...</p>
    </div>
  )

  const shareUrl = `${window.location.origin}/live/${match.shareCode}`
  const battingTeam = String(innings.battingTeam) === String(match.teamA?._id) ? match.teamA : match.teamB
  const bowlingTeam = String(innings.battingTeam) === String(match.teamA?._id) ? match.teamB : match.teamA
  const notYetBatted = battingTeam?.players?.filter(p => !innings.batting.find(b => b.phone === p.phone)) || []
  const bowlers = bowlingTeam?.players?.filter(p => p.phone !== innings.currentBowler) || []

  return (
    <div className="page" style={{ paddingBottom: 40 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <span className="badge badge-live">🔴 LIVE</span>
          <h2 style={{ fontSize: 20, marginTop: 6 }}>{match.teamA?.name} vs {match.teamB?.name}</h2>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-outline btn-sm" onClick={() => setShowQR(v => !v)}>📱 Share</button>
        </div>
      </div>

      {/* QR Code share panel */}
      {showQR && (
        <div className="card" style={{ marginBottom: 16, textAlign: 'center' }}>
          <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 12 }}>Share this link for live scoring</p>
          <QRCodeSVG value={shareUrl} size={140} bgColor="transparent" fgColor="#e8f0e9" style={{ margin: '0 auto 12px' }} />
          <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: 'var(--green-light)', wordBreak: 'break-all' }}>
            {shareUrl}
          </div>
          <button className="btn btn-outline btn-sm" style={{ marginTop: 10 }}
            onClick={() => { navigator.clipboard.writeText(shareUrl); toast.success('Link copied!') }}>
            📋 Copy Link
          </button>
        </div>
      )}

      {/* Scoreboard */}
      <div style={{ marginBottom: 16 }}>
        <Scoreboard match={match} innings={allInnings} currentInnings={innings} />
      </div>

      {/* Last ball commentary */}
      {lastBall && (
        <div style={{ background: 'var(--surface2)', borderRadius: 10, padding: '10px 14px', marginBottom: 16, border: '1px solid var(--border)' }}>
          <span style={{ fontSize: 12, color: 'var(--text3)', fontWeight: 700 }}>LAST BALL: </span>
          <span style={{ color: lastBall.isSix ? '#f87171' : lastBall.isFour ? '#60a5fa' : lastBall.isWicket ? 'var(--red)' : 'var(--text2)', fontWeight: 600 }}>
            {lastBall.commentary}
          </span>
        </div>
      )}

      {/* Score Buttons */}
      <div style={{ marginBottom: 16 }}>
        <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text3)', marginBottom: 10 }}>TAP TO RECORD BALL</p>
        <ScoreButtons onBall={handleBall} disabled={loading || innings.isCompleted || showOverModal} />
      </div>

      {/* Wicket Modal */}
      {showWicketModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 200, display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ background: 'var(--bg2)', borderRadius: '20px 20px 0 0', padding: 24, width: '100%', maxWidth: 480, margin: '0 auto', border: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: 24, color: 'var(--red)', marginBottom: 20 }}>⚡ WICKET!</h3>
            <div className="form-group">
              <label className="label">Dismissal Type</label>
              <select value={wicketData.wicketType} onChange={e => setWicketData(p => ({ ...p, wicketType: e.target.value }))}>
                {['bowled', 'caught', 'lbw', 'runout', 'stumped', 'hitwicket'].map(t => (
                  <option key={t} value={t}>{t.toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="label">Next Batsman</label>
              <select value={wicketData.newBatsman} onChange={e => setWicketData(p => ({ ...p, newBatsman: e.target.value }))}>
                <option value="">-- Select next batsman --</option>
                {notYetBatted.map((p, i) => (
                  <option key={i} value={p.phone}>{p.user?.name || p.guestName || p.phone}</option>
                ))}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowWicketModal(false)}>Cancel</button>
              <button className="btn btn-danger" style={{ flex: 1 }} onClick={confirmWicket} disabled={loading}>CONFIRM OUT</button>
            </div>
          </div>
        </div>
      )}

      {/* New Over Modal */}
      {showOverModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 200, display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ background: 'var(--bg2)', borderRadius: '20px 20px 0 0', padding: 24, width: '100%', maxWidth: 480, margin: '0 auto', border: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: 24, color: 'var(--gold)', marginBottom: 20 }}>🏏 OVER COMPLETE!</h3>
            <div className="form-group">
              <label className="label">Select Next Bowler</label>
              <select value={nextBowler} onChange={e => setNextBowler(e.target.value)}>
                <option value="">-- Select bowler --</option>
                {bowlers.map((p, i) => (
                  <option key={i} value={p.phone}>{p.user?.name || p.guestName || p.phone}</option>
                ))}
              </select>
              {bowlers.length === 0 && (
                <p style={{ color: 'var(--red)', fontSize: 13 }}>No other bowlers are in this team roster. Add another player to continue.</p>
              )}
            </div>
            <button className="btn btn-gold" style={{ width: '100%' }} onClick={confirmNewOver} disabled={loading || !nextBowler}>
              START NEXT OVER →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
