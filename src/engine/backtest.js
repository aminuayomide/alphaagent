// AlphaAgent Backtesting Engine

function fastRSI(closes, period = 14) {
  if (closes.length < period + 1) return 50;
  let gains = 0, losses = 0;
  for (let i = 1; i <= period; i++) {
    const d = closes[i] - closes[i - 1];
    if (d >= 0) gains += d; else losses -= d;
  }
  let ag = gains / period, al = losses / period;
  for (let i = period + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    ag = (ag * (period - 1) + Math.max(d, 0)) / period;
    al = (al * (period - 1) + Math.max(-d, 0)) / period;
  }
  if (al === 0) return 100;
  return 100 - 100 / (1 + ag / al);
}

function rsiSignal(rsi) {
  if (rsi < 35) return 1.0;
  if (rsi < 45) return 0.5;
  if (rsi > 70) return -1.0;
  if (rsi > 60) return -0.5;
  return 0;
}

function fgSignal(fg) {
  if (fg <= 25) return 1.0;
  if (fg >= 75) return -1.0;
  return (50 - fg) / 50 * 0.5;
}

function maxDrawdown(equity) {
  let peak = equity[0], maxDD = 0;
  for (const v of equity) {
    if (v > peak) peak = v;
    const dd = (peak - v) / peak;
    if (dd > maxDD) maxDD = dd;
  }
  return -parseFloat((maxDD * 100).toFixed(2));
}

function sharpe(returns) {
  if (returns.length < 2) return 0;
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const std = Math.sqrt(returns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / returns.length);
  if (std === 0) return 0;
  return parseFloat((mean / std * Math.sqrt(252)).toFixed(2));
}

export function runBacktest(candles, {
  initialCapital = 10000,
  positionPct = 0.10,
  stopLossPct = 0.03,
  takeProfitPct = 0.06,
  commission = 0.001,
} = {}) {
  if (!candles || candles.length < 20) return null;

  let cash = initialCapital, btcHeld = 0;
  let position = null;
  const equityCurve = [], trades = [], dailyReturns = [];

  for (let i = 15; i < candles.length; i++) {
    const c = candles[i];
    const price = c.close;
    const closes = candles.slice(Math.max(0, i - 20), i + 1).map(x => x.close);
    const rsi = fastRSI(closes);
    const fg = 50; // neutral fallback (no daily F&G history)
    const vol = closes.length > 5
      ? Math.sqrt(closes.slice(-10).reduce((acc, v, idx, arr) => idx === 0 ? acc : acc + Math.pow(Math.log(v / arr[idx-1]), 2), 0) / 9)
      : 0.02;

    const rsiS = rsiSignal(rsi);
    const fgS = fgSignal(fg);
    const volFactor = Math.max(0.5, 1 - vol * 10);
    const score = Math.max(-1, Math.min(1, (rsiS * 0.55 + fgS * 0.45) * volFactor));

    const portVal = cash + btcHeld * price;
    if (i > 15) dailyReturns.push((portVal - equityCurve[equityCurve.length - 1].portfolio) / equityCurve[equityCurve.length - 1].portfolio);

    // Check stop/take on open position
    if (position) {
      const sl = price <= position.stopLoss;
      const tp = price >= position.takeProfit;
      if (sl || tp || score <= -0.25) {
        const gross = (price - position.entryPrice) * position.qty;
        const comm = price * position.qty * commission * 2;
        const net = gross - comm;
        cash += position.qty * price * (1 - commission);
        btcHeld = 0;
        trades.push({
          entryDate: position.entryDate, exitDate: c.date,
          entryPrice: position.entryPrice, exitPrice: price,
          pnl: parseFloat(net.toFixed(2)),
          pnlPct: parseFloat((net / position.cost * 100).toFixed(2)),
          exitType: sl ? 'Stop Loss' : tp ? 'Take Profit' : 'Signal',
          won: net > 0,
        });
        position = null;
      }
    }

    // Enter new position
    if (!position && score >= 0.25 && cash > 100) {
      const invest = cash * positionPct;
      const qty = invest * (1 - commission) / price;
      cash -= invest;
      btcHeld = qty;
      position = {
        entryDate: c.date, entryPrice: price, qty,
        cost: invest,
        stopLoss: price * (1 - stopLossPct),
        takeProfit: price * (1 + takeProfitPct),
      };
    }

    const bahQty = initialCapital / candles[15].close;
    equityCurve.push({
      date: c.date,
      portfolio: parseFloat((cash + btcHeld * price).toFixed(2)),
      buyHold: parseFloat((bahQty * price).toFixed(2)),
    });
  }

  // Close open position at end
  if (position) {
    const fp = candles[candles.length - 1].close;
    cash += position.qty * fp * (1 - commission);
    btcHeld = 0;
  }

  const finalVal = cash;
  const bahFinal = (initialCapital / candles[15].close) * candles[candles.length - 1].close;
  const stratReturn = (finalVal - initialCapital) / initialCapital * 100;
  const bahReturn = (bahFinal - initialCapital) / initialCapital * 100;
  const equityValues = equityCurve.map(e => e.portfolio);
  const wonTrades = trades.filter(t => t.won).length;

  return {
    equityCurve,
    trades,
    metrics: {
      finalValue: parseFloat(finalVal.toFixed(2)),
      stratReturn: parseFloat(stratReturn.toFixed(2)),
      bahReturn: parseFloat(bahReturn.toFixed(2)),
      alpha: parseFloat((stratReturn - bahReturn).toFixed(2)),
      sharpeRatio: sharpe(dailyReturns),
      maxDrawdown: maxDrawdown(equityValues),
      totalTrades: trades.length,
      winRate: trades.length > 0 ? parseFloat((wonTrades / trades.length * 100).toFixed(1)) : 0,
      wonTrades,
      lostTrades: trades.length - wonTrades,
    },
  };
}
