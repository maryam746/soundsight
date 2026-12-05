/**
 * Pure-JS acoustic & custom-sound fingerprint classifier for Expo Go.
 * Uses normalized microphone metering envelopes (-60 dBFS..0 dBFS -> 0..1)
 * so it runs reliably inside Expo Go without custom native C++ modules.
 */

export function dbToNormalized(db) {
  if (typeof db !== 'number' || Number.isNaN(db)) return 0;
  const clamped = Math.max(-60, Math.min(0, db));
  return (clamped + 60) / 60;
}

export function buildAcousticFingerprint(samples, bins = 24) {
  if (!samples || samples.length === 0) {
    return new Array(bins).fill(0);
  }
  const vec = new Array(bins).fill(0);
  const step = samples.length / bins;
  for (let i = 0; i < bins; i++) {
    const start = Math.floor(i * step);
    const end = Math.max(start + 1, Math.floor((i + 1) * step));
    let sum = 0;
    for (let j = start; j < end && j < samples.length; j++) {
      sum += samples[j];
    }
    vec[i] = sum / (end - start);
  }
  const norm = Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0)) || 1;
  return vec.map((v) => v / norm);
}

export function cosineSimilarity(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

/**
 * Analyzes a rolling window of normalized mic levels against sensitivity threshold,
 * custom 3-second fingerprints (with volume + shape gating), and acoustic heuristics.
 */
export function classifyLiveWindow(windowSamples, threshold, customSounds = []) {
  if (!windowSamples || windowSamples.length < 4) return null;

  const recent = windowSamples.slice(-8);
  const peak = Math.max(...recent);
  const avg = recent.reduce((a, b) => a + b, 0) / recent.length;

  // Ignore quiet background voices/chatter below threshold
  if (peak < threshold) return null;

  // 1. Strict custom 3s sound matching (shape + volume gate)
  if (customSounds.length > 0 && windowSamples.length >= 16) {
    const liveFp = buildAcousticFingerprint(windowSamples.slice(-24), 24);
    let bestSound = null;
    let bestScore = 0;
    for (const cs of customSounds) {
      const score = cosineSimilarity(liveFp, cs.fingerprint);
      if (score > bestScore) {
        bestScore = score;
        bestSound = cs;
      }
    }
    const minEnergy = Math.max(threshold * 0.78, (bestSound?.avgEnergy || 0.5) * 0.72);
    if (bestSound && bestScore >= 0.94 && avg >= minEnergy && peak >= threshold) {
      return {
        label: `Custom: ${bestSound.name}`,
        category: 'attention',
        confidence: bestScore,
        soundId: bestSound.id,
        isCustom: true,
      };
    }
  }

  // 2. Sustained loud alarm / siren
  const sustainedCount = recent.filter((v) => v >= threshold * 0.88).length;
  if (sustainedCount >= 6 && avg >= threshold * 0.9) {
    return {
      label: 'Loud Alarm / Siren Detected',
      category: 'critical',
      confidence: Math.min(0.99, avg + 0.15),
      soundId: 'smoke_alarm',
    };
  }

  // 3. Sharp transient impulse (door knock / glass) — require strong spike
  const prevAvg =
    recent.slice(0, 4).reduce((a, b) => a + b, 0) / Math.max(1, recent.slice(0, 4).length);
  if (peak >= threshold && peak - prevAvg >= 0.28) {
    return {
      label: 'Door Knock / Sharp Sound',
      category: 'attention',
      confidence: Math.min(0.95, peak),
      soundId: 'door_knock',
    };
  }

  return null;
}

export function matchWatchWords(text, watchWords = []) {
  if (!text || !watchWords.length) return [];
  const lower = text.toLowerCase();
  return watchWords.filter((w) => {
    const clean = w.trim().toLowerCase();
    return clean.length > 0 && lower.includes(clean);
  });
}
