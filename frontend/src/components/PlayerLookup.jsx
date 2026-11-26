import { useState, useEffect, useRef } from 'react'
import axios from 'axios'

export default function PlayerLookup({ index, onPlayerSet, initialData }) {
  const [phone, setPhone] = useState(initialData?.phone || '')
  const [status, setStatus] = useState(null) // null | 'found' | 'new' | 'loading'
  const [player, setPlayer] = useState(initialData || null)
  const [guestName, setGuestName] = useState(initialData?.guestName || '')
  const request = useRef(null)
  const [guestDob, setGuestDob] = useState(initialData?.guestDob || '')

  // Sync parent state on mount so pre-filled players pass validation
  useEffect(() => {
    if (initialData?.phone) {
      onPlayerSet(index, initialData)
      if (initialData.isRegistered) setStatus('found')
      else if (initialData.guestName) setStatus('new')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => () => request.current?.abort(), [])

  const lookup = async (val) => {
    const controller = new AbortController()
    request.current = controller
    setStatus('loading')
    try {
      const res = await axios.get(`/api/players/lookup/${encodeURIComponent(val)}`, { signal: controller.signal })
      if (controller.signal.aborted) return
      if (res.data.exists) {
        setPlayer(res.data.user)
        setStatus('found')
        onPlayerSet(index, { ...res.data.user, phone: val, isRegistered: true })
      } else {
        setStatus('new')
        setPlayer(null)
        onPlayerSet(index, { phone: val, isRegistered: false, guestName: '', guestDob: '' })
      }
    } catch (err) {
      if (controller.signal.aborted) return
      if (err.response?.status === 404) {
        setStatus('new')
        onPlayerSet(index, { phone: val, isRegistered: false, guestName: '', guestDob: '' })
      } else {
        setStatus('error')
      }
    }
  }

  const handlePhone = (e) => {
    const val = e.target.value.replace(/[^0-9]/g, '')
    request.current?.abort()
    setPhone(val)
    setPlayer(null)
    setGuestName('')
    setGuestDob('')
    setStatus(null)
    onPlayerSet(index, { phone: '' })
    if (val.length === 10) lookup(val)
  }

  const handleGuestField = (field, val) => {
    if (field === 'name') setGuestName(val)
    if (field === 'dob') setGuestDob(val)
    onPlayerSet(index, { phone, isRegistered: false, guestName: field === 'name' ? val : guestName, guestDob: field === 'dob' ? val : guestDob })
  }

  return (
    <div style={{ background: 'var(--surface2)', borderRadius: 10, padding: 14, border: '1px solid var(--border)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <span style={{ fontFamily: 'Bebas Neue', fontSize: 18, color: 'var(--text3)' }}>#{index + 1}</span>
        <input
          placeholder="Player's phone number"
          value={phone}
          onChange={handlePhone}
          maxLength={15}
          style={{ flex: 1 }}
        />
      </div>

      {status === 'error' && <p>Could not look up this player. Try editing the number again.</p>}

      {status === 'loading' && <p style={{ fontSize: 13, color: 'var(--text3)' }}>🔍 Looking up player...</p>}

      {status === 'found' && player && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0' }}>
          {player.profilePhoto
            ? <img src={player.profilePhoto} alt="" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} />
            : <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>{player.name?.[0]}</div>
          }
          <div>
            <div style={{ fontWeight: 700, color: 'var(--green-light)' }}>✅ {player.name}</div>
            <div style={{ fontSize: 12, color: 'var(--text3)' }}>
              {player.stats?.runs || 0} runs • {player.stats?.wickets || 0} wkts • {player.stats?.matches || 0} matches
            </div>
          </div>
        </div>
      )}

      {status === 'new' && (
        <div style={{ marginTop: 8 }}>
          <p style={{ fontSize: 12, color: 'var(--gold)', marginBottom: 8 }}>⚠️ New player – enter details</p>
          <input placeholder="Player name *" value={guestName} onChange={(e) => handleGuestField('name', e.target.value)} style={{ marginBottom: 8 }} />
          <input type="date" placeholder="Date of birth" value={guestDob} onChange={(e) => handleGuestField('dob', e.target.value)} />
        </div>
      )}
    </div>
  )
}