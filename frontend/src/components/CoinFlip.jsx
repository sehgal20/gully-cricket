import { useState } from 'react'

export default function CoinFlip({ onFlip, onResult }) {
  const [flipping, setFlipping] = useState(false)
  const [result, setResult] = useState(null)
  const [called, setCalled] = useState(null)

  const flip = async (call) => {
    if (flipping) return
    setCalled(call)
    setFlipping(true)
    setResult(null)

    try {
      const [outcome] = await Promise.all([
        onFlip(call),
        new Promise(resolve => setTimeout(resolve, 1800)),
      ])
      setResult(outcome)
      onResult({ won: call === outcome })
    } catch {
      setCalled(null)
    } finally {
      setFlipping(false)
    }
  }

  return (
    <div style={{ textAlign: 'center' }}>
      {/* Coin */}
      <div style={{ margin: '32px auto', width: 120, height: 120, position: 'relative' }}>
        <div style={{
          width: 120, height: 120, borderRadius: '50%',
          background: flipping
            ? 'conic-gradient(var(--gold), var(--gold-dark), var(--gold))'
            : result
              ? (result === 'heads' ? 'var(--gold)' : 'var(--surface2)')
              : 'var(--gold)',
          border: '4px solid var(--gold-dark)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 48,
          boxShadow: '0 0 32px rgba(245,197,24,0.3)',
          animation: flipping ? 'coinSpin 0.3s linear infinite' : 'none',
          transition: 'background 0.3s',
        }}>
          {flipping ? '🪙' : result === 'heads' ? '👑' : result === 'tails' ? '🏏' : '🪙'}
        </div>
      </div>

      <style>{`@keyframes coinSpin { from { transform: rotateY(0deg); } to { transform: rotateY(360deg); } }`}</style>

      {!result && !flipping && (
        <>
          <p style={{ color: 'var(--text2)', marginBottom: 20, fontSize: 16 }}>Choose heads or tails to toss</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button className="btn btn-gold" onClick={() => flip('heads')} style={{ minWidth: 120 }}>
              👑 Heads
            </button>
            <button className="btn btn-outline" onClick={() => flip('tails')} style={{ minWidth: 120 }}>
              🏏 Tails
            </button>
          </div>
        </>
      )}

      {flipping && (
        <p style={{ color: 'var(--gold)', fontSize: 18, fontWeight: 700, letterSpacing: '0.1em' }}>
          FLIPPING...
        </p>
      )}

      {result && !flipping && (
        <div style={{ animation: 'fadeIn 0.4s ease' }}>
          <p style={{ fontSize: 28, fontFamily: 'Bebas Neue', letterSpacing: '0.1em', color: called === result ? 'var(--green-light)' : 'var(--red)', marginBottom: 4 }}>
            {result.toUpperCase()}!
          </p>
          <p style={{ color: called === result ? 'var(--green-light)' : 'var(--red)', fontSize: 16, fontWeight: 600 }}>
            {called === result ? '✅ You won the toss!' : '❌ You lost the toss'}
          </p>
        </div>
      )}

      <style>{`@keyframes fadeIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }`}</style>
    </div>
  )
}
