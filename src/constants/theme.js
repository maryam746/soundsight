export const COLORS = {
  bg: '#080B12',
  surface: '#111827',
  surfaceAlt: '#1A2234',
  border: '#2A344A',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  critical: '#EF4444',
  criticalBg: 'rgba(239, 68, 68, 0.18)',
  attention: '#F59E0B',
  attentionBg: 'rgba(245, 158, 11, 0.18)',
  voice: '#3B82F6',
  voiceBg: 'rgba(59, 130, 246, 0.18)',
  success: '#10B981',
  successBg: 'rgba(16, 185, 129, 0.18)',
  primary: '#6366F1',
};

export const VIBRATION_PATTERNS = {
  sos: {
    id: 'sos',
    label: 'Heavy SOS Pulse',
    // Wait 0ms, buzz 500, pause 150, buzz 500, pause 150, buzz 500
    pattern: [0, 500, 150, 500, 150, 500],
  },
  rapid: {
    id: 'rapid',
    label: 'Rapid Wake Pulse',
    pattern: [0, 180, 100, 180, 100, 180, 100, 180],
  },
  continuous: {
    id: 'continuous',
    label: 'Continuous Strong Buzz',
    pattern: [0, 800, 120, 800, 120, 800],
  },
};

export const PRESET_SOUNDS = [
  { id: 'smoke_alarm', label: 'Smoke / Fire Alarm', category: 'critical' },
  { id: 'baby_cry', label: 'Baby Crying', category: 'attention' },
  { id: 'door_knock', label: 'Door Knock / Doorbell', category: 'attention' },
  { id: 'phone_ring', label: 'Phone Ringing', category: 'attention' },
  { id: 'dog_bark', label: 'Dog Barking', category: 'attention' },
  { id: 'appliance_beep', label: 'Appliance / Kettle / Buzzer', category: 'attention' },
];
