const DEFAULT_MODEL_CHAIN = [
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-2.5-flash-lite'
];

export function parseJsonBody(req) {
  if (!req?.body) return {};
  return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body;
}

function getModelCandidates() {
  const configured = (process.env.GEMINI_MODEL || '').trim();
  const list = configured
    ? [configured, ...DEFAULT_MODEL_CHAIN]
    : [...DEFAULT_MODEL_CHAIN];
  return Array.from(new Set(list));
}

function isTransientError(status, message = '') {
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  return /high demand|unavailable|overloaded|try again later|rate limit/i.test(message);
}

function isModelUnavailableError(status, message = '') {
  if (status === 404) return true;
  return /no longer available|not found|not supported/i.test(message);
}

export async function callGeminiWithFallback(payload) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      status: 400,
      error: 'Missing GEMINI_API_KEY in Vercel Environment Variables.'
    };
  }

  const candidates = getModelCandidates();
  let lastStatus = 503;
  let lastError = 'Gemini AI is temporarily busy. Please try again in a few seconds.';

  for (let idx = 0; idx < candidates.length; idx++) {
    const model = candidates[idx];
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const upstream = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await upstream.json().catch(() => ({}));

        if (upstream.ok) {
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (text) {
            return { ok: true, status: 200, text, model };
          }
          lastStatus = 502;
          lastError = 'Gemini returned an empty response.';
          break;
        }

        const msg = data?.error?.message || `Gemini API failed (${upstream.status}).`;
        lastStatus = upstream.status;
        lastError = msg;

        if (isModelUnavailableError(upstream.status, msg)) {
          break; // Immediately try next fallback model
        }

        if (isTransientError(upstream.status, msg)) {
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 450 + Math.floor(Math.random() * 250)));
            continue;
          }
          break; // Move to next fallback model after transient retry
        }

        // Non-retryable client/auth error
        return { ok: false, status: upstream.status, error: msg };
      } catch {
        lastStatus = 502;
        lastError = 'Failed to reach Gemini API.';
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 450));
          continue;
        }
      }
    }
  }

  return {
    ok: false,
    status: lastStatus,
    error: isTransientError(lastStatus, lastError)
      ? 'AI servers are temporarily busy due to high demand. Please retry in a few seconds, or upload a .csv / .ics / .json file.'
      : lastError
  };
}
