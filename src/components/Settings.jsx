// src/components/Settings.jsx
import { useState } from 'react'

const C = { green: '#10b981', red: '#ef4444', blue: '#3b82f6', amber: '#f59e0b', muted: '#64748b', text: '#e2e8f0', text2: '#94a3b8', card: '#0f1929', border: '#1a2840' }

function Card({ children, style = {} }) {
  return <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: '18px 20px', ...style }}>{children}</div>
}

function SectionTitle({ icon, children }) {
  return (
    <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 7 }}>
      {icon}
      {children}
    </div>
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

export default function Settings({ settings, onSettingsChange }) {
  const [qwenKey, setQwenKey] = useState(settings.qwenApiKey || '')
  const [bitgetKey, setBitgetKey] = useState(settings.bitgetApiKey || '')
  const [portfolioSize, setPortfolioSize] = useState(settings.portfolioSize || 10000)
  const [positionPct, setPositionPct] = useState(settings.positionPct || 10)
  const [stopLoss, setStopLoss] = useState(settings.stopLossPct || 3)
  const [takeProfit, setTakeProfit] = useState(settings.takeProfitPct || 6)
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    onSettingsChange({
      qwenApiKey: qwenKey,
      bitgetApiKey: bitgetKey,
      portfolioSize,
      positionPct,
      stopLossPct: stopLoss,
      takeProfitPct: takeProfit,
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const rr = (takeProfit / stopLoss).toFixed(1)

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
        <Card>
          <SectionTitle icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>}>
            API Configuration
          </SectionTitle>

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, color: C.muted, display: 'block', marginBottom: 6 }}>Qwen API Key (DashScope)</label>
            <input type="password" value={qwenKey} onChange={e => setQwenKey(e.target.value)}
              placeholder="sk-xxxxxxxxxxxxxxxxxxxxxxxx"
              style={{ width: '100%', background: '#0a1020', border: `1px solid ${C.border}`, borderRadius: 7, padding: '9px 12px', color: C.text, fontSize: 13, outline: 'none' }} />
            <div style={{ fontSize: 11, color: C.muted, marginTop: 5 }}>Get from dashscope-intl.aliyuncs.com</div>
            {qwenKey && (
              <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6, color: C.green, fontSize: 12 }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                Key set
              </div>
            )}
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, color: C.muted, display: 'block', marginBottom: 6 }}>Bitget API Key (optional)</label>
            <input type="password" value={bitgetKey} onChange={e => setBitgetKey(e.target.value)}
              placeholder="Optional — enables live exchange data"
              style={{ width: '100%', background: '#0a1020', border: `1px solid ${C.border}`, borderRadius: 7, padding: '9px 12px', color: C.text, fontSize: 13, outline: 'none' }} />
            <div style={{ fontSize: 11, color: C.muted, marginTop: 5 }}>Without this, AlphaAgent uses public price feeds</div>
          </div>

          <button onClick={handleSave}
            style={{ width: '100%', padding: '10px', borderRadius: 7, border: 'none', background: saved ? C.green : C.blue, color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: 'background 0.2s' }}>
            {saved ? 'Saved ✓' : 'Save Settings'}
          </button>
        </Card>

        <Card>
          <SectionTitle icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>}>
            Risk Parameters
          </SectionTitle>

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, color: C.muted, display: 'block', marginBottom: 6 }}>Starting Portfolio (USDT)</label>
            <input type="number" value={portfolioSize} onChange={e => setPortfolioSize(parseFloat(e.target.value) || 0)}
              style={{ width: '100%', background: '#0a1020', border: `1px solid ${C.border}`, borderRadius: 7, padding: '9px 12px', color: C.text, fontSize: 13, outline: 'none' }} />
          </div>

          <SliderRow label="Max Position Size" value={positionPct} min={5} max={50} step={1} onChange={setPositionPct} suffix="%" />
          <SliderRow label="Stop Loss" value={stopLoss} min={1} max={15} step={0.5} onChange={setStopLoss} suffix="%" color={C.red} />
          <SliderRow label="Take Profit" value={takeProfit} min={2} max={30} step={0.5} onChange={setTakeProfit} suffix="%" color={C.green} />

          <div style={{ padding: '10px 12px', background: '#0a1020', borderRadius: 7, border: `1px solid ${C.border}`, marginTop: 4 }}>
            <div style={{ fontSize: 11, color: C.muted, marginBottom: 3 }}>Risk / Reward Ratio</div>
            <div style={{ fontSize: 16, fontWeight: 600, color: rr >= 2 ? C.green : rr >= 1 ? C.amber : C.red }}>
              {rr} : 1{' '}
              <span style={{ fontSize: 11, fontWeight: 400, color: C.muted }}>
                {rr >= 2 ? 'Good discipline' : rr >= 1 ? 'Consider raising take profit' : 'Negative expectancy — fix this'}
              </span>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <SectionTitle icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>}>
          About AlphaAgent
        </SectionTitle>
        <p style={{ fontSize: 13, color: C.text2, lineHeight: 1.7, marginBottom: 12 }}>
          AlphaAgent is a contrarian AI Bitcoin trading system built for the Bitget AI Hackathon.
          The philosophy: buy when the market is fearful, sell when it's greedy, and protect capital with strict, emotionless risk rules.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 16 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: C.text, marginBottom: 8 }}>Signal Sources</div>
            <div style={{ fontSize: 12.5, color: C.text2, lineHeight: 1.8 }}>
              Multi-timeframe RSI (1h + 4h)<br/>
              Fear & Greed Index (alternative.me)<br/>
              Volatility regime detection<br/>
              Qwen AI synthesis & reasoning
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: C.text, marginBottom: 8 }}>Risk Controls</div>
            <div style={{ fontSize: 12.5, color: C.text2, lineHeight: 1.8 }}>
              AI-confidence-weighted position sizing<br/>
              Hard stop loss + take profit on every trade<br/>
              Volatility-adjusted exposure<br/>
              Daily drawdown circuit breaker
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
