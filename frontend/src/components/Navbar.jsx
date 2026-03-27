import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Hide navbar on live scorecard (public viewer)
  if (location.pathname.startsWith('/live/')) return null

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <nav style={{
      background: 'var(--bg2)',
      borderBottom: '1px solid var(--border)',
      padding: '0 16px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: 56,
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      <Link to={user ? '/dashboard' : '/'} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 24 }}>🏏</span>
        <span style={{ fontFamily: 'Bebas Neue', fontSize: 22, letterSpacing: '0.1em', color: 'var(--green-light)' }}>
          GULLY CRICKET
        </span>
      </Link>

      {user ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Link to="/leaderboard" style={{ color: 'var(--text2)', fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            🏆 Board
          </Link>
          <Link to="/tournaments" style={{ color: 'var(--text2)', fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            🎽 Leagues
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {user.profilePhoto
              ? <img src={user.profilePhoto} alt="" style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--green)' }} />
              : <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700 }}>{user.name?.[0]}</div>
            }
            <button onClick={handleLogout} className="btn btn-outline btn-sm">Out</button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/login" className="btn btn-outline btn-sm">Login</Link>
          <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
        </div>
      )}
    </nav>
  )
}
