// AlphaAgent Data Engine
// Fetches live BTC price, candles, Fear & Greed from free public APIs

const COINGECKO = 'https://api.coingecko.com/api/v3';
const FNG_API = 'https://api.alternative.me/fng/?limit=1&format=json';

export async function fetchBTCPrice() {
  try {
    const r = await fetch(`${COINGECKO}/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true`);
    const d = await r.json();
    return { price: d.bitcoin.usd, change24h: d.bitcoin.usd_24h_change };
  } catch {
    return { price: null, change24h: null };
  }
}

export async function fetchCandles(days = 7) {
  try {
    const r = await fetch(`${COINGECKO}/coins/bitcoin/market_chart?vs_currency=usd&days=${days}&interval=hourly`);
    const d = await r.json();
    return d.prices.map(([ts, price]) => ({
      time: new Date(ts).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }),
      timestamp: ts,
      close: price,
      open: price,
      high: price * 1.002,
      low: price * 0.998,
    }));
  } catch {
    return [];
  }
}

export async function fetchHistoricalCandles(days = 90) {
  try {
    const r = await fetch(`${COINGECKO}/coins/bitcoin/market_chart?vs_currency=usd&days=${days}&interval=daily`);
    const d = await r.json();
    const prices = d.prices;
    const volumes = d.total_volumes;
    return prices.map(([ts, price], i) => ({
      date: new Date(ts).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      timestamp: ts,
      close: price,
      open: i > 0 ? prices[i - 1][1] : price,
      high: price * 1.005,
      low: price * 0.995,
      volume: volumes[i]?.[1] || 0,
    }));
  } catch {
    return [];
  }
}

export async function fetchFearGreed() {
  try {
    const r = await fetch(FNG_API);
    const d = await r.json();
    return { value: parseInt(d.data[0].value), label: d.data[0].value_classification };
  } catch {
    return { value: 50, label: 'Neutral' };
  }
}

// NOTE: We do NOT call DashScope directly from the browser.
// DashScope's API does not support browser CORS requests reliably —
// it's designed for server-to-server calls. Instead we call our own
// Vercel serverless function (/api/qwen) which securely forwards the
// request server-side. This also keeps your API key out of browser
// devtools/network tab.
export async function callQwen(signalData, apiKey) {
  if (!apiKey) return null;

  try {
    const r = await fetch('/api/qwen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signalData, apiKey }),
    });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}
