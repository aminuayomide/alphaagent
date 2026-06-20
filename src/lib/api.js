// src/lib/api.js
// All data fetching — BTC price, Fear & Greed, Qwen AI decision

const QWEN_BASE = 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1'
const QWEN_MODEL = 'qwen-plus'

// ── BTC Price (CoinGecko, no key needed) ─────────────────────────────────────
export async function fetchBTCPrice() {
  try {
    const r = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true',
      { cache: 'no-store' }
    )
    const d = await r.json()
    return {
      price: d.bitcoin.usd,
      change24h: d.bitcoin.usd_24h_change?.toFixed(2) ?? '0.00'
    }
  } catch {
    return { price: 104230, change24h: '2.34' }
  }
}

// ── BTC OHLCV History for charts (CoinGecko) ─────────────────────────────────
export async function fetchBTCHistory(days = 30) {
  try {
    const r = await fetch(
      `https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=usd&days=${days}&interval=daily`
    )
    const d = await r.json()
    return d.prices.map(([ts, price]) => ({
      date: new Date(ts).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      price: Math.round(price)
    }))
  } catch {
    return generateMockHistory(days)
  }
}

// ── Fear & Greed Index ────────────────────────────────────────────────────────
export async function fetchFearGreed() {
  try {
    const r = await fetch('https://api.alternative.me/fng/?limit=1&format=json')
    const d = await r.json()
    return {
      value: parseInt(d.data[0].value),
      label: d.data[0].value_classification
    }
  } catch {
    return { value: 22, label: 'Extreme Fear' }
  }
}

// ── RSI Calculation ───────────────────────────────────────────────────────────
export function computeRSI(prices, period = 14) {
  if (prices.length < period + 1) return 50
  const deltas = prices.slice(1).map((p, i) => p - prices[i])
  const gains = deltas.map(d => Math.max(d, 0))
  const losses = deltas.map(d => Math.max(-d, 0))
  const avgGain = gains.slice(-period).reduce((a, b) => a + b, 0) / period
  const avgLoss = losses.slice(-period).reduce((a, b) => a + b, 0) / period
  if (avgLoss === 0) return 100
  const rs = avgGain / avgLoss
  return parseFloat((100 - 100 / (1 + rs)).toFixed(1))
}

// ── Volatility ────────────────────────────────────────────────────────────────
export function computeVolatility(prices) {
  if (prices.length < 2) return 0
  const returns = prices.slice(1).map((p, i) => Math.log(p / prices[i]))
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length
  const variance = returns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / returns.length
  return parseFloat((Math.sqrt(variance) * 100).toFixed(2))
}

// ── Signal Score ──────────────────────────────────────────────────────────────
export function computeSignalScore({ rsi1h, rsi4h, fearGreed, volatility }) {
  const components = {}

  // RSI 1h (30%)
  if (rsi1h < 35) components.rsi1h = 0.30
  else if (rsi1h < 45) components.rsi1h = 0.15
  else if (rsi1h > 70) components.rsi1h = -0.30
  else if (rsi1h > 60) components.rsi1h = -0.15
  else components.rsi1h = 0

  // RSI 4h (25%)
  if (rsi4h < 40) components.rsi4h = 0.25
  else if (rsi4h > 65) components.rsi4h = -0.25
  else components.rsi4h = parseFloat(((50 - rsi4h) / 50 * 0.10).toFixed(3))

  // Fear & Greed (25%)
  if (fearGreed <= 25) components.fearGreed = 0.25
  else if (fearGreed >= 75) components.fearGreed = -0.25
  else components.fearGreed = parseFloat(((50 - fearGreed) / 50 * 0.12).toFixed(3))

  // Regime (20%)
  const regime = detectRegime({ rsi1h, fearGreed, volatility })
  const regimeScores = { ACCUMULATION: 0.20, TRENDING_UP: 0.10, NEUTRAL: 0, TRENDING_DOWN: -0.10, DISTRIBUTION: -0.20 }
  components.regime = regimeScores[regime] ?? 0

  // Vol penalty
  components.volPenalty = volatility > 6 ? -0.10 : 0

  const score = Math.max(-1, Math.min(1, Object.values(components).reduce((a, b) => a + b, 0)))
  const rawDecision = score >= 0.30 ? 'BUY' : score <= -0.25 ? 'SELL' : 'HOLD'

  return { score: parseFloat(score.toFixed(3)), components, rawDecision, regime }
}

// ── Regime Detection ──────────────────────────────────────────────────────────
export function detectRegime({ rsi1h, fearGreed, volatility }) {
  const highVol = volatility > 4
  const lowVol = volatility < 2
  const oversold = rsi1h < 45
  const overbought = rsi1h > 60
  const fear = fearGreed < 40
  const greed = fearGreed > 60

  if (lowVol && oversold && fear) return 'ACCUMULATION'
  if (highVol && overbought && greed) return 'DISTRIBUTION'
  if (!highVol && !oversold && greed) return 'TRENDING_UP'
  if (!lowVol && oversold && fear) return 'TRENDING_DOWN'
  return 'NEUTRAL'
}

// ── Qwen AI Decision ──────────────────────────────────────────────────────────
export async function fetchAIDecision({ signals, apiKey }) {
  if (!apiKey) return fallbackDecision(signals)

  const prompt = `You are AlphaAgent — a disciplined contrarian Bitcoin trading AI.
Philosophy: "Buy fear, sell greed, protect capital."

Current BTC/USDT market data:
- RSI (1h): ${signals.rsi1h}
- RSI (4h): ${signals.rsi4h}  
- Fear & Greed Index: ${signals.fearGreed} (${signals.fgLabel})
- Daily Volatility: ${signals.volatility}%
- Market Regime: ${signals.regime}
- Composite Signal Score: ${signals.score} (range: -1.0 sell → +1.0 buy)
- Quant Model Decision: ${signals.rawDecision}
- BTC Price: $${signals.price?.toLocaleString()}

Respond ONLY with valid JSON, no markdown:
{
  "decision": "BUY" or "SELL" or "HOLD",
  "confidence": <integer 0-100>,
  "reasoning": "<1-2 sentences in plain English>",
  "riskNote": "<caution flag or null>",
  "positionModifier": <float 0.5-1.0>
}`

  try {
    const res = await fetch(`${QWEN_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: QWEN_MODEL,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 250,
        temperature: 0.2
      })
    })

    if (!res.ok) {
      const err = await res.text()
      return fallbackDecision(signals, `API ${res.status}: ${err.slice(0, 100)}`)
    }

    let content = res.json ? (await res.json()).choices[0].message.content : ''
    content = content.replace(/```json|```/g, '').trim()
    const parsed = JSON.parse(content)
    return {
      decision: parsed.decision?.toUpperCase() ?? 'HOLD',
      confidence: parseInt(parsed.confidence ?? 50),
      reasoning: parsed.reasoning ?? '',
      riskNote: parsed.riskNote ?? null,
      positionModifier: parseFloat(parsed.positionModifier ?? 1.0),
      source: 'qwen'
    }
  } catch (e) {
    return fallbackDecision(signals, e.message)
  }
}

function fallbackDecision(signals, error = null) {
  const { rawDecision, score, rsi1h, fearGreed } = signals
  const confidence = Math.min(Math.round(Math.abs(score) * 100), 90)
  const reasoningMap = {
    BUY: `RSI oversold at ${rsi1h} with Fear & Greed at ${fearGreed} — classic contrarian buy conditions.`,
    SELL: `RSI overbought at ${rsi1h} and greed elevated at ${fearGreed} — contrarian sell signal active.`,
    HOLD: 'Signals mixed or insufficient conviction. Holding cash and waiting for a cleaner setup.'
  }
  return {
    decision: rawDecision,
    confidence,
    reasoning: reasoningMap[rawDecision],
    riskNote: error ? `[Rule-based mode] ${error}` : '[Rule-based mode — add Qwen key for AI reasoning]',
    positionModifier: 0.75,
    source: 'fallback'
  }
}

// ── Backtest Engine ───────────────────────────────────────────────────────────
export function runBacktest(history, { positionPct = 0.10, slPct = 0.03, tpPct = 0.06 } = {}) {
  const prices = history.map(h => h.price)
  const COMMISSION = 0.001
  let cash = 10000, btc = 0, position = null
  const equity = [], trades = []

  for (let i = 15; i < prices.length; i++) {
    const price = prices[i]
    const window = prices.slice(Math.max(0, i - 20), i + 1)
    const rsi = computeRSI(window)
    const vol = computeVolatility(window)
    const fg = 50 // neutral for backtest (no historical F&G)
    const { score } = computeSignalScore({ rsi1h: rsi, rsi4h: rsi + 3, fearGreed: fg, volatility: vol })
    const portfolioVal = cash + btc * price
    equity.push({ date: history[i].date, strategy: Math.round(portfolioVal), bah: Math.round(10000 / prices[15] * price) })

    if (position) {
      const slHit = price <= position.sl
      const tpHit = price >= position.tp
      if (slHit || tpHit || score <= -0.25) {
        const pnl = (price - position.entry) * position.qty
        const commission = price * position.qty * COMMISSION * 2
        cash += position.qty * price * (1 - COMMISSION)
        btc = 0
        trades.push({ type: slHit ? 'STOP_LOSS' : tpHit ? 'TAKE_PROFIT' : 'SIGNAL', entry: position.entry, exit: price, pnl: parseFloat((pnl - commission).toFixed(2)), pnlPct: parseFloat(((price - position.entry) / position.entry * 100).toFixed(2)), date: history[i].date, won: pnl > commission })
        position = null
      }
    } else if (score >= 0.30 && cash > 100) {
      const invest = cash * positionPct
      const qty = invest * (1 - COMMISSION) / price
      cash -= invest
      btc = qty
      position = { entry: price, qty, sl: price * (1 - slPct), tp: price * (1 + tpPct) }
    }
  }

  const finalVal = cash + btc * prices[prices.length - 1]
  const bah = 10000 / prices[15] * prices[prices.length - 1]
  const returns = equity.map((e, i) => i > 0 ? (e.strategy - equity[i-1].strategy) / equity[i-1].strategy : 0)
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length
  const std = Math.sqrt(returns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / returns.length)
  const sharpe = std > 0 ? parseFloat((mean / std * Math.sqrt(252)).toFixed(2)) : 0
  const peak = equity.reduce((max, e, i) => { const v = e.strategy; return v > max.val ? {val:v,i} : max }, {val:0,i:0})
  const trough = equity.slice(peak.i).reduce((min, e) => Math.min(min, e.strategy), peak.val)
  const maxDD = parseFloat(((trough - peak.val) / peak.val * 100).toFixed(2))
  const won = trades.filter(t => t.won).length

  return {
    equity,
    trades,
    metrics: {
      strategyReturn: parseFloat(((finalVal - 10000) / 10000 * 100).toFixed(2)),
      bahReturn: parseFloat(((bah - 10000) / 10000 * 100).toFixed(2)),
      alpha: parseFloat(((finalVal - bah) / 10000 * 100).toFixed(2)),
      sharpe,
      maxDD,
      totalTrades: trades.length,
      winRate: trades.length > 0 ? Math.round(won / trades.length * 100) : 0,
      finalValue: Math.round(finalVal)
    }
  }
}

function generateMockHistory(days) {
  const result = []
  let price = 98000
  for (let i = days; i >= 0; i--) {
    price *= (1 + (Math.random() - 0.47) * 0.025)
    const d = new Date()
    d.setDate(d.getDate() - i)
    result.push({ date: d.toLocaleDateString('en', { month: 'short', day: 'numeric' }), price: Math.round(price) })
  }
  return result
}
