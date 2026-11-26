import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'

export default function Tournaments() {
  const [tournaments, setTournaments] = useState([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()
  const canHost = ['tester', 'host', 'admin'].includes(user?.role)

  useEffect(() => {
    axios.get('/api/tournaments').then(r => setTournaments(r.data)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const statusColor = { upcoming: 'var(--text3)', live: 'var(--red)', completed: 'var(--green-light)' }

  return (
    <div className="page-wide" style={{ paddingTop: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 40, marginBottom: 4 }}>LEAGUES</h1>
          <p style={{ color: 'var(--text2)', fontSize: 14 }}>Local tournaments & brackets</p>
        </div>
        {canHost && (
          <Link to="/tournaments/create" className="btn btn-primary btn-sm">➕ NEW LEAGUE</Link>
        )}
      </div>

      {loading && <div style={{ textAlign: 'center', padding: 40, color: 'var(--text3)' }}>Loading...</div>}

      {!loading && tournaments.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🏆</div>
          <p style={{ color: 'var(--text2)' }}>No leagues yet. Create one!</p>
          {user && <Link to="/tournaments/create" className="btn btn-primary" style={{ marginTop: 16, display: 'inline-flex' }}>CREATE LEAGUE</Link>}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {tournaments.map(t => (
          <div key={t._id} className="card">
            <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              {t.logo
                ? <img src={t.logo} alt="" style={{ width: 56, height: 56, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }} />
                : <div style={{ width: 56, height: 56, borderRadius: 10, background: 'var(--surface2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, flexShrink: 0 }}>🏆</div>
              }
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: 20 }}>{t.name}</h3>
                  <span style={{ fontSize: 12, fontWeight: 700, color: statusColor[t.status] }}>{t.status?.toUpperCase()}</span>
                </div>
                <p style={{ color: 'var(--text3)', fontSize: 13, margin: '4px 0' }}>{t.description}</p>
                <div style={{ fontSize: 12, color: 'var(--text3)' }}>
                  {t.teams?.length || 0} teams • {t.overs} overs • {t.format} {t.venue && `• ${t.venue}`}
                </div>

                {/* Points table preview */}
                {t.pointsTable?.length > 0 && (
                  <div style={{ marginTop: 12, background: 'var(--surface2)', borderRadius: 8, padding: '8px 12px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: 0, fontSize: 11, fontWeight: 700, color: 'var(--text3)', marginBottom: 6, letterSpacing: '0.06em' }}>
                      <span>TEAM</span><span>W</span><span>L</span><span>PTS</span>
                    </div>
                    {[...t.pointsTable].sort((a, b) => b.points - a.points).slice(0, 4).map((row, i) => (
                      <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: 0, fontSize: 13, padding: '4px 0', borderTop: '1px solid var(--border)' }}>
                        <span style={{ fontWeight: 600 }}>{row.team?.name || 'Team'}</span>
                        <span style={{ paddingLeft: 12, color: 'var(--green-light)' }}>{row.won}</span>
                        <span style={{ paddingLeft: 12, color: 'var(--red)' }}>{row.lost}</span>
                        <span style={{ paddingLeft: 12, fontFamily: 'Bebas Neue', fontSize: 18 }}>{row.points}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
