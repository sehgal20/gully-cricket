import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import CoinFlip from '../components/CoinFlip'

export default function Toss() {
  const { matchId } = useParams()
  const navigate = useNavigate()
  const [match, setMatch] = useState(null)
  const [tossWinner, setTossWinner] = useState(null)
  const [step, setStep] = useState('call') // 'call' | 'choose' | 'openers'
  const [openers, setOpeners] = useState({ striker: '', nonStriker: '', bowler: '' })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    axios.get(`/api/matches/${matchId}`)
      .then(({ data }) => {
        if (['live', 'completed'].includes(data.match.status)) {
          navigate(`/match/${matchId}/score`, { replace: true })
          return
        }
        setMatch(data.match)
        if (data.match.status === 'innings_break' || data.match.toss?.choice) {
          setStep('openers')
        } else if (data.match.toss?.winner) {
          setTossWinner(data.match.toss.winner === data.match.teamA?._id ? data.match.teamA : data.match.teamB)
          setStep('choose')
        }
      })
      .catch(err => {
        console.error('getMatch error:', err.response?.data || err.message)
        toast.error('Match not found')
      })
  }, [matchId, navigate])

  const flipCoin = async (calledBy) => {
    try {
      const { data } = await axios.post(`/api/matches/${matchId}/toss`, { calledBy })
      return data.tossResult
    } catch (err) {
      toast.error(err.response?.data?.message || 'Toss failed')
      throw err
    }
  }

  const handleCoinResult = ({ won }) => {
    const winner = won ? match.teamA : match.teamB
    setTossWinner(winner)
    setTimeout(() => setStep('choose'), 1500)
  }

  const handleChoice = async (c) => {
    setLoading(true)
    try {
      await axios.post(`/api/matches/${matchId}/toss`, { choice: c })
      const updated = await axios.get(`/api/matches/${matchId}`)
      setMatch(updated.data.match)
      setStep('openers')
    } catch {
      toast.error('Toss failed')
    } finally {
      setLoading(false)
    }
  }

  const startMatch = async () => {
    if (!openers.striker || !openers.nonStriker || !openers.bowler)
      return toast.error('Select striker, non-striker and opening bowler')
    setLoading(true)
    try {
      if (match.status === 'innings_break') {
        await axios.post('/api/score/innings2', { matchId, ...openers })
      } else {
        await axios.post(`/api/matches/${matchId}/start`, openers)
      }
      toast.success('Match started! 🏏')
      navigate(`/match/${matchId}/score`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start match')
    } finally {
      setLoading(false)
    }
  }

  if (!match) return <div className="page" style={{ textAlign: 'center', paddingTop: 80, color: 'var(--text3)' }}>Loading match...</div>

  // battingFirst and bowlingFirst are now resolved as full team objects by the backend
  const battingTeam = match.status === 'innings_break' ? match.bowlingFirst : match.battingFirst || match.teamA
  const bowlingTeam = match.status === 'innings_break' ? match.battingFirst : match.bowlingFirst || match.teamB
  const battingPlayers = battingTeam?.players || []
  const bowlingPlayers = bowlingTeam?.players || []

  const PlayerSelect = ({ label, value, players, onChange }) => (
    <div className="form-group">
      <label className="label">{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)}>
        <option value="">-- Select player --</option>
        {players.map((p, i) => (
          <option key={i} value={p.phone}>
            {p.user?.name || p.guestName || p.phone}
          </option>
        ))}
      </select>
    </div>
  )

  return (
    <div className="page" style={{ paddingTop: 24 }}>
      <h1 style={{ fontSize: 40, marginBottom: 4 }}>THE TOSS</h1>
      <p style={{ color: 'var(--text2)', marginBottom: 28 }}>
        {match.teamA?.name} vs {match.teamB?.name}
      </p>

      {step === 'call' && (
        <div className="card">
          <p style={{ textAlign: 'center', color: 'var(--text2)', marginBottom: 8 }}>
            <strong style={{ color: 'var(--gold)' }}>{match.teamA?.name}</strong> calls the toss
          </p>
          <CoinFlip onFlip={flipCoin} onResult={handleCoinResult} />
        </div>
      )}

      {step === 'choose' && (
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🏆</div>
          <h2 style={{ fontSize: 28, color: 'var(--gold)', marginBottom: 8 }}>
            {tossWinner?.name} WON THE TOSS!
          </h2>
          <p style={{ color: 'var(--text2)', marginBottom: 28 }}>Choose to bat or bowl first</p>
          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn btn-primary" style={{ flex: 1, fontSize: 18 }} onClick={() => handleChoice('bat')} disabled={loading}>
              🏏 BAT FIRST
            </button>
            <button className="btn btn-outline" style={{ flex: 1, fontSize: 18 }} onClick={() => handleChoice('bowl')} disabled={loading}>
              🎯 BOWL FIRST
            </button>
          </div>
        </div>
      )}

      {step === 'openers' && (
        <div className="card">
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <span className="badge badge-green" style={{ marginBottom: 8 }}>
              {battingTeam?.name} BATTING
            </span>
          </div>

          <h3 style={{ fontSize: 20, marginBottom: 16 }}>SELECT OPENING PLAYERS</h3>

          <PlayerSelect
            label={`Opening Batsman (On Strike) — ${battingTeam?.name}`}
            value={openers.striker}
            players={battingPlayers}
            onChange={v => setOpeners(o => ({ ...o, striker: v }))}
          />
          <PlayerSelect
            label={`Opening Batsman (Non-Strike) — ${battingTeam?.name}`}
            value={openers.nonStriker}
            players={battingPlayers.filter(p => p.phone !== openers.striker)}
            onChange={v => setOpeners(o => ({ ...o, nonStriker: v }))}
          />
          <PlayerSelect
            label={`Opening Bowler — ${bowlingTeam?.name}`}
            value={openers.bowler}
            players={bowlingPlayers}
            onChange={v => setOpeners(o => ({ ...o, bowler: v }))}
          />

          <button className="btn btn-gold" style={{ width: '100%', marginTop: 16, fontSize: 16 }}
            onClick={startMatch} disabled={loading}>
            {loading ? 'Starting...' : match.status === 'innings_break' ? 'START SECOND INNINGS' : '🏏 START THE MATCH!'}
          </button>
        </div>
      )}
    </div>
  )
}
