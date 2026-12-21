import { parseJsonBody, callGeminiWithFallback } from './_gemini.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { systemInstruction, contents } = parseJsonBody(req);
    if (!Array.isArray(contents) || contents.length === 0) {
      return res.status(400).json({ error: 'Invalid chat payload.' });
    }

    const result = await callGeminiWithFallback({
      contents,
      systemInstruction: {
        parts: [{ text: String(systemInstruction || '') }]
      }
    });

    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }

    return res.status(200).json({ reply: result.text });
  } catch {
    return res.status(500).json({ error: 'Failed to contact Gemini API.' });
  }
}
