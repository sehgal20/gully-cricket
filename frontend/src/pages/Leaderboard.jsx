import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

export default function Leaderboard() {
  const [tab, setTab] = useState('batting')
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const endpoint = tab === 'batting' ? '/api/leaderboard/batting' : tab === 'bowling' ? '/api/leaderboard/bowling' : '/api/leaderboard/sixes'
    axios.get(endpoint).then(r => setData(r.data)).catch(() => {}).finally(() => setLoading(false))
  }, [tab])

  const tabs = [
    { key: 'batting', label: '🏏 Top Scorers' },
    { key: 'bowling', label: '🎯 Wicket Takers' },
    { key: 'sixes', label: '💥 Six Hitters' },
  ]

  const getValue = (player) => {
    if (tab === 'batting') return `${player.stats?.runs || 0} runs`
    if (tab === 'bowling') return `${player.stats?.wickets || 0} wkts`
    return `${player.stats?.sixes || 0} sixes`
  }

  const getSub = (player) => {
    if (tab === 'batting') {
      const avg = player.stats?.innings > player.stats?.notOuts ? (player.stats.runs / (player.stats.innings - player.stats.notOuts)).toFixed(1) : player.stats?.runs || 0
      return `Avg: ${avg} • SR: ${player.stats?.ballsFaced > 0 ? ((player.stats.runs / player.stats.ballsFaced) * 100).toFixed(0) : 0}`
    }
    if (tab === 'bowling') return `Econ: ${player.stats?.oversBowled > 0 ? (player.stats.runsConceded / player.stats.oversBowled).toFixed(2) : 0}`
    return `${player.stats?.matches || 0} matches`
  }

  const rankColors = ['var(--gold)', '#C0C0C0', '#CD7F32']

  return (
    <div className="page-wide" style={{ paddingTop: 24 }}>
      <h1 style={{ fontSize: 40, marginBottom: 4 }}>LEADERBOARD</h1>
      <p style={{ color: 'var(--text2)', marginBottom: 24, fontSize: 14 }}>Local cricket's finest</p>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`btn ${tab === t.key ? 'btn-primary' : 'btn-outline'} btn-sm`}>
            {t.label}
          </button>
        ))}
      </div>

      {loading && <div style={{ textAlign: 'center', padding: 40, color: 'var(--text3)' }}>Loading...</div>}

      {!loading && data.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📊</div>
          <p style={{ color: 'var(--text2)' }}>No data yet. Play some matches!</p>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {data.map((player, i) => (
          <Link key={player._id} to={`/player/${player._id}`}
            style={{ textDecoration: 'none' }}>
            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', transition: 'border-color 0.2s' }}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--green-light)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>

              {/* Rank */}
              <div style={{ fontFamily: 'Bebas Neue', fontSize: 24, minWidth: 32, color: rankColors[i] || 'var(--text3)', textAlign: 'center' }}>
                {i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}
              </div>

              {/* Avatar */}
              {player.profilePhoto
                ? <img src={player.profilePhoto} alt="" style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                : <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--green-dark)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 18, flexShrink: 0 }}>{player.name?.[0]}</div>
              }

              {/* Info */}
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{player.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text3)' }}>{getSub(player)}</div>
              </div>

              {/* Value */}
              <div style={{ fontFamily: 'Bebas Neue', fontSize: 28, color: 'var(--green-light)', textAlign: 'right' }}>
                {getValue(player)}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
