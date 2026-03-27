import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'

export default function CreateTournament() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', description: '', overs: 10, venue: '', format: 'league', startDate: '', endDate: '' })
  const [logo, setLogo] = useState(null)
  const [logoPreview, setLogoPreview] = useState(null)
  const [teams, setTeams] = useState([{ name: '', shortName: '' }])
  const [loading, setLoading] = useState(false)

  const addTeam = () => setTeams(prev => [...prev, { name: '', shortName: '' }])
  const updateTeam = (i, field, val) => setTeams(prev => prev.map((t, idx) => idx === i ? { ...t, [field]: val } : t))
  const removeTeam = (i) => setTeams(prev => prev.filter((_, idx) => idx !== i))

  const handleLogo = (e) => {
    const f = e.target.files[0]
    if (f) { setLogo(f); setLogoPreview(URL.createObjectURL(f)) }
  }

  const handle = async (e) => {
    e.preventDefault()
    if (teams.filter(t => t.name).length < 2) return toast.error('Add at least 2 teams')
    setLoading(true)
    try {
      // Create teams first
      const createdTeams = []
      for (const t of teams.filter(t => t.name)) {
        const fd = new FormData()
        fd.append('name', t.name)
        fd.append('shortName', t.shortName || t.name.slice(0, 4).toUpperCase())
        fd.append('players', JSON.stringify([]))
        const { data } = await axios.post('/api/teams', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
        createdTeams.push(data._id)
      }

      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => v && fd.append(k, v))
      fd.append('teams', JSON.stringify(createdTeams))
      if (logo) fd.append('logo', logo)

      await axios.post('/api/tournaments', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      toast.success('League created! 🏆')
      navigate('/tournaments')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create league')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page" style={{ paddingTop: 24 }}>
      <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: 'var(--text2)', marginBottom: 20, fontSize: 14, cursor: 'pointer' }}>← BACK</button>
      <h1 style={{ fontSize: 36, marginBottom: 28 }}>CREATE LEAGUE</h1>

      <form onSubmit={handle}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <label style={{ cursor: 'pointer' }}>
            <div style={{ width: 80, height: 80, borderRadius: 16, margin: '0 auto 8px', background: 'var(--surface2)', border: '2px dashed var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', fontSize: 36 }}>
              {logoPreview ? <img src={logoPreview} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : '🏆'}
            </div>
            <span style={{ fontSize: 12, color: 'var(--text3)' }}>League logo (optional)</span>
            <input type="file" accept="image/*" onChange={handleLogo} style={{ display: 'none' }} />
          </label>
        </div>

        <div className="card" style={{ marginBottom: 16 }}>
          <div className="form-group">
            <label className="label">League Name *</label>
            <input placeholder="e.g. Sector 12 Summer Cup" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="label">Description</label>
            <input placeholder="Brief description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="label">Overs</label>
              <input type="number" min={1} max={50} value={form.overs} onChange={e => setForm({ ...form, overs: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="label">Format</label>
              <select value={form.format} onChange={e => setForm({ ...form, format: e.target.value })}>
                <option value="league">League</option>
                <option value="knockout">Knockout</option>
                <option value="league+knockout">League + Knockout</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="label">Venue</label>
            <input placeholder="Ground name / location" value={form.venue} onChange={e => setForm({ ...form, venue: e.target.value })} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="label">Start Date</label>
              <input type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="label">End Date</label>
              <input type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} />
            </div>
          </div>
        </div>

        {/* Teams */}
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: 20 }}>TEAMS</h3>
            <button type="button" className="btn btn-outline btn-sm" onClick={addTeam}>+ ADD TEAM</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {teams.map((team, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input placeholder={`Team ${i + 1} name`} value={team.name} onChange={e => updateTeam(i, 'name', e.target.value)} style={{ flex: 2 }} />
                <input placeholder="Short (e.g. RCB)" maxLength={5} value={team.shortName} onChange={e => updateTeam(i, 'shortName', e.target.value.toUpperCase())} style={{ flex: 1 }} />
                {teams.length > 2 && (
                  <button type="button" onClick={() => removeTeam(i)} style={{ background: 'none', border: 'none', color: 'var(--red)', cursor: 'pointer', fontSize: 20 }}>×</button>
                )}
              </div>
            ))}
          </div>
        </div>

        <button type="submit" className="btn btn-gold" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Creating...' : '🏆 CREATE LEAGUE'}
        </button>
      </form>
    </div>
  )
}
