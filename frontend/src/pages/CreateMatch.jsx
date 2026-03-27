import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'

export default function CreateMatch() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', overs: 10, venue: '', scheduledAt: '' })
  const [loading, setLoading] = useState(false)

  const handle = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      // Create placeholder teams first, then attach
      const teamARes = await axios.post('/api/teams', {
        name: 'Team A', shortName: 'TMA', players: []
      }, { headers: { 'Content-Type': 'application/json' } })
      const teamBRes = await axios.post('/api/teams', {
        name: 'Team B', shortName: 'TMB', players: []
      }, { headers: { 'Content-Type': 'application/json' } })

      const { data } = await axios.post('/api/matches', {
        ...form,
        teamA: teamARes.data._id,
        teamB: teamBRes.data._id,
      })
      toast.success('Match created!')
      navigate(`/match/${data._id}/teams`, { state: { match: data, teamAId: teamARes.data._id, teamBId: teamBRes.data._id } })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create match')
    } finally {
      setLoading(false)
    }
  }

  const overOptions = [5, 6, 8, 10, 12, 15, 20]

  return (
    <div className="page" style={{ paddingTop: 24 }}>
      <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: 'var(--text2)', marginBottom: 20, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
        ← BACK
      </button>

      <h1 style={{ fontSize: 36, marginBottom: 6 }}>HOST A MATCH</h1>
      <p style={{ color: 'var(--text2)', marginBottom: 28, fontSize: 14 }}>Set up the match details</p>

      <div className="card">
        <form onSubmit={handle}>
          <div className="form-group">
            <label className="label">Match Title (optional)</label>
            <input
              placeholder="e.g. Friday Evening Classic"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="label">Number of Overs *</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {overOptions.map(o => (
                <button type="button" key={o}
                  onClick={() => setForm({ ...form, overs: o })}
                  style={{
                    padding: '12px 8px',
                    border: `2px solid ${form.overs === o ? 'var(--green-light)' : 'var(--border)'}`,
                    borderRadius: 8,
                    background: form.overs === o ? 'var(--green-dark)' : 'var(--surface2)',
                    color: form.overs === o ? 'var(--green-light)' : 'var(--text2)',
                    fontFamily: 'Bebas Neue',
                    fontSize: 22,
                    cursor: 'pointer',
                  }}>
                  {o}
                </button>
              ))}
              <input
                type="number"
                min={1} max={50}
                placeholder="Other"
                value={!overOptions.includes(form.overs) ? form.overs : ''}
                onChange={e => setForm({ ...form, overs: Number(e.target.value) })}
                style={{ gridColumn: 'span 1', textAlign: 'center' }}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="label">Venue / Ground Name</label>
            <input
              placeholder="e.g. Nehru Park Ground, Sector 12"
              value={form.venue}
              onChange={e => setForm({ ...form, venue: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="label">Date & Time</label>
            <input
              type="datetime-local"
              value={form.scheduledAt}
              onChange={e => setForm({ ...form, scheduledAt: e.target.value })}
            />
          </div>

          <button className="btn btn-primary" style={{ width: '100%', marginTop: 12 }} disabled={loading || !form.overs}>
            {loading ? 'Setting up...' : 'NEXT: ADD TEAMS →'}
          </button>
        </form>
      </div>
    </div>
  )
}
