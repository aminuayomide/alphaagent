// src/components/TradeLog.jsx
import { useState } from 'react'

const C = { green: '#10b981', red: '#ef4444', blue: '#3b82f6', muted: '#64748b', text: '#e2e8f0', text2: '#94a3b8', card: '#0f1929', border: '#1a2840' }

function Card({ children, style = {} }) {
  return <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: '18px 20px', ...style }}>{children}</div>
}

function ActionIcon({ action }) {
  if (action === 'BUY') {
    return (
      <div style={{ width: 30, height: 30, borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(16,185,129,0.1)', color: C.green }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 5 5 12"/></svg>
      </div>
    )
  }
  if (action === 'SELL') {
    return (
      <div style={{ width: 30, height: 30, borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(239,68,68,0.1)', color: C.red }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="5 12 12 19 19 12"/></svg>
      </div>
    )
  }
  return (
    <div style={{ width: 30, height: 30, borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(100,116,139,0.1)', color: C.muted }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>
    </div>
  )
}

function exportCSV(rows, filename) {
  if (!rows || rows.length === 0) return
  const headers = Object.keys(rows[0])
  const csv = [
    headers.join(','),
    ...rows.map(r => headers.map(h => JSON.stringify(r[h] ?? '')).join(','))
  ].join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function TradeLog({ trades = [], signals = [] }) {
  const [view, setView] = useState('trades')

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <button onClick={() => setView('trades')}
          style={{ padding: '7px 16px', borderRadius: 7, fontSize: 13, border: `1px solid ${C.border}`, background: view === 'trades' ? C.card : 'transparent', color: view === 'trades' ? C.text : C.muted, cursor: 'pointer' }}>
          Trade History
        </button>
        <button onClick={() => setView('signals')}
          style={{ padding: '7px 16px', borderRadius: 7, fontSize: 13, border: `1px solid ${C.border}`, background: view === 'signals' ? C.card : 'transparent', color: view === 'signals' ? C.text : C.muted, cursor: 'pointer' }}>
          Signal Log
        </button>
      </div>

      {view === 'trades' && (
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 7 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              Trade History ({trades.length})
            </div>
            <button onClick={() => exportCSV(trades, 'alphaagent_trades.csv')} disabled={trades.length === 0}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 7, fontSize: 13, border: `1px solid ${C.border}`, background: 'transparent', color: trades.length ? C.text2 : C.muted, cursor: trades.length ? 'pointer' : 'not-allowed' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Export CSV
            </button>
          </div>

          {trades.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: C.muted }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 14 }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              <div style={{ fontSize: 14 }}>No trades yet. Run an analysis and execute a signal from the Dashboard.</div>
            </div>
          ) : (
            trades.map((t, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderBottom: i < trades.length - 1 ? `1px solid ${C.border}` : 'none' }}>
                <ActionIcon action={t.action} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{t.action} {t.exitType ? `· ${t.exitType}` : ''}</div>
                  <div style={{ fontSize: 11, color: C.muted, marginTop: 1 }}>{t.timestamp}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: t.pnl > 0 ? C.green : t.pnl < 0 ? C.red : C.text }}>
                    {t.pnl != null ? `${t.pnl >= 0 ? '+' : ''}$${t.pnl.toFixed(2)}` : `$${t.price?.toLocaleString()}`}
                  </div>
                  <div style={{ fontSize: 11, color: C.muted, marginTop: 1 }}>{t.qty ? `${t.qty.toFixed(6)} BTC` : ''}</div>
                </div>
              </div>
            ))
          )}
        </Card>
      )}

      {view === 'signals' && (
        <Card>
          <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 7 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
            Signal Analysis Log ({signals.length})
          </div>
          {signals.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: C.muted, fontSize: 14 }}>
              No signals logged yet. Click "Run Analysis" on the Dashboard.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', fontSize: 12.5, borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                    {['Time', 'Decision', 'Conf%', 'Price', 'RSI 1h', 'RSI 4h', 'F&G', 'Regime', 'Score'].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '8px 10px', color: C.muted, fontWeight: 500, fontSize: 11, textTransform: 'uppercase' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {signals.map((s, i) => (
                    <tr key={i} style={{ borderBottom: `1px solid ${C.border}` }}>
                      <td style={{ padding: '8px 10px', color: C.text2 }}>{s.timestamp}</td>
                      <td style={{ padding: '8px 10px', fontWeight: 600, color: s.decision === 'BUY' ? C.green : s.decision === 'SELL' ? C.red : C.muted }}>{s.decision}</td>
                      <td style={{ padding: '8px 10px' }}>{s.confidence}%</td>
                      <td style={{ padding: '8px 10px' }}>${s.price?.toLocaleString()}</td>
                      <td style={{ padding: '8px 10px' }}>{s.rsi1h}</td>
                      <td style={{ padding: '8px 10px' }}>{s.rsi4h}</td>
                      <td style={{ padding: '8px 10px' }}>{s.fearGreed}</td>
                      <td style={{ padding: '8px 10px', color: C.text2 }}>{s.regime}</td>
                      <td style={{ padding: '8px 10px', color: s.signalScore > 0 ? C.green : s.signalScore < 0 ? C.red : C.muted }}>{s.signalScore}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
