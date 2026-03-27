export default function ScoreButtons({ onBall, disabled }) {
  const buttons = [
    { label: '0', value: { type: 'normal', runs: 0 }, style: { background: 'var(--surface2)', color: 'var(--text2)' } },
    { label: '1', value: { type: 'normal', runs: 1 }, style: { background: 'var(--surface2)', color: 'var(--text)' } },
    { label: '2', value: { type: 'normal', runs: 2 }, style: { background: 'var(--surface2)', color: 'var(--text)' } },
    { label: '3', value: { type: 'normal', runs: 3 }, style: { background: 'var(--surface2)', color: 'var(--text)' } },
    { label: '4', value: { type: 'normal', runs: 4, isFour: true }, style: { background: '#1a4a8a', color: '#60a5fa', fontWeight: 800 } },
    { label: '6', value: { type: 'normal', runs: 6, isSix: true }, style: { background: '#4a1a1a', color: '#f87171', fontWeight: 800 } },
    { label: 'WIDE', value: { type: 'wide', runs: 0 }, style: { background: '#2a2a1a', color: 'var(--gold)' } },
    { label: 'NO BALL', value: { type: 'noball', runs: 0 }, style: { background: '#2a2a1a', color: 'var(--gold)' } },
    { label: 'BYE', value: { type: 'bye', runs: 1 }, style: { background: 'var(--surface)', color: 'var(--text3)' } },
    { label: 'LEG BYE', value: { type: 'legbye', runs: 1 }, style: { background: 'var(--surface)', color: 'var(--text3)' } },
    { label: 'WICKET', value: { type: 'normal', runs: 0, isWicket: true }, style: { background: 'var(--red)', color: '#fff', fontWeight: 800 } },
  ]

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(4, 1fr)',
      gap: 8,
    }}>
      {buttons.map((btn) => (
        <button
          key={btn.label}
          disabled={disabled}
          onClick={() => onBall(btn.value)}
          style={{
            ...btn.style,
            border: '1px solid var(--border)',
            borderRadius: 10,
            padding: '14px 8px',
            fontSize: btn.label === 'WIDE' || btn.label === 'NO BALL' || btn.label === 'LEG BYE' ? 11 : 20,
            fontFamily: 'Bebas Neue, sans-serif',
            letterSpacing: '0.05em',
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.5 : 1,
            transition: 'transform 0.1s, opacity 0.2s',
            gridColumn: btn.label === 'WICKET' ? 'span 2' : 'span 1',
          }}
          onMouseDown={(e) => { if (!disabled) e.currentTarget.style.transform = 'scale(0.95)' }}
          onMouseUp={(e) => { e.currentTarget.style.transform = 'scale(1)' }}
        >
          {btn.label}
        </button>
      ))}
    </div>
  )
}
