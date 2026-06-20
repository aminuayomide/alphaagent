// src/engine/signals.js
// Core strategy logic — RSI, volatility regime, composite signal score
// Philosophy: "Buy fear, sell greed, protect capital."

export const THRESHOLDS = {
  RSI_OVERSOLD_STRONG: 35,
  RSI_OVERSOLD_MILD: 45,
  RSI_OVERBOUGHT_STRONG: 70,
  RSI_OVERBOUGHT_MILD: 60,
  RSI_4H_OVERSOLD: 40,
  RSI_4H_OVERBOUGHT: 65,
  FG_EXTREME_FEAR: 25,
  FG_EXTREME_GREED: 75,
  VOL_HIGH: 0.04,
  VOL_LOW: 0.02,
};

// Wilder's RSI — closes is an array of numbers, oldest first
export function computeRSI(closes, period = 14) {
  if (!closes || closes.length < period + 1) return null;

  const deltas = [];
  for (let i = 1; i < closes.length; i++) deltas.push(closes[i] - closes[i - 1]);

  let avgGain = 0, avgLoss = 0;
  for (let i = 0; i < period; i++) {
    const d = deltas[i];
    if (d > 0) avgGain += d; else avgLoss += -d;
  }
  avgGain /= period;
  avgLoss /= period;

  for (let i = period; i < deltas.length; i++) {
    const d = deltas[i];
    const gain = d > 0 ? d : 0;
    const loss = d < 0 ? -d : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }

  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return Math.round((100 - 100 / (1 + rs)) * 100) / 100;
}

// Daily volatility — std dev of log returns over a window
export function computeVolatility(closes, window = 20) {
  if (!closes || closes.length < window + 1) return null;
  const recent = closes.slice(-(window + 1));
  const logReturns = [];
  for (let i = 1; i < recent.length; i++) {
    logReturns.push(Math.log(recent[i] / recent[i - 1]));
  }
  const mean = logReturns.reduce((a, b) => a + b, 0) / logReturns.length;
  const variance = logReturns.reduce((a, b) => a + (b - mean) ** 2, 0) / logReturns.length;
  return Math.round(Math.sqrt(variance) * 10000) / 10000;
}

export function detectRegime(volatility, rsi1h, fearGreed) {
  if (volatility == null || rsi1h == null) return "UNKNOWN";

  const highVol = volatility > THRESHOLDS.VOL_HIGH;
  const lowVol = volatility < THRESHOLDS.VOL_LOW;
  const oversold = rsi1h < THRESHOLDS.RSI_OVERSOLD_MILD;
  const overbought = rsi1h > THRESHOLDS.RSI_OVERBOUGHT_MILD;
  const fear = fearGreed < 40;
  const greed = fearGreed > 60;

  if (lowVol && oversold && fear) return "ACCUMULATION";
  if (highVol && overbought && greed) return "DISTRIBUTION";
  if (!highVol && !oversold && greed) return "TRENDING_UP";
  if (!lowVol && oversold && fear) return "TRENDING_DOWN";
  return "NEUTRAL";
}

const REGIME_SCORES = {
  ACCUMULATION: 0.20,
  TRENDING_UP: 0.10,
  NEUTRAL: 0.0,
  TRENDING_DOWN: -0.10,
  DISTRIBUTION: -0.20,
  UNKNOWN: 0.0,
};

export function computeSignalScore(rsi1h, rsi4h, fearGreed, volatility, regime) {
  const components = {};

  if (rsi1h != null) {
    if (rsi1h < THRESHOLDS.RSI_OVERSOLD_STRONG) components.rsi1h = 0.30;
    else if (rsi1h < THRESHOLDS.RSI_OVERSOLD_MILD) components.rsi1h = 0.15;
    else if (rsi1h > THRESHOLDS.RSI_OVERBOUGHT_STRONG) components.rsi1h = -0.30;
    else if (rsi1h > THRESHOLDS.RSI_OVERBOUGHT_MILD) components.rsi1h = -0.15;
    else components.rsi1h = 0;
  } else components.rsi1h = 0;

  if (rsi4h != null) {
    if (rsi4h < THRESHOLDS.RSI_4H_OVERSOLD) components.rsi4h = 0.25;
    else if (rsi4h > THRESHOLDS.RSI_4H_OVERBOUGHT) components.rsi4h = -0.25;
    else {
      const mid = (THRESHOLDS.RSI_4H_OVERSOLD + THRESHOLDS.RSI_4H_OVERBOUGHT) / 2;
      components.rsi4h = Math.round(((mid - rsi4h) / (mid - THRESHOLDS.RSI_4H_OVERSOLD)) * 0.10 * 1000) / 1000;
    }
  } else components.rsi4h = 0;

  if (fearGreed != null) {
    if (fearGreed <= THRESHOLDS.FG_EXTREME_FEAR) components.fearGreed = 0.25;
    else if (fearGreed >= THRESHOLDS.FG_EXTREME_GREED) components.fearGreed = -0.25;
    else {
      const mid = 50;
      components.fearGreed = Math.round(((mid - fearGreed) / mid) * 0.12 * 1000) / 1000;
    }
  } else components.fearGreed = 0;

  components.regime = REGIME_SCORES[regime] ?? 0;
  components.volPenalty = (volatility != null && volatility > THRESHOLDS.VOL_HIGH * 1.5) ? -0.10 : 0;

  let score = Object.values(components).reduce((a, b) => a + b, 0);
  score = Math.max(-1, Math.min(1, score));
  score = Math.round(score * 1000) / 1000;

  let rawDecision = "HOLD";
  if (score >= 0.30) rawDecision = "BUY";
  else if (score <= -0.25) rawDecision = "SELL";

  return { score, components, rawDecision };
}

export function analyse(closes1h, closes4h, fearGreed) {
  const rsi1h = computeRSI(closes1h);
  const rsi4h = computeRSI(closes4h);
  const volatility = computeVolatility(closes1h);
  const fgValue = fearGreed?.value ?? 50;
  const fgLabel = fearGreed?.label ?? "Neutral";

  const regime = detectRegime(volatility, rsi1h, fgValue);
  const signal = computeSignalScore(rsi1h, rsi4h, fgValue, volatility, regime);

  return {
    rsi1h, rsi4h, volatility,
    fearGreed: fgValue, fgLabel, regime,
    signalScore: signal.score,
    components: signal.components,
    rawDecision: signal.rawDecision,
  };
}
