import React, { useState } from 'react';
import {
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS, PRESET_SOUNDS, VIBRATION_PATTERNS } from '../constants/theme';

export default function SleepAlarmsTab({
  sleepGuardOn,
  onToggleSleepGuard,
  selectedPattern,
  onSelectPattern,
  soundTriggers,
  onAddSoundTrigger,
  onRemoveSoundTrigger,
  customSounds,
  scheduledAlarmTime,
  onScheduleAlarm,
  onClearScheduledAlarm,
  onPreviewWakeAlarm,
}) {
  const [alarmInput, setAlarmInput] = useState('07:00');
  const [customKeyword, setCustomKeyword] = useState('');

  const handleAddKeywordTrigger = () => {
    const trimmed = customKeyword.trim();
    if (!trimmed) return;
    onAddSoundTrigger({
      id: `kw-${Date.now()}`,
      label: trimmed,
      soundId: trimmed.toLowerCase(),
      vibration: selectedPattern,
    });
    setCustomKeyword('');
  };

  return (
    <View style={styles.stack}>
      {/* Sleep Guard Wake Lock */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.cardTitle}>🌙 Overnight Sleep Guard</Text>
            <Text style={styles.helper}>
              Keeps screen awake overnight so sound-triggered wake strobes & repeating vibrations never sleep.
            </Text>
          </View>
          <Switch
            value={sleepGuardOn}
            onValueChange={onToggleSleepGuard}
            trackColor={{ false: COLORS.surfaceAlt, true: COLORS.primary }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* Vibration Pattern Selector */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Repeating Sleep Vibration Pattern</Text>
        <Text style={styles.helper}>
          Repeats every 2.4s alongside full-screen wake strobe until dismissed or snoozed.
        </Text>
        <View style={styles.patternList}>
          {Object.values(VIBRATION_PATTERNS).map((pat) => {
            const active = selectedPattern === pat.id;
            return (
              <TouchableOpacity
                key={pat.id}
                style={[styles.patternBtn, active && styles.patternBtnActive]}
                onPress={() => onSelectPattern(pat.id)}
              >
                <Text style={styles.patternText}>
                  {active ? '● ' : '○ '}
                  {pat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity style={styles.previewBtn} onPress={onPreviewWakeAlarm}>
          <Text style={styles.previewText}>⚡ Preview Vibration + Wake Flash</Text>
        </TouchableOpacity>
      </View>

      {/* Wake Me For a Particular Sound */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Wake Me For a Particular Sound</Text>
        <Text style={styles.helper}>
          Tap a preset or custom 3s sound below to arm a persistent vibrating wake alarm for it.
        </Text>

        <View style={styles.chipWrap}>
          {PRESET_SOUNDS.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={styles.presetBtn}
              onPress={() =>
                onAddSoundTrigger({
                  id: `${p.id}-${Date.now()}`,
                  label: p.label,
                  soundId: p.id,
                  vibration: selectedPattern,
                })
              }
            >
              <Text style={styles.presetText}>+ {p.label}</Text>
            </TouchableOpacity>
          ))}
          {customSounds.map((cs) => (
            <TouchableOpacity
              key={cs.id}
              style={[styles.presetBtn, { borderColor: COLORS.voice }]}
              onPress={() =>
                onAddSoundTrigger({
                  id: `${cs.id}-${Date.now()}`,
                  label: `Custom: ${cs.name}`,
                  soundId: cs.id,
                  vibration: selectedPattern,
                })
              }
            >
              <Text style={styles.presetText}>+ Custom: {cs.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Or type custom sound keyword..."
            placeholderTextColor={COLORS.textMuted}
            value={customKeyword}
            onChangeText={setCustomKeyword}
          />
          <TouchableOpacity style={styles.addBtn} onPress={handleAddKeywordTrigger}>
            <Text style={styles.addBtnText}>Arm</Text>
          </TouchableOpacity>
        </View>

        {soundTriggers.length > 0 && (
          <View style={styles.armedList}>
            <Text style={styles.subTitle}>Armed Sound Wake Triggers:</Text>
            {soundTriggers.map((t) => (
              <View key={t.id} style={styles.armedItem}>
                <Text style={styles.armedText}>
                  🔔 {t.label} ({VIBRATION_PATTERNS[t.vibration]?.label || t.vibration})
                </Text>
                <TouchableOpacity onPress={() => onRemoveSoundTrigger(t.id)}>
                  <Text style={styles.removeText}>Remove</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Scheduled Time Alarm */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Scheduled Wake-Up Alarm (24h HH:MM)</Text>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="07:00"
            placeholderTextColor={COLORS.textMuted}
            value={alarmInput}
            onChangeText={setAlarmInput}
          />
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => onScheduleAlarm(alarmInput.trim())}
          >
            <Text style={styles.addBtnText}>Set Alarm</Text>
          </TouchableOpacity>
        </View>
        {!!scheduledAlarmTime && (
          <View style={styles.rowBetween}>
            <Text style={styles.scheduledText}>⏰ Alarm set for {scheduledAlarmTime}</Text>
            <TouchableOpacity onPress={onClearScheduledAlarm}>
              <Text style={styles.removeText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: { color: COLORS.text, fontSize: 17, fontWeight: '800' },
  subTitle: { color: COLORS.textMuted, fontSize: 12, fontWeight: '700', marginTop: 4 },
  helper: { color: COLORS.textMuted, fontSize: 13, lineHeight: 18 },
  patternList: { gap: 8 },
  patternBtn: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  patternBtnActive: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(99, 102, 241, 0.2)',
  },
  patternText: { color: COLORS.text, fontWeight: '700', fontSize: 14 },
  previewBtn: {
    backgroundColor: COLORS.attention,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  previewText: { color: '#080B12', fontWeight: '900', fontSize: 15 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  presetBtn: {
    backgroundColor: COLORS.surfaceAlt,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  presetText: { color: COLORS.text, fontSize: 12, fontWeight: '700' },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.text,
    fontSize: 14,
  },
  addBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  addBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  armedList: { gap: 6 },
  armedItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    padding: 10,
    borderRadius: 8,
  },
  armedText: { color: COLORS.text, fontSize: 13, fontWeight: '600', flex: 1 },
  removeText: { color: COLORS.critical, fontWeight: '700', fontSize: 12 },
  scheduledText: { color: COLORS.success, fontWeight: '700', fontSize: 14 },
});
