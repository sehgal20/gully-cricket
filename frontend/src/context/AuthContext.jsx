import { createContext, useContext, useState, useEffect } from 'react'
import axios from 'axios'

const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    const restore = async () => {
      try {
        const stored = JSON.parse(localStorage.getItem('cricket_user') || 'null')
        if (typeof stored?.token !== 'string') return
        axios.defaults.headers.common['Authorization'] = `Bearer ${stored.token}`
        const { data } = await axios.get('/api/auth/me', { signal: controller.signal })
        if (!controller.signal.aborted) setUser({ ...data, token: stored.token })
      } catch (err) {
        if (!controller.signal.aborted) {
          if (err.response?.status === 401 || err instanceof SyntaxError) localStorage.removeItem('cricket_user')
          delete axios.defaults.headers.common['Authorization']
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    restore()
    return () => controller.abort()
  }, [])

  const login = (userData) => {
    setUser(userData)
    localStorage.setItem('cricket_user', JSON.stringify(userData))
    axios.defaults.headers.common['Authorization'] = `Bearer ${userData.token}`
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('cricket_user')
    delete axios.defaults.headers.common['Authorization']
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
