import { Vibration } from 'react-native';
import * as Haptics from 'expo-haptics';
import { VIBRATION_PATTERNS } from '../constants/theme';

export function formatClockTime(ts) {
  const d = new Date(ts);
  const pad = (n, len = 2) => String(n).padStart(len, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`;
}

export function triggerAlertVibration(patternId = 'sos') {
  const preset = VIBRATION_PATTERNS[patternId] || VIBRATION_PATTERNS.sos;
  try {
    Vibration.vibrate(preset.pattern);
  } catch {
    // Ignore on platforms without vibration motor
  }
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  return preset.label;
}

export function createFlashLogEntry({
  label,
  category,
  detectedAt,
  flashOnAt,
  durationMs,
  vibrationLabel,
  source = 'Live Radar',
}) {
  const latencyMs = Math.max(1, Math.round(flashOnAt - detectedAt));
  return {
    id: `${detectedAt}-${Math.random().toString(36).slice(2, 7)}`,
    label,
    category,
    source,
    detectedAt,
    detectedTimeStr: formatClockTime(detectedAt),
    flashOnAt,
    flashOnTimeStr: formatClockTime(flashOnAt),
    latencyMs,
    durationMs,
    vibrationLabel,
  };
}

export function exportFlashLogsToCsv(logs) {
  const header = 'ID,Event,Category,Source,Detected Time,Flash Went On,Latency (ms),Flash Duration (ms),Vibration';
  const rows = logs.map((item) => {
    const safeLabel = `"${String(item.label).replace(/"/g, '""')}"`;
    return [
      item.id,
      safeLabel,
      item.category,
      item.source,
      item.detectedTimeStr,
      item.flashOnTimeStr,
      item.latencyMs,
      item.durationMs,
      `"${item.vibrationLabel}"`,
    ].join(',');
  });
  return [header, ...rows].join('\n');
}
