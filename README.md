# ⚡ AlphaAgent — AI-Powered Contrarian Bitcoin Trading System

> *"Buy fear, sell greed, protect capital — with discipline and zero emotion."*

Built for the **Bitget AI Hackathon | Trading Agent Track**

## Live Demo
Deploy URL goes here after Vercel deployment.

## Quick Start

```bash
npm install
npm start
```

Open http://localhost:3000, go to Settings, paste your Qwen API key, click Run Analysis.

## Deploy to Vercel

1. Push to GitHub
2. Go to vercel.com → New Project → import repo
3. Deploy (zero config needed)

## Tech Stack
- React 18 · Recharts · Lucide Icons
- Qwen AI (DashScope) for decisions
- CoinGecko API for live BTC data
- alternative.me Fear & Greed Index

## Strategy
Contrarian signal scoring across RSI (1h + 4h), Fear & Greed Index, and volatility regime detection — synthesised by Qwen AI into BUY/SELL/HOLD with plain-English reasoning and confidence score.
