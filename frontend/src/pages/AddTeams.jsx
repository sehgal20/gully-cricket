import { useState } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import PlayerLookup from '../components/PlayerLookup'

const EMPTY_PLAYER = { phone: '', isRegistered: false, guestName: '', guestDob: '' }

export default function AddTeams() {
  const { matchId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { teamAId, teamBId } = location.state || {}

  const [step, setStep] = useState(0) // 0 = Team A, 1 = Team B
  const [loading, setLoading] = useState(false)

  const [teams, setTeams] = useState([
    { id: teamAId, name: '', shortName: '', logo: null, logoPreview: null, players: Array(11).fill(null).map(() => ({ ...EMPTY_PLAYER })) },
    { id: teamBId, name: '', shortName: '', logo: null, logoPreview: null, players: Array(11).fill(null).map(() => ({ ...EMPTY_PLAYER })) },
  ])

  const current = teams[step]

  const updateTeam = (field, val) => {
    setTeams(prev => prev.map((t, i) => i === step ? { ...t, [field]: val } : t))
  }

  const handleLogo = (e) => {
    const f = e.target.files[0]
    if (f) updateTeam('logo', f)
    if (f) updateTeam('logoPreview', URL.createObjectURL(f))
  }

  const setPlayer = (idx, data) => {
    setTeams(prev => prev.map((t, i) => {
      if (i !== step) return t
      const players = [...t.players]
      players[idx] = data
      return { ...t, players }
    }))
  }

  const submitTeam = async () => {
    if (!current.name) return toast.error('Team name is required')
    const filledPlayers = current.players.filter(p => p?.phone)
    if (filledPlayers.length < 2) return toast.error('Add at least 2 players')

    setLoading(true)
    try {
      const fd = new FormData()
      fd.append('name', current.name)
      fd.append('shortName', current.shortName || current.name.slice(0, 4).toUpperCase())
      fd.append('players', JSON.stringify(filledPlayers))
      if (current.logo) fd.append('logo', current.logo)

      const { data: savedTeam } = await axios.post(`/api/teams`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      await axios.patch(`/api/matches/${matchId}/teams`, {
        slot: step === 0 ? 'teamA' : 'teamB',
        teamId: savedTeam._id,
      })

      if (step === 0) {
        // Reset Team B players so they don't carry over Team A's data
        setTeams(prev => prev.map((t, i) =>
          i === 1 ? { ...t, players: Array(11).fill(null).map(() => ({ ...EMPTY_PLAYER })) } : t
        ))
        setStep(1)
        toast.success('Team A saved! Now add Team B')
      } else {
        toast.success('Both teams saved!')
        navigate(`/match/${matchId}/toss`)
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save team')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page" style={{ paddingTop: 20 }}>
      {/* Steps indicator */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24, alignItems: 'center' }}>
        {['TEAM A', 'TEAM B'].map((label, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
            <div style={{
              width: 28, height: 28, borderRadius: '50%',
              background: i === step ? 'var(--green)' : i < step ? 'var(--green-dark)' : 'var(--surface2)',
              border: `2px solid ${i === step ? 'var(--green-light)' : 'var(--border)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 13, fontWeight: 700, color: i <= step ? '#fff' : 'var(--text3)',
            }}>{i < step ? '✓' : i + 1}</div>
            <span style={{ fontSize: 13, fontWeight: 700, color: i === step ? 'var(--text)' : 'var(--text3)' }}>{label}</span>
            {i < 1 && <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />}
          </div>
        ))}
      </div>

      <h1 style={{ fontSize: 32, marginBottom: 20 }}>
        ADD <span style={{ color: 'var(--green-light)' }}>TEAM {step === 0 ? 'A' : 'B'}</span>
      </h1>

      <fieldset disabled={loading} style={{ display: 'contents' }}>
        {/* Team details */}
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
            <label style={{ cursor: 'pointer', flexShrink: 0 }}>
              <div style={{
                width: 64, height: 64, borderRadius: 12,
                background: 'var(--surface2)', border: '2px dashed var(--border)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                overflow: 'hidden', fontSize: 28,
              }}>
                {current.logoPreview ? <img src={current.logoPreview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : '🛡️'}
              </div>
              <input type="file" accept="image/*" onChange={handleLogo} style={{ display: 'none' }} />
            </label>
            <div style={{ flex: 1 }}>
              <input
                placeholder="Team name *"
                value={current.name}
                onChange={e => updateTeam('name', e.target.value)}
                style={{ marginBottom: 8 }}
              />
              <input
                placeholder="Short name (max 5 chars) e.g. RCB"
                value={current.shortName}
                maxLength={5}
                onChange={e => updateTeam('shortName', e.target.value.toUpperCase())}
              />
            </div>
          </div>
        </div>

        {/* Players */}
        <h2 style={{ fontSize: 22, marginBottom: 12 }}>PLAYERS <span style={{ fontSize: 13, color: 'var(--text3)', fontFamily: 'Rajdhani' }}>Enter phone to auto-fetch profile</span></h2>
        <div key={step} style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
          {current.players.map((_, idx) => (
            <PlayerLookup key={idx} index={idx} onPlayerSet={setPlayer} initialData={current.players[idx]} />
          ))}
        </div>
      </fieldset>

      <button className="btn btn-primary" style={{ width: '100%' }} onClick={submitTeam} disabled={loading}>
        {loading ? 'Saving...' : step === 0 ? 'SAVE TEAM A → ADD TEAM B' : 'SAVE TEAM B → GO TO TOSS'}
      </button>
    </div>
  )
}
