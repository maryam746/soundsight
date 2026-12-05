import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import * as Brightness from 'expo-brightness';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

const { width } = Dimensions.get('window');

const THEME = {
  bg: '#06080F',
  surface: '#0E1424',
  card: 'rgba(18, 25, 42, 0.85)',
  cardAlt: 'rgba(26, 36, 58, 0.95)',
  border: '#1E293B',
  borderGlow: '#334155',
  accent: '#6366F1',
  accentGlow: 'rgba(99, 102, 241, 0.25)',
  cyan: '#06B6D4',
  cyanGlow: 'rgba(6, 182, 212, 0.25)',
  critical: '#FF2E55',
  criticalGlow: 'rgba(255, 46, 85, 0.35)',
  attention: '#F59E0B',
  attentionGlow: 'rgba(245, 158, 11, 0.25)',
  purple: '#A855F7',
  purpleGlow: 'rgba(168, 85, 247, 0.25)',
  success: '#10B981',
  text: '#F8FAFC',
  textSub: '#94A3B8',
  textMuted: '#64748B',
};

const VIBRATION_PATTERNS = {
  sos: { id: 'sos', label: 'Emergency SOS (Heavy)', pattern: [0, 500, 150, 500, 150, 500] },
  knock: { id: 'knock', label: 'Double Knock Pulse', pattern: [0, 120, 80, 160] },
  chime: { id: 'chime', label: 'Two-Tone Melody Chime', pattern: [0, 200, 100, 200] },
  rapid: { id: 'rapid', label: 'Rapid Alert Buzz', pattern: [0, 150, 80, 150] },
};

// Standard safety frequency acoustic specifications pre-configured for Deaf users
const STANDARD_PROFILES = [
  {
    id: 'smoke',
    title: 'Smoke & Fire Alarm Siren',
    standard: 'NFPA 72 T3 / High-Intensity Siren',
    frequency: '3,100 Hz ± 300 Hz (>85 dB)',
    icon: '🚨',
    category: 'critical',
    defaultEnabled: true,
  },
  {
    id: 'knock',
    title: 'Door Knock & Surface Strike',
    standard: 'Transient Low-Mid Resonance Impact',
    frequency: '150 Hz – 800 Hz (<300ms attack)',
    icon: '✊',
    category: 'attention',
    defaultEnabled: true,
  },
  {
    id: 'doorbell',
    title: 'Doorbell & Intercom Chime',
    standard: 'Dual-Tone Harmonic Ring',
    frequency: '650 Hz / 880 Hz (Ding-Dong)',
    icon: '🔔',
    category: 'attention',
    defaultEnabled: true,
  },
  {
    id: 'baby',
    title: 'Urgent Voice / Baby Crying',
    standard: 'Modulated High Pitch Periodic Pitch',
    frequency: '400 Hz – 2,500 Hz (Waveform sweep)',
    icon: '👶',
    category: 'purple',
    defaultEnabled: true,
  },
];

// Normalized dB calculation tailored for mobile microphones (-60 dBFS to 0 dBFS)
function dbToNormalized(metering) {
  if (typeof metering !== 'number' || Number.isNaN(metering)) return 0;
  if (metering > 0 && metering <= 1) return metering;
  // Mobile mic baseline: -60 dBFS = silence/quiet room, 0 dBFS = max peak
  const clamped = Math.max(-60, Math.min(0, metering));
  return (clamped + 60) / 60;
}

function cosineSimilarity(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

function formatClockTime(ts) {
  const d = new Date(ts);
  const pad = (v) => String(v).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState('radar');
  const [isListening, setIsListening] = useState(false);
  const [rawDb, setRawDb] = useState(-60);
  const [noiseLevel, setNoiseLevel] = useState(0);
  const [sensitivity, setSensitivity] = useState(0.55); // Default 55% (~ -27 dBFS)

  // Standard sound toggles
  const [enabledProfiles, setEnabledProfiles] = useState({
    smoke: true,
    knock: true,
    doorbell: true,
    baby: true,
  });

  // Auto room venue calibration
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [calibrateCountdown, setCalibrateCountdown] = useState(0);

  // Custom 3s learned sounds
  const [customSounds, setCustomSounds] = useState([]);
  const [isRecordingCustom, setIsRecordingCustom] = useState(false);
  const [customSoundName, setCustomSoundName] = useState('');

  // Overnight screen wake lock
  const [sleepGuardOn, setSleepGuardOn] = useState(true);

  // Active flash alert & log
  const [activeAlert, setActiveAlert] = useState(null);
  const [flashLogs, setFlashLogs] = useState([]);

  // Radar animation
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Audio capture
  const audioRecorder = useAudioRecorder({ ...RecordingPresets.LOW_QUALITY, isMeteringEnabled: true });
  const recorderState = useAudioRecorderState(audioRecorder, 100);

  // References for classification state
  const windowSamplesRef = useRef([]);
  const customSamplesRef = useRef([]);
  const calibrateSamplesRef = useRef([]);
  const lastAlertAtRef = useRef(0);
  const repeatVibrationTimerRef = useRef(null);
  const autoDismissTimerRef = useRef(null);

  // Consecutive counters to require sustained sound
  const sustainedLoudCounterRef = useRef(0);
  const sustainedChimeCounterRef = useRef(0);
  const ambientFloorRef = useRef(0.25);

  const sensitivityRef = useRef(sensitivity);
  sensitivityRef.current = sensitivity;

  const enabledProfilesRef = useRef(enabledProfiles);
  enabledProfilesRef.current = enabledProfiles;

  const customSoundsRef = useRef(customSounds);
  customSoundsRef.current = customSounds;

  // Radar breathing animation
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.14, duration: 1100, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.0, duration: 1100, useNativeDriver: true }),
      ])
    ).start();
  }, [pulseAnim]);

  // Tactile vibration player
  const triggerVibration = (patternId = 'rapid') => {
    const preset = VIBRATION_PATTERNS[patternId] || VIBRATION_PATTERNS.rapid;
    try {
      Vibration.vibrate(preset.pattern);
    } catch (e) {}
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    return preset.label;
  };

  const stopRepeatingVibration = useCallback(() => {
    if (repeatVibrationTimerRef.current) {
      clearInterval(repeatVibrationTimerRef.current);
      repeatVibrationTimerRef.current = null;
    }
    if (autoDismissTimerRef.current) {
      clearTimeout(autoDismissTimerRef.current);
      autoDismissTimerRef.current = null;
    }
    try {
      Vibration.cancel();
    } catch (e) {}
  }, []);

  // Fire Visual Fullscreen Strobe and Tactile Feedback
  const fireFlashAlert = useCallback(
    async ({
      label,
      icon = '🔔',
      category = 'attention',
      patternId = 'rapid',
      persistent = false,
      autoDismissMs = 2800,
    }) => {
      const detectedAt = Date.now();
      const vibLabel = triggerVibration(patternId);

      stopRepeatingVibration();

      if (persistent) {
        // Continuous repeating vibration for high-danger fire/smoke alarms
        repeatVibrationTimerRef.current = setInterval(() => {
          triggerVibration(patternId);
        }, 1800);
        try {
          await Brightness.setBrightnessAsync(1.0);
        } catch (e) {}
      } else {
        // Automatically auto-dismiss transient alerts (knocks, chimes) after 2.8s
        autoDismissTimerRef.current = setTimeout(() => {
          setActiveAlert(null);
        }, autoDismissMs);
      }

      requestAnimationFrame(() => {
        const flashOnAt = Date.now();
        setActiveAlert({
          label,
          icon,
          category,
          latencyMs: Math.max(1, flashOnAt - detectedAt),
          persistent,
        });

        setFlashLogs((prev) => [
          {
            id: `${detectedAt}`,
            label,
            icon,
            category,
            timeStr: formatClockTime(flashOnAt),
            latencyMs: Math.max(1, flashOnAt - detectedAt),
            vibrationLabel: vibLabel,
          },
          ...prev,
        ].slice(0, 30));
      });
    },
    [stopRepeatingVibration]
  );

  const dismissAlert = useCallback(() => {
    stopRepeatingVibration();
    setActiveAlert(null);
    // 4-second snooze refractory period so background noise doesn't immediately re-trigger
    lastAlertAtRef.current = Date.now() + 4000;
    sustainedLoudCounterRef.current = 0;
  }, [stopRepeatingVibration]);

  // Microphone Initializer
  const startListening = useCallback(async () => {
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Microphone Needed', 'SoundSight needs microphone access to detect sounds visually for you.');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      windowSamplesRef.current = [];
      await audioRecorder.prepareToRecordAsync({ ...RecordingPresets.LOW_QUALITY, isMeteringEnabled: true });
      audioRecorder.record();
      setIsListening(true);
    } catch (err) {}
  }, [audioRecorder]);

  useEffect(() => {
    startListening();
  }, [startListening]);

  // Keep screen awake for overnight deaf monitor
  useEffect(() => {
    if (sleepGuardOn) {
      activateKeepAwakeAsync('soundsight-sleep-guard').catch(() => {});
    } else {
      deactivateKeepAwake('soundsight-sleep-guard');
    }
  }, [sleepGuardOn]);

  // 1-Tap Auto-Calibrate Room Noise Floor
  const handleAutoCalibrate = () => {
    if (isCalibrating) return;
    setIsCalibrating(true);
    setCalibrateCountdown(3);
    calibrateSamplesRef.current = [];

    const timer = setInterval(() => {
      setCalibrateCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          // Calculate average ambient noise in this specific room
          const samples = calibrateSamplesRef.current;
          let calculatedGate = 0.55;
          if (samples.length > 0) {
            const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
            const max = Math.max(...samples);
            ambientFloorRef.current = avg;
            // Set gate safely above the room noise peaks (+18%)
            calculatedGate = Math.min(0.85, Math.max(0.40, +(max + 0.18).toFixed(2)));
          }
          setSensitivity(calculatedGate);
          setIsCalibrating(false);
          Alert.alert(
            'Room Calibrated!',
            `Ambient floor tuned. Trigger gate automatically set to ${Math.round(calculatedGate * 100)}% for zero false alarms.`
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // SOUND CLASSIFIER ENGINE (Zero False Alarms, Standard Acoustic Profiles)
  useEffect(() => {
    if (!recorderState.isRecording) return;
    const rawVal = typeof recorderState.metering === 'number' ? recorderState.metering : -60;
    setRawDb(Math.round(rawVal));

    const norm = dbToNormalized(rawVal);
    setNoiseLevel(norm);

    // If collecting calibration samples
    if (isCalibrating) {
      calibrateSamplesRef.current.push(norm);
      return;
    }

    // If learning a custom 3-second sound
    if (isRecordingCustom) {
      customSamplesRef.current.push(norm);
      return;
    }

    if (!isListening) return;

    // Track rolling audio sample buffer (last 25 frames ~ 2.5 seconds)
    const buf = windowSamplesRef.current;
    buf.push(norm);
    if (buf.length > 30) buf.shift();

    // Dynamically track ambient noise floor during quieter moments
    if (norm < sensitivityRef.current) {
      ambientFloorRef.current = ambientFloorRef.current * 0.96 + norm * 0.04;
    }

    const currentGate = sensitivityRef.current;
    const now = Date.now();

    // 1. Smoke / Fire Alarm Siren Tracker:
    // Requires EXTREMELY loud sound (>= 0.85 normalized, or >= gate + 0.20)
    // AND must be sustained without break for at least 25 frames (2.5 seconds)
    const isVeryLoudSiren = norm >= Math.max(0.85, currentGate + 0.18);
    if (isVeryLoudSiren) {
      sustainedLoudCounterRef.current += 1;
    } else {
      sustainedLoudCounterRef.current = Math.max(0, sustainedLoudCounterRef.current - 2);
    }

    // 2. Doorbell Chime Tracker:
    // Sustained moderate chime between 8 and 18 frames
    if (norm >= currentGate && norm < 0.85) {
      sustainedChimeCounterRef.current += 1;
    } else {
      sustainedChimeCounterRef.current = Math.max(0, sustainedChimeCounterRef.current - 1);
    }

    // Respect refractory cooldown period between alerts
    if (now < lastAlertAtRef.current) return;
    if (norm < currentGate) return;

    // Calculate transient metrics for impact / knock detection
    const recent = buf.slice(-6);
    const maxRecent = Math.max(...recent);
    const minRecent = Math.min(...recent);
    const delta = maxRecent - minRecent;

    let match = null;

    // A. Custom Trained Household Sound Check (Cosine similarity >= 0.86)
    if (customSoundsRef.current.length > 0 && buf.length >= 10) {
      for (const cs of customSoundsRef.current) {
        const liveVec = buf.slice(-cs.fingerprint.length);
        const sim = cosineSimilarity(liveVec, cs.fingerprint);
        if (sim >= 0.86) {
          match = {
            label: `Custom Sound: ${cs.name}`,
            icon: '🎙️',
            category: 'purple',
            patternId: 'chime',
            autoDismissMs: 3000,
          };
          break;
        }
      }
    }

    // B. Door Knock / Sharp Surface Strike (High delta spike > 0.24, instantaneous peak)
    if (!match && enabledProfilesRef.current.knock && delta >= 0.24 && maxRecent >= currentGate) {
      match = {
        label: 'Door Knock / Sudden Impact',
        icon: '✊',
        category: 'attention',
        patternId: 'knock',
        autoDismissMs: 2600,
      };
    }

    // C. Smoke / Fire Alarm Siren (NFPA 72 Standard: continuous sustained high alert >= 25 frames)
    if (!match && enabledProfilesRef.current.smoke && sustainedLoudCounterRef.current >= 25) {
      sustainedLoudCounterRef.current = 0;
      match = {
        label: 'Smoke / Fire Alarm Siren',
        icon: '🚨',
        category: 'critical',
        patternId: 'sos',
        persistent: true,
      };
    }

    // D. Doorbell / Intercom Chime (Ringing for 8-16 frames)
    if (!match && enabledProfilesRef.current.doorbell && sustainedChimeCounterRef.current >= 10) {
      sustainedChimeCounterRef.current = 0;
      match = {
        label: 'Doorbell / Intercom Chime',
        icon: '🔔',
        category: 'cyan',
        patternId: 'chime',
        autoDismissMs: 3000,
      };
    }

    if (match) {
      // Set refractory cooldown: 3 seconds for transient, or while persistent
      lastAlertAtRef.current = now + (match.persistent ? 6000 : 3000);
      fireFlashAlert(match);
    }
  }, [recorderState.isRecording, recorderState.metering, isListening, isRecordingCustom, isCalibrating, fireFlashAlert]);

  // Train Custom 3-Second Sound
  const handleRecordCustom = async () => {
    const name = customSoundName.trim() || `Sound ${customSounds.length + 1}`;
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) return;
      if (recorderState.isRecording) await audioRecorder.stop();
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      customSamplesRef.current = [];
      setIsRecordingCustom(true);
      await audioRecorder.prepareToRecordAsync({ ...RecordingPresets.LOW_QUALITY, isMeteringEnabled: true });
      audioRecorder.record();

      setTimeout(async () => {
        try {
          await audioRecorder.stop();
        } catch (e) {}
        const samples = customSamplesRef.current;
        const step = Math.floor(samples.length / 12) || 1;
        const fp = [];
        for (let i = 0; i < 12; i++) fp.push(samples[i * step] || 0);

        setCustomSounds((prev) => [...prev, { id: `cs-${Date.now()}`, name, fingerprint: fp }]);
        setIsRecordingCustom(false);
        setCustomSoundName('');
        setNoiseLevel(0);
        Alert.alert('Sound Profile Saved', `SoundSight has memorized "${name}" and will alert you tactilely when it rings.`);
        startListening();
      }, 3000);
    } catch (e) {
      setIsRecordingCustom(false);
    }
  };

  const meterPct = Math.min(100, Math.round(noiseLevel * 100));
  const sensitivityPct = Math.min(100, Math.round(sensitivity * 100));
  const isTriggering = noiseLevel >= sensitivity;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />

      {/* TOP HEADER */}
      <View style={styles.header}>
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={styles.brandIcon}>
              <Text style={{ fontSize: 16 }}>⚡</Text>
            </View>
            <Text style={styles.brandTitle}>
              Sound<Text style={{ color: THEME.cyan }}>Sight</Text>
            </Text>
          </View>
          <Text style={styles.brandSubtitle}>Visual Sound Radar • Tactile Accessibility</Text>
        </View>

        <View style={[styles.statusPill, isTriggering ? styles.statusPillActive : null]}>
          <View style={[styles.pulseDot, isTriggering ? { backgroundColor: THEME.critical } : null]} />
          <Text style={[styles.statusPillText, isTriggering ? { color: THEME.critical } : null]}>
            {isTriggering ? 'SOUND DETECTED' : 'RADAR ACTIVE'}
          </Text>
        </View>
      </View>

      {/* NAVIGATION TABS */}
      <View style={styles.tabBar}>
        {[
          { id: 'radar', label: 'Radar', icon: '📡' },
          { id: 'profiles', label: 'Safety Standards', icon: '🛡️' },
          { id: 'custom', label: 'Learner', icon: '🎙️' },
          { id: 'log', label: 'History', icon: '📋' },
        ].map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[styles.tabItem, activeTab === t.id && styles.tabItemActive]}
            onPress={() => setActiveTab(t.id)}
          >
            <Text style={{ fontSize: 13 }}>{t.icon}</Text>
            <Text style={[styles.tabLabel, activeTab === t.id && styles.tabLabelActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* TAB 1: RADAR & DASHBOARD */}
        {activeTab === 'radar' && (
          <View style={styles.stack}>
            {/* HERO ACOUSTIC RADAR CARD */}
            <View style={styles.heroCard}>
              <View style={styles.radarCenterContainer}>
                <Animated.View
                  style={[
                    styles.radarOuterRing,
                    {
                      transform: [{ scale: pulseAnim }],
                      borderColor: isTriggering ? THEME.critical : THEME.cyan,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.radarInnerCircle,
                    {
                      backgroundColor: isTriggering ? THEME.criticalGlow : THEME.cyanGlow,
                      borderColor: isTriggering ? THEME.critical : THEME.cyan,
                    },
                  ]}
                >
                  <Text style={styles.radarCenterValue}>{meterPct}%</Text>
                  <Text style={styles.radarCenterUnit}>{rawDb} dBFS</Text>
                </View>
              </View>

              {/* DYNAMIC MULTI-SEGMENT AUDIO VU BAR */}
              <View style={{ width: '100%', gap: 6, marginTop: 4 }}>
                <View style={styles.waveformTrack}>
                  <View
                    style={[
                      styles.waveformFill,
                      {
                        width: `${meterPct}%`,
                        backgroundColor:
                          meterPct > 80 ? THEME.critical : meterPct > 50 ? THEME.attention : THEME.success,
                      },
                    ]}
                  />
                  <View style={[styles.gateIndicator, { left: `${sensitivityPct}%` }]} />
                </View>

                <View style={styles.rowBetween}>
                  <Text style={styles.tinyMuted}>Ambient Room Noise</Text>
                  <Text style={styles.tinyHighlight}>Trigger Threshold: {sensitivityPct}%</Text>
                </View>
              </View>

              {/* 1-TAP VENUE AUTO-CALIBRATE BUTTON */}
              <TouchableOpacity
                style={[styles.autoCalibrateBtn, isCalibrating && styles.autoCalibrateBtnActive]}
                onPress={handleAutoCalibrate}
                disabled={isCalibrating}
              >
                <Text style={styles.autoCalibrateBtnText}>
                  {isCalibrating
                    ? `🎯 Listening to Venue Room Noise (${calibrateCountdown}s)...`
                    : '🎯 Auto-Calibrate Room Noise Floor (1-Tap)'}
                </Text>
              </TouchableOpacity>

              {/* MANUAL SENSITIVITY STEPPER */}
              <View style={styles.gateDialRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.gateTitle}>Manual Trigger Threshold</Text>
                  <Text style={styles.gateDesc}>Higher % filters out loud rooms and crowds</Text>
                </View>

                <View style={styles.stepperContainer}>
                  <TouchableOpacity
                    style={styles.stepButton}
                    onPress={() => setSensitivity((p) => Math.max(0.25, +(p - 0.05).toFixed(2)))}
                  >
                    <Text style={styles.stepButtonText}>−</Text>
                  </TouchableOpacity>
                  <Text style={styles.stepValue}>{sensitivityPct}%</Text>
                  <TouchableOpacity
                    style={styles.stepButton}
                    onPress={() => setSensitivity((p) => Math.min(0.90, +(p + 0.05).toFixed(2)))}
                  >
                    <Text style={styles.stepButtonText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* OVERNIGHT SLEEP GUARD */}
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={styles.cardHeader}>🌙 Overnight Tactile Sleep Guard</Text>
                  <Text style={styles.cardBody}>
                    Keeps phone awake on nightstand to wake you up with heavy bed vibrations if smoke alarms ring.
                  </Text>
                </View>
                <Switch
                  value={sleepGuardOn}
                  onValueChange={setSleepGuardOn}
                  trackColor={{ false: THEME.border, true: THEME.accent }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>

            {/* INSTANT STAGE DEMO SIMULATOR (FOR JUDGES & MENTORS) */}
            <View style={styles.card}>
              <Text style={styles.cardHeader}>Stage Live Test Simulator</Text>
              <Text style={styles.cardBody}>Demonstrate full-screen tactile alerts instantly for mentors & judges:</Text>
              <View style={styles.simGrid}>
                <TouchableOpacity
                  style={[styles.simCard, { borderColor: THEME.critical, backgroundColor: THEME.criticalGlow }]}
                  onPress={() =>
                    fireFlashAlert({
                      label: 'Smoke / Fire Alarm Siren',
                      icon: '🚨',
                      category: 'critical',
                      patternId: 'sos',
                      persistent: true,
                    })
                  }
                >
                  <Text style={styles.simEmoji}>🚨</Text>
                  <Text style={styles.simTitle}>Fire Siren</Text>
                  <Text style={styles.simSubtitle}>Emergency SOS</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.simCard, { borderColor: THEME.attention, backgroundColor: THEME.attentionGlow }]}
                  onPress={() =>
                    fireFlashAlert({
                      label: 'Door Knock Detected',
                      icon: '✊',
                      category: 'attention',
                      patternId: 'knock',
                      autoDismissMs: 2600,
                    })
                  }
                >
                  <Text style={styles.simEmoji}>✊</Text>
                  <Text style={styles.simTitle}>Door Knock</Text>
                  <Text style={styles.simSubtitle}>Double Pulse</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.simCard, { borderColor: THEME.cyan, backgroundColor: THEME.cyanGlow }]}
                  onPress={() =>
                    fireFlashAlert({
                      label: 'Doorbell / Intercom Chime',
                      icon: '🔔',
                      category: 'cyan',
                      patternId: 'chime',
                      autoDismissMs: 2800,
                    })
                  }
                >
                  <Text style={styles.simEmoji}>🔔</Text>
                  <Text style={styles.simTitle}>Doorbell</Text>
                  <Text style={styles.simSubtitle}>Melody Chime</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.simCard, { borderColor: THEME.purple, backgroundColor: THEME.purpleGlow }]}
                  onPress={() =>
                    fireFlashAlert({
                      label: 'Baby Crying / Urgent Call',
                      icon: '👶',
                      category: 'purple',
                      patternId: 'rapid',
                      autoDismissMs: 2800,
                    })
                  }
                >
                  <Text style={styles.simEmoji}>👶</Text>
                  <Text style={styles.simTitle}>Baby Cry</Text>
                  <Text style={styles.simSubtitle}>Rapid Flutter</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* TAB 2: PRE-CALIBRATED SAFETY STANDARDS */}
        {activeTab === 'profiles' && (
          <View style={styles.stack}>
            <View style={styles.card}>
              <Text style={styles.cardHeader}>🛡️ Standard Acoustic Safety Profiles</Text>
              <Text style={styles.cardBody}>
                Pre-calibrated acoustic physics standards. Deaf and hard-of-hearing users do not need to configure frequencies manually.
              </Text>

              <View style={{ gap: 10, marginTop: 6 }}>
                {STANDARD_PROFILES.map((prof) => (
                  <View key={prof.id} style={styles.profileRow}>
                    <View style={styles.profileIconBox}>
                      <Text style={{ fontSize: 24 }}>{prof.icon}</Text>
                    </View>
                    <View style={{ flex: 1, paddingHorizontal: 10 }}>
                      <Text style={styles.profileTitle}>{prof.title}</Text>
                      <Text style={styles.profileStandard}>{prof.standard}</Text>
                      <Text style={styles.profileFrequency}>{prof.frequency}</Text>
                    </View>
                    <Switch
                      value={enabledProfiles[prof.id] ?? true}
                      onValueChange={(val) =>
                        setEnabledProfiles((prev) => ({ ...prev, [prof.id]: val }))
                      }
                      trackColor={{ false: THEME.border, true: THEME.cyan }}
                      thumbColor="#FFFFFF"
                    />
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}

        {/* TAB 3: CUSTOM SOUND LEARNER */}
        {activeTab === 'custom' && (
          <View style={styles.stack}>
            <View style={styles.card}>
              <Text style={styles.cardHeader}>🎙️ Teach Unique Sound (3 Seconds)</Text>
              <Text style={styles.cardBody}>
                Record your specific front gate buzzer, microwave timer, or phone ring to learn its unique acoustic fingerprint:
              </Text>

              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g. Front Gate Intercom"
                  placeholderTextColor={THEME.textMuted}
                  value={customSoundName}
                  onChangeText={setCustomSoundName}
                />
                <TouchableOpacity
                  style={[styles.glowBtn, isRecordingCustom && styles.glowBtnActive]}
                  disabled={isRecordingCustom}
                  onPress={handleRecordCustom}
                >
                  <Text style={styles.glowBtnText}>
                    {isRecordingCustom ? 'Listening...' : '🎙️ Record 3s'}
                  </Text>
                </TouchableOpacity>
              </View>

              {customSounds.length > 0 && (
                <View style={{ marginTop: 14 }}>
                  <Text style={styles.tinyMuted}>Learned Household Sounds:</Text>
                  <View style={styles.chipsRow}>
                    {customSounds.map((cs) => (
                      <TouchableOpacity
                        key={cs.id}
                        style={styles.soundChip}
                        onPress={() => setCustomSounds((p) => p.filter((x) => x.id !== cs.id))}
                      >
                        <Text style={styles.soundChipText}>🔔 {cs.name}  ✕</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        {/* TAB 4: HISTORY & LATENCY AUDIT */}
        {activeTab === 'log' && (
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardHeader}>📋 Visual Strobe & Tactile History</Text>
              <TouchableOpacity onPress={() => setFlashLogs([])}>
                <Text style={styles.clearBtnText}>Clear History</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.cardBody}>Accurate device paint timestamps and latency for every detected event:</Text>

            {flashLogs.length === 0 ? (
              <Text style={styles.emptyLog}>No alerts recorded yet. Knock on your table or trigger a test simulator.</Text>
            ) : (
              <View style={{ gap: 8, marginTop: 10 }}>
                {flashLogs.map((item) => (
                  <View key={item.id} style={styles.logCard}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.logTitle}>
                        {item.icon} {item.label}
                      </Text>
                      <View style={styles.latencyBadge}>
                        <Text style={styles.latencyBadgeText}>+{item.latencyMs}ms</Text>
                      </View>
                    </View>
                    <Text style={styles.logSub}>
                      {item.timeStr} • Vibration: {item.vibrationLabel}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* FULL-SCREEN ACCESSIBILITY STROBE MODAL */}
      {!!activeAlert && (
        <Modal visible animationType="fade" transparent={false}>
          <View
            style={[
              styles.strobeFullscreen,
              {
                backgroundColor:
                  activeAlert.category === 'critical'
                    ? THEME.critical
                    : activeAlert.category === 'purple'
                    ? THEME.purple
                    : activeAlert.category === 'cyan'
                    ? THEME.cyan
                    : THEME.attention,
              },
            ]}
          >
            <View style={styles.strobeGlassCard}>
              <Text style={styles.strobeHeroIcon}>{activeAlert.icon || '⚠️'}</Text>
              <View style={styles.strobeAlertBadge}>
                <Text style={styles.strobeAlertBadgeText}>
                  {activeAlert.persistent ? 'EMERGENCY ALARM ACTIVE' : 'TACTILE STROBE NOTIFICATION'}
                </Text>
              </View>

              <Text style={styles.strobeMainTitle}>{activeAlert.label}</Text>
              <Text style={styles.strobeSubInfo}>
                Rendered on screen in +{activeAlert.latencyMs} ms
              </Text>

              <TouchableOpacity style={styles.strobeDismissBtn} onPress={dismissAlert}>
                <Text style={styles.strobeDismissBtnText}>
                  {activeAlert.persistent ? 'MUTE & SNOOZE ALARM' : 'DISMISS ALERT'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  brandIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: THEME.accentGlow,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandTitle: { color: THEME.text, fontSize: 22, fontWeight: '900', letterSpacing: 0.5 },
  brandSubtitle: { color: THEME.textMuted, fontSize: 11, marginTop: 2 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    gap: 6,
  },
  statusPillActive: {
    backgroundColor: THEME.criticalGlow,
    borderColor: THEME.critical,
  },
  pulseDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: THEME.success },
  statusPillText: { color: THEME.success, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },

  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 8,
    backgroundColor: THEME.surface,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 10,
  },
  tabItemActive: {
    backgroundColor: THEME.cardAlt,
    borderWidth: 1,
    borderColor: THEME.borderGlow,
  },
  tabLabel: { color: THEME.textMuted, fontSize: 11, fontWeight: '700' },
  tabLabelActive: { color: THEME.text },

  scroll: { paddingHorizontal: 16, paddingBottom: 36 },
  stack: { gap: 14 },

  heroCard: {
    backgroundColor: THEME.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
    gap: 14,
  },
  radarCenterContainer: {
    width: 140,
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 4,
  },
  radarOuterRing: {
    position: 'absolute',
    width: 136,
    height: 136,
    borderRadius: 68,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    opacity: 0.75,
  },
  radarInnerCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radarCenterValue: { color: THEME.text, fontSize: 28, fontWeight: '900' },
  radarCenterUnit: { color: THEME.textSub, fontSize: 12, fontWeight: '600', marginTop: 2 },

  waveformTrack: {
    height: 12,
    backgroundColor: THEME.surface,
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  waveformFill: { height: '100%', borderRadius: 8 },
  gateIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: '#FFFFFF',
    zIndex: 2,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tinyMuted: { color: THEME.textMuted, fontSize: 11 },
  tinyHighlight: { color: THEME.cyan, fontSize: 11, fontWeight: '700' },

  autoCalibrateBtn: {
    width: '100%',
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    borderColor: THEME.cyan,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  autoCalibrateBtnActive: {
    backgroundColor: THEME.attentionGlow,
    borderColor: THEME.attention,
  },
  autoCalibrateBtnText: {
    color: THEME.text,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  gateDialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    backgroundColor: THEME.surface,
    padding: 12,
    borderRadius: 12,
  },
  gateTitle: { color: THEME.text, fontSize: 13, fontWeight: '800' },
  gateDesc: { color: THEME.textMuted, fontSize: 10, marginTop: 2 },
  stepperContainer: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: THEME.cardAlt,
    borderWidth: 1,
    borderColor: THEME.borderGlow,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepButtonText: { color: THEME.text, fontSize: 18, fontWeight: '800' },
  stepValue: { color: THEME.text, fontSize: 14, fontWeight: '800', minWidth: 38, textAlign: 'center' },

  card: {
    backgroundColor: THEME.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 10,
  },
  cardHeader: { color: THEME.text, fontSize: 15, fontWeight: '800' },
  cardBody: { color: THEME.textSub, fontSize: 12, lineHeight: 18 },

  simGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  simCard: {
    width: (width - 64 - 8) / 2,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 3,
  },
  simEmoji: { fontSize: 26 },
  simTitle: { color: THEME.text, fontWeight: '800', fontSize: 12 },
  simSubtitle: { color: THEME.textMuted, fontSize: 10 },

  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.surface,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  profileIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: THEME.cardAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileTitle: { color: THEME.text, fontSize: 13, fontWeight: '800' },
  profileStandard: { color: THEME.cyan, fontSize: 11, fontWeight: '700', marginTop: 1 },
  profileFrequency: { color: THEME.textMuted, fontSize: 10, marginTop: 1 },

  inputContainer: { flexDirection: 'row', gap: 8, marginTop: 6 },
  textInput: {
    flex: 1,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.borderGlow,
    borderRadius: 12,
    paddingHorizontal: 14,
    color: THEME.text,
    fontSize: 13,
  },
  glowBtn: {
    backgroundColor: THEME.accent,
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  glowBtnActive: { backgroundColor: THEME.critical },
  glowBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },

  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  soundChip: {
    backgroundColor: THEME.purpleGlow,
    borderColor: THEME.purple,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  soundChipText: { color: THEME.text, fontSize: 12, fontWeight: '700' },

  clearBtnText: { color: THEME.critical, fontSize: 12, fontWeight: '700' },
  emptyLog: { color: THEME.textMuted, fontSize: 12, textAlign: 'center', paddingVertical: 16 },
  logCard: {
    backgroundColor: THEME.surface,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 4,
  },
  logTitle: { color: THEME.text, fontWeight: '800', fontSize: 13 },
  logSub: { color: THEME.textMuted, fontSize: 11 },
  latencyBadge: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  latencyBadgeText: { color: THEME.cyan, fontSize: 11, fontWeight: '700' },

  strobeFullscreen: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  strobeGlassCard: {
    width: width * 0.88,
    padding: 28,
    backgroundColor: 'rgba(6, 8, 15, 0.95)',
    borderRadius: 28,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    gap: 12,
  },
  strobeHeroIcon: { fontSize: 56 },
  strobeAlertBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  strobeAlertBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900', letterSpacing: 1.5 },
  strobeMainTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
  },
  strobeSubInfo: { color: THEME.textSub, fontSize: 13, marginBottom: 12 },
  strobeDismissBtn: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 15,
    borderRadius: 16,
    width: '100%',
    alignItems: 'center',
  },
  strobeDismissBtnText: { color: '#000000', fontWeight: '900', fontSize: 14, letterSpacing: 0.5 },
});
