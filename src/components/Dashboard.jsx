// src/components/Dashboard.jsx
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'

const C = { green: '#10b981', red: '#ef4444', blue: '#3b82f6', amber: '#f59e0b', muted: '#64748b', text: '#e2e8f0', text2: '#94a3b8', card: '#0f1929', border: '#1a2840' }

function Card({ children, style = {} }) {
  return <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: '18px 20px', ...style }}>{children}</div>
}

function MetricCard({ label, value, sub, color, barPct }) {
  return (
    <Card>
      <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: '1.2px', textTransform: 'uppercase', color: C.muted, marginBottom: 10 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 600, color: color || C.text, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: C.muted, marginTop: 5 }}>{sub}</div>}
      {barPct !== undefined && (
        <div style={{ background: '#1a2840', borderRadius: 4, height: 4, marginTop: 10, overflow: 'hidden' }}>
          <div style={{ width: `${Math.min(barPct, 100)}%`, height: '100%', background: color || C.blue, borderRadius: 4, transition: 'width 0.6s ease' }}/>
        </div>
      )}
    </Card>
  )
}

function DecisionBadge({ decision }) {
  const styles = {
    BUY:  { bg: 'rgba(16,185,129,0.1)',  color: C.green, border: 'rgba(16,185,129,0.3)' },
    SELL: { bg: 'rgba(239,68,68,0.1)',   color: C.red,   border: 'rgba(239,68,68,0.3)' },
    HOLD: { bg: 'rgba(100,116,139,0.1)', color: C.muted, border: 'rgba(100,116,139,0.3)' },
  }
  const s = styles[decision] || styles.HOLD
  return (
    <div style={{ padding: '10px 24px', borderRadius: 10, fontSize: 24, fontWeight: 700, letterSpacing: 3, background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
      {decision}
    </div>
  )
}

function ConfidenceRing({ pct, color }) {
  const r = 26, circ = 2 * Math.PI * r
  const offset = circ - (circ * pct / 100)
  return (
    <div style={{ position: 'relative', width: 64, height: 64 }}>
      <svg width="64" height="64" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="32" cy="32" r={r} fill="none" stroke="#1a2840" strokeWidth="5"/>
        <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="5"
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.6s ease, stroke 0.3s' }}/>
      </svg>
      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center' }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{pct}%</div>
        <div style={{ fontSize: 8, color: C.muted, letterSpacing: 0.5 }}>CONF</div>
      </div>
    </div>
  )
}

function ScoreBar({ score }) {
  const isPos = score >= 0
  const pct = Math.abs(score) * 50
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: C.muted }}>Composite score</span>
        <span style={{ fontSize: 14, fontWeight: 600, color: score > 0.2 ? C.green : score < -0.2 ? C.red : C.muted }}>{score > 0 ? '+' : ''}{score}</span>
      </div>
      <div style={{ background: '#1a2840', borderRadius: 6, height: 8, position: 'relative' }}>
        <div style={{ position: 'absolute', left: '50%', top: -2, width: 2, height: 12, background: C.muted, transform: 'translateX(-50%)' }}/>
        {isPos
          ? <div style={{ position: 'absolute', left: '50%', height: '100%', width: `${pct}%`, background: C.green, borderRadius: '0 4px 4px 0', transition: 'width 0.5s' }}/>
          : <div style={{ position: 'absolute', right: '50%', height: '100%', width: `${pct}%`, background: C.red, borderRadius: '4px 0 0 4px', transition: 'width 0.5s' }}/>
        }
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 10, color: C.muted }}>
        <span>-1.0 Strong Sell</span><span>0</span><span>+1.0 Strong Buy</span>
      </div>
    </div>
  )
}

const rsiColor = v => v < 35 ? C.green : v < 45 ? '#6ee7b7' : v > 70 ? C.red : v > 60 ? '#fca5a5' : C.text
const rsiLabel = v => v < 35 ? 'Oversold' : v < 45 ? 'Mild oversold' : v > 70 ? 'Overbought' : v > 60 ? 'Mild overbought' : 'Neutral'
const fgColor = v => v <= 25 ? C.green : v >= 75 ? C.red : C.text
const regimeColor = r => ({ ACCUMULATION: C.green, TRENDING_UP: C.blue, NEUTRAL: C.muted, TRENDING_DOWN: C.amber, DISTRIBUTION: C.red }[r] || C.muted)

function ComponentRow({ label, value, icon }) {
  const color = value > 0 ? C.green : value < 0 ? C.red : C.muted
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 0', borderBottom: `1px solid ${C.border}` }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, color: C.text2 }}>
        {icon}
        {label}
      </span>
      <span style={{ fontSize: 13, fontWeight: 600, color }}>{value > 0 ? '+' : ''}{value?.toFixed(2)}</span>
    </div>
  )
}

const WaveIcon = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
const FaceIcon = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 15s1.5-2 4-2 4 2 4 2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>
const HouseIcon = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
const ZapIcon = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>

export default function Dashboard({ loading, btcData, fearGreed, signals, aiResult, history, portfolio, riskSettings, onRunAnalysis, onExecuteTrade }) {
  const portfolioValue = portfolio.cash + portfolio.btcHeld * (btcData.price || 0)
  const totalReturn = ((portfolioValue - portfolio.startValue) / portfolio.startValue * 100).toFixed(2)
  const decisionColor = aiResult?.decision === 'BUY' ? C.green : aiResult?.decision === 'SELL' ? C.red : C.muted

  if (loading && !signals) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', flexDirection: 'column', gap: 16 }}>
        <div style={{ width: 40, height: 40, border: `3px solid ${C.border}`, borderTop: `3px solid ${C.blue}`, borderRadius: '50%', animation: 'spin 1s linear infinite' }}/>
        <div style={{ color: C.muted, fontSize: 14 }}>Fetching live market data...</div>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    )
  }

  return (
    <div style={{ padding: 24 }}>
      {/* Decision Bar */}
      {aiResult && signals && (
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: '18px 24px', marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <DecisionBadge decision={aiResult.decision} />
            <div>
              <div style={{ fontSize: 11, color: C.muted, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 4 }}>
                AI Decision · {aiResult.source === 'qwen' ? 'Qwen Analysis' : 'Rule-based mode'}
              </div>
              <div style={{ fontSize: 13.5, color: C.text2, maxWidth: 480, lineHeight: 1.5 }}>{aiResult.reasoning}</div>
              {aiResult.riskNote && (
                <div style={{ fontSize: 11, color: C.amber, marginTop: 5, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                  {aiResult.riskNote}
                </div>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <ConfidenceRing pct={aiResult.confidence} color={decisionColor} />
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 26, fontWeight: 600, color: C.text, fontVariantNumeric: 'tabular-nums' }}>
                ${btcData.price?.toLocaleString() || '—'}
              </div>
              <div style={{ fontSize: 12, fontWeight: 500, color: parseFloat(btcData.change24h) >= 0 ? C.green : C.red }}>
                {parseFloat(btcData.change24h) >= 0 ? '+' : ''}{btcData.change24h}% today
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Signal Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 20 }}>
        <MetricCard label="RSI · 1H" value={signals?.rsi1h ?? '—'} sub={signals ? rsiLabel(signals.rsi1h) : ''} color={signals ? rsiColor(signals.rsi1h) : C.muted} barPct={signals?.rsi1h} />
        <MetricCard label="RSI · 4H" value={signals?.rsi4h ?? '—'} sub={signals ? rsiLabel(signals.rsi4h) : ''} color={signals ? rsiColor(signals.rsi4h) : C.muted} barPct={signals?.rsi4h} />
        <MetricCard label="Fear & Greed" value={fearGreed.value ?? '—'} sub={fearGreed.label} color={fearGreed.value ? fgColor(fearGreed.value) : C.muted} barPct={fearGreed.value} />
        <MetricCard label="Volatility" value={signals ? `${signals.volatility}%` : '—'} sub={signals?.volatility > 4 ? 'High regime' : signals?.volatility < 2 ? 'Low regime' : 'Moderate'} color={signals?.volatility > 4 ? C.red : C.blue} barPct={signals ? signals.volatility * 10 : 0} />
      </div>

      {/* Signal breakdown + BTC chart */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: 14, marginBottom: 20 }}>
        <Card>
          <div style={{ fontSize: 12, fontWeight: 500, color: C.text, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 7 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
            Signal Breakdown
          </div>
          {signals?.components ? (
            <>
              <ComponentRow label="RSI 1h" value={signals.components.rsi1h} icon={<WaveIcon/>}/>
              <ComponentRow label="RSI 4h" value={signals.components.rsi4h} icon={<WaveIcon/>}/>
              <ComponentRow label="Fear & Greed" value={signals.components.fearGreed} icon={<FaceIcon/>}/>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 0', borderBottom: `1px solid ${C.border}` }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, color: C.text2 }}>
                  <HouseIcon/>
                  Regime
                  <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, background: `${regimeColor(signals.regime)}20`, color: regimeColor(signals.regime) }}>
                    {signals.regime}
                  </span>
                </span>
                <span style={{ fontSize: 13, fontWeight: 600, color: signals.components.regime > 0 ? C.green : signals.components.regime < 0 ? C.red : C.muted }}>
                  {signals.components.regime > 0 ? '+' : ''}{signals.components.regime?.toFixed(2)}
                </span>
              </div>
              <ComponentRow label="Vol penalty" value={signals.components.volPenalty} icon={<ZapIcon/>}/>
              <div style={{ marginTop: 14 }}>
                <ScoreBar score={signals.score} />
              </div>
            </>
          ) : (
            <div style={{ color: C.muted, fontSize: 13, textAlign: 'center', padding: '20px 0' }}>Run analysis to see signals</div>
          )}
        </Card>

        {/* BTC Price Chart */}
        <Card>
          <div style={{ fontSize: 12, fontWeight: 500, color: C.text, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 7 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
            BTC/USDT · 30 Day Price
          </div>
          {history.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={history} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="btcGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a2840" vertical={false}/>
                <XAxis dataKey="date" tick={{ fill: C.muted, fontSize: 10 }} tickLine={false} axisLine={false} interval={6}/>
                <YAxis tick={{ fill: C.muted, fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} width={45}/>
                <Tooltip
                  contentStyle={{ background: '#0a1020', border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: C.text2 }}
                  itemStyle={{ color: C.blue }}
                  formatter={v => [`$${v.toLocaleString()}`, 'BTC']}
                />
                <Area type="monotone" dataKey="price" stroke="#3b82f6" strokeWidth={2} fill="url(#btcGrad)"/>
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.muted, fontSize: 13 }}>
              Loading price data...
            </div>
          )}
        </Card>
      </div>

      {/* Portfolio + Execute */}
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: C.text, display: 'flex', alignItems: 'center', gap: 7 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
            Paper Portfolio
          </div>
          <button
            onClick={onExecuteTrade}
            disabled={!aiResult || aiResult.decision !== 'BUY'}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 16px', borderRadius: 7, fontSize: 13, fontWeight: 500, border: 'none', cursor: aiResult?.decision === 'BUY' ? 'pointer' : 'not-allowed', background: aiResult?.decision === 'BUY' ? C.green : '#1a2840', color: aiResult?.decision === 'BUY' ? '#fff' : C.muted, opacity: aiResult?.decision === 'BUY' ? 1 : 0.5, transition: 'all 0.15s' }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            Execute Paper Trade
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          {[
            { label: 'Portfolio Value', value: `$${Math.round(portfolioValue).toLocaleString()}`, color: C.text },
            { label: 'Cash USDT', value: `$${Math.round(portfolio.cash).toLocaleString()}`, color: C.text2 },
            { label: 'BTC Held', value: `${portfolio.btcHeld.toFixed(6)} BTC`, color: C.text2 },
            { label: 'Total Return', value: `${totalReturn > 0 ? '+' : ''}${totalReturn}%`, color: parseFloat(totalReturn) >= 0 ? C.green : C.red }
          ].map(({ label, value, color }) => (
            <div key={label} style={{ background: '#0a1020', borderRadius: 8, padding: '12px 14px', border: `1px solid ${C.border}` }}>
              <div style={{ fontSize: 10, color: C.muted, letterSpacing: '0.8px', textTransform: 'uppercase', marginBottom: 5 }}>{label}</div>
              <div style={{ fontSize: 16, fontWeight: 600, color }}>{value}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
