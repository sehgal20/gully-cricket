import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const { user } = useAuth()
  const [matches, setMatches] = useState([])
  const [demoMatch, setDemoMatch] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    axios.get('/api/matches/my').then(r => setMatches(r.data)).catch(() => {}).finally(() => setLoading(false))
    axios.get('/api/matches/demo').then(r => setDemoMatch(r.data)).catch(() => {})
  }, [])

  const statusColor = { upcoming: 'var(--text3)', toss: 'var(--gold)', live: 'var(--red)', innings_break: 'var(--gold)', completed: 'var(--green-light)', abandoned: 'var(--red)' }
  const statusLabel = { upcoming: 'UPCOMING', toss: 'TOSS', live: '🔴 LIVE', innings_break: 'BREAK', completed: 'COMPLETED', abandoned: 'ABANDONED' }

  return (
    <div className="page" style={{ paddingTop: 24 }}>
      {/* Welcome */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 36 }}>WELCOME, <span style={{ color: 'var(--green-light)' }}>{user?.name?.split(' ')[0].toUpperCase()}</span></h1>
        <p style={{ color: 'var(--text2)', fontSize: 14 }}>
          {user?.role === 'player' ? 'Follow the live action from the stands.' : "Ready to get today's match underway?"}
        </p>
      </div>

      {/* Stats cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 28 }}>
        {[
          { label: 'RUNS', value: user?.stats?.runs || 0, icon: '🏏' },
          { label: 'WICKETS', value: user?.stats?.wickets || 0, icon: '🎯' },
          { label: 'MATCHES', value: user?.stats?.matches || 0, icon: '📋' },
          { label: 'SIXES', value: user?.stats?.sixes || 0, icon: '💥' },
        ].map(s => (
          <div key={s.label} className="card" style={{ textAlign: 'center', padding: '16px 12px' }}>
            <div style={{ fontSize: 24, marginBottom: 4 }}>{s.icon}</div>
            <div style={{ fontFamily: 'Bebas Neue', fontSize: 32, color: 'var(--green-light)' }}>{s.value}</div>
            <div style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 700, letterSpacing: '0.08em' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {demoMatch && (
        <Link to={`/live/${demoMatch.shareCode}`} className="card" style={{ display: 'block', marginBottom: 24, textDecoration: 'none', border: '1px solid var(--green-light)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--green-light)', fontWeight: 700, letterSpacing: '0.08em', marginBottom: 6 }}>PUBLIC MATCH • {demoMatch.status?.toUpperCase()}</div>
              <div style={{ color: 'var(--text)', fontWeight: 700 }}>{demoMatch.teamA?.name} vs {demoMatch.teamB?.name}</div>
              <div style={{ color: 'var(--text3)', fontSize: 12, marginTop: 4 }}>{demoMatch.overs} overs • {demoMatch.venue}</div>
            </div>
            <span className="btn btn-outline btn-sm">VIEW MATCH →</span>
          </div>
        </Link>
      )}

      {/* Quick actions */}
      {['tester', 'host', 'admin'].includes(user?.role) && (
        <div style={{ display: 'flex', gap: 10, marginBottom: 28 }}>
          <Link to="/match/create" className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
            ➕ HOST MATCH
          </Link>
          <Link to="/tournaments/create" className="btn btn-outline" style={{ flex: 1, justifyContent: 'center' }}>
            🏆 NEW LEAGUE
          </Link>
        </div>
      )}

      {/* My Matches */}
      <h2 style={{ fontSize: 24, marginBottom: 14 }}>MY MATCHES</h2>
      {loading && <p style={{ color: 'var(--text3)' }}>Loading matches...</p>}
      {!loading && matches.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🏏</div>
          <p style={{ color: 'var(--text2)' }}>No matches yet. Host your first one!</p>
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {matches.map(m => (
          <div key={m._id} className="card" style={{ cursor: 'pointer' }}
            onClick={() => {
              if (m.status === 'live') navigate(`/match/${m._id}/score`)
              else if (m.status === 'toss' || m.status === 'innings_break') navigate(`/match/${m._id}/toss`)
              else if (m.status === 'upcoming') navigate(`/match/${m._id}/teams`)
              else navigate(`/live/${m.shareCode}`)
            }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>
                  {m.teamA?.shortName || m.teamA?.name} vs {m.teamB?.shortName || m.teamB?.name}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text3)' }}>
                  {m.overs} overs • {m.venue || 'Venue TBD'} • {new Date(m.scheduledAt || m.createdAt).toLocaleDateString('en-IN')}
                </div>
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, color: statusColor[m.status] }}>
                {statusLabel[m.status]}
              </span>
            </div>
            {m.result?.description && (
              <div style={{ marginTop: 8, fontSize: 13, color: 'var(--gold)', fontWeight: 600 }}>
                🏆 {m.result.description}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
