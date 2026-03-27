import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const [form, setForm] = useState({ name: '', phone: '', password: '', dob: '' })
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handlePhoto = (e) => {
    const f = e.target.files[0]
    if (f) { setPhoto(f); setPreview(URL.createObjectURL(f)) }
  }

  const handle = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => v && fd.append(k, v))
      if (photo) fd.append('profilePhoto', photo)
      const { data } = await axios.post('/api/auth/register', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      login(data)
      toast.success('Account created! Welcome to Gully Cricket 🏏')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page" style={{ paddingTop: 32 }}>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <h1 style={{ fontSize: 40, color: 'var(--green-light)' }}>JOIN THE GAME</h1>
        <p style={{ color: 'var(--text2)' }}>Create your player profile</p>
      </div>

      <div className="card">
        {/* Photo Upload */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <label style={{ cursor: 'pointer' }}>
            <div style={{
              width: 90, height: 90, borderRadius: '50%', margin: '0 auto 8px',
              background: 'var(--surface2)', border: '2px dashed var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              overflow: 'hidden', fontSize: 32,
            }}>
              {preview ? <img src={preview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : '📸'}
            </div>
            <span style={{ fontSize: 13, color: 'var(--text3)' }}>Upload profile photo (optional)</span>
            <input type="file" accept="image/*" onChange={handlePhoto} style={{ display: 'none' }} />
          </label>
        </div>

        <form onSubmit={handle}>
          <div className="form-group">
            <label className="label">Full Name *</label>
            <input placeholder="Your name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="label">Phone Number *</label>
            <input type="tel" placeholder="10-digit mobile number" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="label">Date of Birth</label>
            <input type="date" value={form.dob} onChange={e => setForm({ ...form, dob: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="label">Password *</label>
            <input type="password" placeholder="Create a password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required minLength={6} />
          </div>
          <button className="btn btn-primary" style={{ width: '100%', marginTop: 8 }} disabled={loading}>
            {loading ? 'Creating account...' : 'CREATE ACCOUNT →'}
          </button>
        </form>
        <p style={{ textAlign: 'center', marginTop: 20, color: 'var(--text3)', fontSize: 14 }}>
          Already playing? <Link to="/login" style={{ color: 'var(--green-light)', fontWeight: 600 }}>Login here</Link>
        </p>
      </div>
    </div>
  )
}
