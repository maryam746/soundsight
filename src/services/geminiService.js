const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

/**
 * Calls Gemini 2.5 Flash to summarize & translate an alert or spoken phrase
 * for deaf / hard-of-hearing users.
 */
export async function summarizeAndTranslateAlert({
  apiKey,
  eventLabel,
  transcriptText = '',
  targetLanguage = 'English',
}) {
  if (!apiKey || !apiKey.trim()) {
    return null;
  }

  const prompt = [
    'You are SoundSight, an accessibility assistant for deaf and hard-of-hearing users.',
    `Detected sound/event: "${eventLabel}".`,
    transcriptText ? `Spoken context: "${transcriptText}".` : '',
    `Provide a calm, 1-sentence actionable summary in ${targetLanguage}.`,
    'Do not use markdown or bullet points.',
  ]
    .filter(Boolean)
    .join(' ');

  const res = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey.trim())}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 120 },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 120)}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  return text || null;
}
