import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import CreateMatch from './pages/CreateMatch'
import AddTeams from './pages/AddTeams'
import Toss from './pages/Toss'
import LiveScoring from './pages/LiveScoring'
import LiveScorecard from './pages/LiveScorecard'
import PlayerProfile from './pages/PlayerProfile'
import Leaderboard from './pages/Leaderboard'
import Tournaments from './pages/Tournaments'
import CreateTournament from './pages/CreateTournament'

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth()
  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: 24, color: '#25a254' }}>🏏 Loading...</div>
  return user ? children : <Navigate to="/login" />
}

function AppRoutes() {
  const { user, loading } = useAuth()
  if (loading) return <p className="page">Loading...</p>
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
        <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <Register />} />
        <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/match/create" element={<PrivateRoute><CreateMatch /></PrivateRoute>} />
        <Route path="/match/:matchId/teams" element={<PrivateRoute><AddTeams /></PrivateRoute>} />
        <Route path="/match/:matchId/toss" element={<PrivateRoute><Toss /></PrivateRoute>} />
        <Route path="/match/:matchId/score" element={<PrivateRoute><LiveScoring /></PrivateRoute>} />
        <Route path="/live/:shareCode" element={<LiveScorecard />} />
        <Route path="/player/:id" element={<PlayerProfile />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/tournaments" element={<Tournaments />} />
        <Route path="/tournaments/create" element={<PrivateRoute><CreateTournament /></PrivateRoute>} />
        <Route path="/" element={<Navigate to={user ? '/dashboard' : '/login'} />} />
      </Routes>
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
