// src/components/Backtest.jsx
import { useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { runBacktest } from '../engine/backtest'

const C = { green: '#10b981', red: '#ef4444', blue: '#3b82f6', amber: '#f59e0b', muted: '#64748b', text: '#e2e8f0', text2: '#94a3b8', card: '#0f1929', border: '#1a2840' }

function Card({ children, style = {} }) {
  return <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: '18px 20px', ...style }}>{children}</div>
}

function MetricCard({ label, value, color }) {
  return (
    <Card>
      <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: '1.2px', textTransform: 'uppercase', color: C.muted, marginBottom: 10 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 600, color: color || C.text, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{value}</div>
    </Card>
  )
}

function SliderRow({ label, value, min, max, step, onChange, suffix = '', color = C.text }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: 12, color: C.muted }}>{label}</span>
        <span style={{ fontSize: 12, fontWeight: 500, color }}>{value}{suffix}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        style={{ width: '100%', accentColor: C.blue }} />
    </div>
  )
}

export default function Backtest({ historicalCandles }) {
  const [days, setDays] = useState(90)
  const [capital, setCapital] = useState(10000)
  const [positionPct, setPositionPct] = useState(10)
  const [stopLoss, setStopLoss] = useState(3)
  const [takeProfit, setTakeProfit] = useState(6)
  const [result, setResult] = useState(null)
  const [running, setRunning] = useState(false)

  const handleRun = () => {
    if (!historicalCandles || historicalCandles.length === 0) return
    setRunning(true)
    setTimeout(() => {
      const slice = historicalCandles.slice(-days)
      const res = runBacktest(slice, {
        initialCapital: capital,
        positionPct: positionPct / 100,
        stopLossPct: stopLoss / 100,
        takeProfitPct: takeProfit / 100,
      })
      setResult(res)
      setRunning(false)
    }, 300)
  }

  const rr = (takeProfit / stopLoss).toFixed(1)

  return (
    <div style={{ padding: 24 }}>
      <Card style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 500, color: C.text, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 7 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          Backtest Configuration
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 24 }}>
          <div>
            <label style={{ fontSize: 12, color: C.muted, display: 'block', marginBottom: 6 }}>Lookback Period</label>
            <select value={days} onChange={e => setDays(parseInt(e.target.value))}
              style={{ width: '100%', background: '#0a1020', border: `1px solid ${C.border}`, borderRadius: 7, padding: '8px 10px', color: C.text, fontSize: 13 }}>
              <option value={30}>30 days</option>
              <option value={60}>60 days</option>
              <option value={90}>90 days</option>
              <option value={180}>180 days</option>
              <option value={365}>365 days</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, color: C.muted, display: 'block', marginBottom: 6 }}>Starting Capital</label>
            <input type="number" value={capital} onChange={e => setCapital(parseFloat(e.target.value) || 0)}
              style={{ width: '100%', background: '#0a1020', border: `1px solid ${C.border}`, borderRadius: 7, padding: '8px 10px', color: C.text, fontSize: 13 }} />
          </div>
          <SliderRow label="Position Size" value={positionPct} min={5} max={50} step={1} onChange={setPositionPct} suffix="%" />
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: C.muted }}>Risk / Reward</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: rr >= 2 ? C.green : rr >= 1 ? C.amber : C.red }}>{rr}:1</span>
            </div>
            <div style={{ fontSize: 11, color: C.muted }}>{rr >= 2 ? 'Good discipline' : rr >= 1 ? 'Acceptable' : 'Negative expectancy'}</div>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginTop: 14 }}>
          <SliderRow label="Stop Loss" value={stopLoss} min={1} max={10} step={0.5} onChange={setStopLoss} suffix="%" color={C.red} />
          <SliderRow label="Take Profit" value={takeProfit} min={2} max={20} step={0.5} onChange={setTakeProfit} suffix="%" color={C.green} />
        </div>
        <button onClick={handleRun} disabled={running || !historicalCandles?.length}
          style={{ marginTop: 8, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '11px', borderRadius: 8, border: 'none', background: C.blue, color: '#fff', fontSize: 14, fontWeight: 600, cursor: running ? 'wait' : 'pointer', opacity: running ? 0.7 : 1 }}>
          {running ? 'Running backtest...' : !historicalCandles?.length ? 'Loading historical data...' : 'Run Backtest'}
        </button>
      </Card>

      {result && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 12, marginBottom: 20 }}>
            <MetricCard label="Strategy Return" value={`${result.metrics.stratReturn > 0 ? '+' : ''}${result.metrics.stratReturn}%`} color={result.metrics.stratReturn >= 0 ? C.green : C.red} />
            <MetricCard label="Buy & Hold" value={`${result.metrics.bahReturn > 0 ? '+' : ''}${result.metrics.bahReturn}%`} color={C.muted} />
            <MetricCard label="Alpha" value={`${result.metrics.alpha > 0 ? '+' : ''}${result.metrics.alpha}%`} color={result.metrics.alpha >= 0 ? C.green : C.red} />
            <MetricCard label="Sharpe Ratio" value={result.metrics.sharpeRatio} color={result.metrics.sharpeRatio >= 1 ? C.green : C.amber} />
            <MetricCard label="Max Drawdown" value={`${result.metrics.maxDrawdown}%`} color={C.red} />
            <MetricCard label="Win Rate" value={`${result.metrics.winRate}%`} color={result.metrics.winRate >= 50 ? C.green : C.red} />
          </div>

          <Card style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 12, fontWeight: 500, color: C.text, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 7 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/></svg>
              Equity Curve · AlphaAgent vs Buy & Hold
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={result.equityCurve} margin={{ top: 5, right: 10, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
                <XAxis dataKey="date" tick={{ fill: C.muted, fontSize: 10 }} tickLine={false} axisLine={false} interval={Math.floor(result.equityCurve.length / 8)} />
                <YAxis tick={{ fill: C.muted, fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => `$${(v/1000).toFixed(1)}k`} width={50} />
                <Tooltip contentStyle={{ background: '#0a1020', border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12 }} labelStyle={{ color: C.text2 }} formatter={v => `$${v.toLocaleString()}`} />
                <Legend wrapperStyle={{ fontSize: 12, color: C.text2 }} />
                <Line type="monotone" dataKey="portfolio" name="AlphaAgent" stroke={C.blue} strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="buyHold" name="Buy & Hold" stroke={C.muted} strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          <Card>
            <div style={{ fontSize: 12, fontWeight: 500, color: C.text, marginBottom: 14 }}>
              Trades ({result.metrics.totalTrades} total · {result.metrics.wonTrades} won · {result.metrics.lostTrades} lost)
            </div>
            {result.trades.length === 0 ? (
              <div style={{ color: C.muted, fontSize: 13, textAlign: 'center', padding: '20px 0' }}>No trades triggered in this period.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', fontSize: 12.5, borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                      {['Entry', 'Exit', 'Entry Price', 'Exit Price', 'P&L', 'P&L %', 'Exit Type'].map(h => (
                        <th key={h} style={{ textAlign: 'left', padding: '8px 10px', color: C.muted, fontWeight: 500, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.trades.map((t, i) => (
                      <tr key={i} style={{ borderBottom: `1px solid ${C.border}` }}>
                        <td style={{ padding: '8px 10px', color: C.text2 }}>{t.entryDate}</td>
                        <td style={{ padding: '8px 10px', color: C.text2 }}>{t.exitDate}</td>
                        <td style={{ padding: '8px 10px' }}>${t.entryPrice.toLocaleString()}</td>
                        <td style={{ padding: '8px 10px' }}>${t.exitPrice.toLocaleString()}</td>
                        <td style={{ padding: '8px 10px', color: t.pnl >= 0 ? C.green : C.red, fontWeight: 500 }}>{t.pnl >= 0 ? '+' : ''}${t.pnl}</td>
                        <td style={{ padding: '8px 10px', color: t.pnl >= 0 ? C.green : C.red }}>{t.pnlPct >= 0 ? '+' : ''}{t.pnlPct}%</td>
                        <td style={{ padding: '8px 10px', color: C.muted }}>{t.exitType}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
