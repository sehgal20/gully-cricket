import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const [form, setForm] = useState({ phone: '', password: '' })
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handle = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { data } = await axios.post('/api/auth/login', form)
      login(data)
      toast.success(`Welcome back, ${data.name}!`)
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: 'calc(100vh - 56px)' }}>
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <div style={{ fontSize: 56, marginBottom: 8 }}>🏏</div>
        <h1 style={{ fontSize: 48, color: 'var(--green-light)' }}>GULLY CRICKET</h1>
        <p style={{ color: 'var(--text2)', fontSize: 15 }}>Your local league, live on your phone</p>
      </div>

      <div className="card">
        <h2 style={{ fontSize: 28, marginBottom: 24 }}>LOGIN</h2>
        <form onSubmit={handle}>
          <div className="form-group">
            <label className="label">Phone Number</label>
            <input
              type="tel"
              placeholder="Enter your phone number"
              value={form.phone}
              onChange={e => setForm({ ...form, phone: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label className="label">Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>
          <button className="btn btn-primary" style={{ width: '100%', marginTop: 8 }} disabled={loading}>
            {loading ? 'Logging in...' : 'LOGIN →'}
          </button>

        </form>
        <p style={{ textAlign: 'center', marginTop: 20, color: 'var(--text3)', fontSize: 14 }}>
          No account? <Link to="/register" style={{ color: 'var(--green-light)', fontWeight: 600 }}>Register here</Link>
        </p>
      </div>
    </div>
  )
}
