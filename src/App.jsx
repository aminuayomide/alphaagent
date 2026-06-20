// src/App.jsx
import { useState, useEffect, useCallback } from 'react'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import Dashboard from './components/Dashboard'
import Backtest from './components/Backtest'
import TradeLog from './components/TradeLog'
import Settings from './components/Settings'
import { fetchBTCPrice, fetchCandles, fetchHistoricalCandles, fetchFearGreed, callQwen } from './engine/data'
import { analyse } from './engine/signals'

const DEFAULT_SETTINGS = {
  qwenApiKey: '',
  bitgetApiKey: '',
  portfolioSize: 10000,
  positionPct: 10,
  stopLossPct: 3,
  takeProfitPct: 6,
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(false)

  const [btcData, setBtcData] = useState({ price: null, change24h: null })
  const [hourlyCandles, setHourlyCandles] = useState([])
  const [historicalCandles, setHistoricalCandles] = useState([])
  const [fearGreed, setFearGreed] = useState({ value: 50, label: 'Neutral' })

  const [signals, setSignals] = useState(null)
  const [aiResult, setAiResult] = useState(null)
  const [signalLog, setSignalLog] = useState([])
  const [trades, setTrades] = useState([])

  const [cash, setCash] = useState(DEFAULT_SETTINGS.portfolioSize)
  const [btcHeld, setBtcHeld] = useState(0)
  const [openPosition, setOpenPosition] = useState(null)

  useEffect(() => {
    refreshMarketData()
    fetchHistoricalCandles(180).then(setHistoricalCandles)
  }, [])

  const refreshMarketData = useCallback(async () => {
    const [price, candles, fg] = await Promise.all([
      fetchBTCPrice(),
      fetchCandles(7),
      fetchFearGreed(),
    ])
    setBtcData(price)
    setHourlyCandles(candles)
    setFearGreed(fg)
  }, [])

  const handleRunAnalysis = useCallback(async () => {
    setLoading(true)
    try {
      const [price, candles, fg] = await Promise.all([
        fetchBTCPrice(),
        fetchCandles(7),
        fetchFearGreed(),
      ])
      setBtcData(price)
      setHourlyCandles(candles)
      setFearGreed(fg)

      if (!candles.length) {
        setLoading(false)
        return
      }

      const closes1h = candles.map(c => c.close)
      const closes4h = closes1h.filter((_, i) => i % 4 === 0)

      const result = analyse(closes1h, closes4h, fg.value, fg.label)
      result.price = price.price
      setSignals(result)

      let ai
      if (settings.qwenApiKey) {
        ai = await callQwen(result, settings.qwenApiKey)
      }
      if (!ai) {
        const conf = Math.min(Math.round(Math.abs(result.signalScore) * 100), 95)
        ai = {
          decision: result.rawDecision,
          confidence: conf,
          reasoning: result.rawDecision === 'BUY'
            ? `RSI oversold (1h: ${result.rsi1h}) combined with Fear & Greed at ${result.fearGreed} -- contrarian buy signal.`
            : result.rawDecision === 'SELL'
            ? `RSI overbought (1h: ${result.rsi1h}) and greed elevated at ${result.fearGreed} -- contrarian sell signal.`
            : 'Signals mixed or insufficient. Holding and waiting for clarity.',
          risk_note: settings.qwenApiKey ? 'Qwen unavailable -- used rule-based engine.' : 'Add a Qwen API key in Settings for AI-powered reasoning.',
          position_size_modifier: 1.0,
          source: 'fallback',
        }
      }
      setAiResult(ai)

      setSignalLog(prev => [{
        timestamp: new Date().toLocaleString(),
        decision: ai.decision,
        confidence: ai.confidence,
        price: price.price,
        rsi1h: result.rsi1h,
        rsi4h: result.rsi4h,
        fearGreed: result.fearGreed,
        regime: result.regime,
        signalScore: result.signalScore,
      }, ...prev].slice(0, 100))
    } finally {
      setLoading(false)
    }
  }, [settings.qwenApiKey])

  const handleExecuteTrade = useCallback(() => {
    if (!signals || !aiResult || !btcData.price) return
    const price = btcData.price

    if (aiResult.decision === 'BUY' && !openPosition) {
      const modifier = aiResult.position_size_modifier || 1.0
      const usdtAmount = cash * (settings.positionPct / 100) * modifier
      if (usdtAmount < 10 || usdtAmount > cash) return
      const qty = usdtAmount / price

      setCash(c => c - usdtAmount)
      setBtcHeld(b => b + qty)
      setOpenPosition({
        entryPrice: price,
        qty,
        stopLoss: price * (1 - settings.stopLossPct / 100),
        takeProfit: price * (1 + settings.takeProfitPct / 100),
      })
      setTrades(prev => [{
        timestamp: new Date().toLocaleString(),
        action: 'BUY',
        price,
        qty,
        pnl: null,
      }, ...prev])
    } else if (openPosition && aiResult.decision === 'SELL') {
      const pnl = (price - openPosition.entryPrice) * openPosition.qty
      setCash(c => c + openPosition.qty * price * 0.999)
      setBtcHeld(0)
      setTrades(prev => [{
        timestamp: new Date().toLocaleString(),
        action: 'SELL',
        price,
        qty: openPosition.qty,
        pnl,
        exitType: 'Signal',
      }, ...prev])
      setOpenPosition(null)
    }
  }, [signals, aiResult, btcData.price, openPosition, cash, settings])

  const portfolioValue = cash + btcHeld * (btcData.price || 0)

  const tabs = {
    dashboard: (
      <Dashboard
        loading={loading}
        btcData={btcData}
        fearGreed={fearGreed}
        signals={signals}
        aiResult={aiResult}
        history={hourlyCandles}
        portfolio={{ cash, btcHeld, totalValue: portfolioValue, initial: settings.portfolioSize, openPosition }}
        riskSettings={settings}
        onRunAnalysis={handleRunAnalysis}
        onExecuteTrade={handleExecuteTrade}
      />
    ),
    backtest: <Backtest historicalCandles={historicalCandles} />,
    trades: <TradeLog trades={trades} signals={signalLog} />,
    settings: <Settings settings={settings} onSettingsChange={setSettings} />,
  }

  const titles = {
    dashboard: { title: 'Live Dashboard', sub: 'BTC/USDT -- AI-powered contrarian signals' },
    backtest: { title: 'Backtest Engine', sub: 'Historical strategy performance vs Buy & Hold' },
    trades: { title: 'Trade Log', sub: 'Paper trading history & signal analysis' },
    settings: { title: 'Settings', sub: 'API keys & risk parameters' },
  }

  return (
    <div className="shell">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="main">
        <Topbar
          title={titles[activeTab].title}
          sub={titles[activeTab].sub}
          btcPrice={btcData.price}
          change24h={btcData.change24h}
          loading={loading}
          onRefresh={refreshMarketData}
          onRunAnalysis={handleRunAnalysis}
        />
        {tabs[activeTab]}
      </div>
    </div>
  )
}
