import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import axios from 'axios'

export default function PlayerProfile() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    axios.get(`/api/players/${id}`).then(r => setData(r.data)).catch(() => setNotFound(true))
  }, [id])

  if (notFound) return <div className="page" style={{ textAlign: 'center', paddingTop: 60, color: 'var(--text3)' }}>Player not found</div>
  if (!data) return <div className="page" style={{ textAlign: 'center', paddingTop: 60, color: 'var(--text3)' }}>Loading...</div>

  const { user } = data
  const s = user.stats

  const avg = s.innings - s.notOuts > 0 ? (s.runs / (s.innings - s.notOuts)).toFixed(1) : s.runs
  const sr = s.ballsFaced > 0 ? ((s.runs / s.ballsFaced) * 100).toFixed(1) : 0
  const economy = s.oversBowled > 0 ? (s.runsConceded / s.oversBowled).toFixed(2) : 0

  return (
    <div className="page" style={{ paddingTop: 24 }}>
      {/* Profile header */}
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        {user.profilePhoto
          ? <img src={user.profilePhoto} alt="" style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--green)', marginBottom: 12 }} />
          : <div style={{ width: 96, height: 96, borderRadius: '50%', background: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, fontWeight: 700, margin: '0 auto 12px' }}>{user.name?.[0]}</div>
        }
        <h1 style={{ fontSize: 36, color: 'var(--text)' }}>{user.name.toUpperCase()}</h1>
        {user.dob && <p style={{ color: 'var(--text3)', fontSize: 13 }}>Born: {new Date(user.dob).toLocaleDateString('en-IN')}</p>}
      </div>

      {/* Summary row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 20 }}>
        {[
          { label: 'MATCHES', value: s.matches },
          { label: 'RUNS', value: s.runs },
          { label: 'WICKETS', value: s.wickets },
        ].map(st => (
          <div key={st.label} className="card" style={{ textAlign: 'center', padding: '14px 8px' }}>
            <div style={{ fontFamily: 'Bebas Neue', fontSize: 32, color: 'var(--green-light)' }}>{st.value}</div>
            <div style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 700, letterSpacing: '0.08em' }}>{st.label}</div>
          </div>
        ))}
      </div>

      {/* Batting */}
      <div className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 22, marginBottom: 16, color: 'var(--green-light)' }}>🏏 BATTING</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[
            { label: 'Innings', value: s.innings },
            { label: 'Average', value: avg },
            { label: 'Strike Rate', value: sr },
            { label: 'Highest Score', value: s.highestScore },
            { label: 'Fifties', value: s.fifties },
            { label: 'Hundreds', value: s.hundreds },
            { label: 'Fours', value: s.fours },
            { label: 'Sixes', value: s.sixes },
          ].map(st => (
            <div key={st.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text3)', fontSize: 14 }}>{st.label}</span>
              <span style={{ fontWeight: 700, fontFamily: 'Bebas Neue', fontSize: 20 }}>{st.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Bowling */}
      <div className="card">
        <h2 style={{ fontSize: 22, marginBottom: 16, color: 'var(--green-light)' }}>🎯 BOWLING</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[
            { label: 'Overs', value: s.oversBowled },
            { label: 'Wickets', value: s.wickets },
            { label: 'Economy', value: economy },
            { label: 'Maidens', value: s.maidens },
            { label: 'Runs Given', value: s.runsConceded },
            { label: 'Best', value: s.bestBowling },
          ].map(st => (
            <div key={st.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text3)', fontSize: 14 }}>{st.label}</span>
              <span style={{ fontWeight: 700, fontFamily: 'Bebas Neue', fontSize: 20 }}>{st.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
