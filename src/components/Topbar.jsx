// src/components/Topbar.jsx
export default function Topbar({ title, lastUpdated, loading, onRefresh, onRunAnalysis, btcPrice, change24h }) {
  const isUp = parseFloat(change24h) >= 0
  return (
    <div style={{ height: 56, background: '#0a1020', borderBottom: '1px solid #1a2840', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', flexShrink: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 15, fontWeight: 500, color: '#e2e8f0' }}>{title}</span>
        {btcPrice && (
          <>
            <span style={{ color: '#1a2840', margin: '0 2px' }}>·</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>
              ${btcPrice.toLocaleString()}
            </span>
            <span style={{ fontSize: 12, fontWeight: 500, color: isUp ? '#10b981' : '#ef4444' }}>
              {isUp ? '+' : ''}{change24h}%
            </span>
          </>
        )}
        {lastUpdated && (
          <>
            <span style={{ color: '#1a2840', margin: '0 2px' }}>·</span>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          </>
        )}
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <Btn onClick={onRefresh} disabled={loading}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10"/>
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
          </svg>
          {loading ? 'Loading...' : 'Refresh'}
        </Btn>
        <Btn primary onClick={onRunAnalysis} disabled={loading}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="5 3 19 12 5 21 5 3"/>
          </svg>
          Run Analysis
        </Btn>
      </div>
    </div>
  )
}

function Btn({ children, onClick, primary, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'flex', alignItems: 'center', gap: 6,
        padding: '7px 14px', borderRadius: 7, fontSize: 13, fontWeight: 500,
        cursor: disabled ? 'not-allowed' : 'pointer', transition: 'all 0.15s',
        border: primary ? 'none' : '1px solid #1a2840',
        background: primary ? '#3b82f6' : '#0f1929',
        color: primary ? '#fff' : '#94a3b8',
        opacity: disabled ? 0.6 : 1
      }}
    >
      {children}
    </button>
  )
}
