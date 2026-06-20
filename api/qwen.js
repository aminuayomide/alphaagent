// api/qwen.js
// Vercel Serverless Function — runs on the server, not in the browser.
// Calls Groq (free, fast inference) as AlphaAgent's AI brain.
// Endpoint name kept as /api/qwen for compatibility with the rest of the app —
// only the implementation underneath changed.
//
// Endpoint: POST /api/qwen
// Body: { signalData: {...}, apiKey: "gsk_..." }

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile';

const SYSTEM_PROMPT = `You are AlphaAgent's AI trading brain — a disciplined, emotionless contrarian Bitcoin analyst.

Your philosophy: "Buy fear, sell greed, protect capital."

You receive quantitative signal data and must output a final trading decision as valid JSON.

DECISION RULES:
- BUY only when fear is high, RSI is oversold, and regime supports accumulation
- SELL when greed is extreme, RSI is overbought, and risk/reward is poor
- HOLD when signals conflict or confidence is too low to act
- Always factor in volatility — high volatility = smaller position / more caution
- Never FOMO. Never panic. Be the disciplined trader most people can't be.

You must respond with ONLY valid JSON — no preamble, no markdown, no explanation outside the JSON.

Output format:
{
  "decision": "BUY" | "SELL" | "HOLD",
  "confidence": <integer 0-100>,
  "reasoning": "<1-2 sentences explaining the decision in plain English>",
  "risk_note": "<any caution flag, or 'None'>",
  "position_size_modifier": <float 0.5-1.0>
}`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { signalData, apiKey } = req.body;

  if (!apiKey) {
    return res.status(400).json({ error: 'Missing API key' });
  }

  const userMessage = `Current market snapshot for BTC/USDT:

Technical Signals:
- RSI (1h): ${signalData.rsi1h ?? 'N/A'}
- RSI (4h): ${signalData.rsi4h ?? 'N/A'}
- Volatility (daily): ${signalData.volatility ? (signalData.volatility * 100).toFixed(2) + '%' : 'N/A'}
- Market Regime: ${signalData.regime ?? 'UNKNOWN'}

Sentiment:
- Fear & Greed Index: ${signalData.fearGreed ?? 50} (${signalData.fgLabel ?? 'Neutral'})

Quantitative Signal:
- Composite Score: ${signalData.signalScore ?? 0} (range: -1.0 sell -> +1.0 buy)
- Signal Components: ${JSON.stringify(signalData.components ?? {})}
- Quant Model Raw Decision: ${signalData.rawDecision ?? 'HOLD'}

Price: $${signalData.price ?? 'N/A'}

Make your final decision. Output only JSON.`;

  try {
    const response = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userMessage },
        ],
        max_tokens: 300,
        temperature: 0.2,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: `Groq API error: ${errText}` });
    }

    const data = await response.json();
    let content = data.choices[0].message.content.trim();

    // Strip markdown code fences if present
    if (content.startsWith('```')) {
      content = content.split('```')[1];
      if (content.startsWith('json')) content = content.slice(4);
    }
    content = content.trim();

    const result = JSON.parse(content);

    return res.status(200).json({
      decision: (result.decision || 'HOLD').toUpperCase(),
      confidence: parseInt(result.confidence ?? 50, 10),
      reasoning: result.reasoning || 'No reasoning provided.',
      risk_note: result.risk_note || 'None',
      position_size_modifier: parseFloat(result.position_size_modifier ?? 1.0),
      source: 'groq',
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Unknown error calling Groq' });
  }
}
