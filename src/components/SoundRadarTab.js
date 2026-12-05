import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS } from '../constants/theme';

export default function SoundRadarTab({
  isListening,
  onToggleListening,
  noiseLevel,
  threshold,
  onChangeThreshold,
  cooldownSec,
  onChangeCooldown,
  watchWords,
  onAddWatchWord,
  onRemoveWatchWord,
  customSounds,
  isRecordingCustom,
  onRecordCustomSound,
  onDeleteCustomSound,
  onSimulateAlert,
  onTestCaption,
  lastCaption,
  lastGeminiSummary,
}) {
  const [newWatchWord, setNewWatchWord] = useState('');
  const [customSoundName, setCustomSoundName] = useState('');
  const [captionInput, setCaptionInput] = useState('');

  const handleAddWord = () => {
    const trimmed = newWatchWord.trim();
    if (!trimmed) return;
    onAddWatchWord(trimmed);
    setNewWatchWord('');
  };

  const handleRecordCustom = () => {
    const name = customSoundName.trim() || `Custom Sound ${customSounds.length + 1}`;
    onRecordCustomSound(name);
    setCustomSoundName('');
  };

  const handleCaptionSubmit = () => {
    const trimmed = captionInput.trim();
    if (!trimmed) return;
    onTestCaption(trimmed);
    setCaptionInput('');
  };

  const meterPct = Math.min(100, Math.round(noiseLevel * 100));
  const thresholdPct = Math.min(100, Math.round(threshold * 100));

  return (
    <View style={styles.stack}>
      {/* Live Sound Radar Card */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Live Sound Radar</Text>
          <View style={[styles.pill, isListening ? styles.pillLive : styles.pillIdle]}>
            <Text style={styles.pillText}>{isListening ? '● BACKGROUND ACTIVE' : 'PAUSED'}</Text>
          </View>
        </View>

        <Text style={styles.label}>
          Room Sound Level: {meterPct}% (Trigger Threshold: {thresholdPct}%)
        </Text>
        <View style={styles.meterTrack}>
          <View
            style={[
              styles.meterFill,
              {
                width: `${meterPct}%`,
                backgroundColor: noiseLevel >= threshold ? COLORS.critical : COLORS.voice,
              },
            ]}
          />
          <View style={[styles.thresholdMarker, { left: `${thresholdPct}%` }]} />
        </View>

        <View style={styles.rowBetween}>
          <Text style={styles.smallLabel}>Sensitivity Threshold</Text>
          <View style={styles.stepperRow}>
            <TouchableOpacity
              style={styles.stepperBtn}
              onPress={() => onChangeThreshold(Math.max(0.2, +(threshold - 0.05).toFixed(2)))}
            >
              <Text style={styles.stepperText}>-</Text>
            </TouchableOpacity>
            <Text style={styles.stepperVal}>{thresholdPct}%</Text>
            <TouchableOpacity
              style={styles.stepperBtn}
              onPress={() => onChangeThreshold(Math.min(0.95, +(threshold + 0.05).toFixed(2)))}
            >
              <Text style={styles.stepperText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.rowBetween}>
          <Text style={styles.smallLabel}>Alert Cooldown</Text>
          <View style={styles.stepperRow}>
            <TouchableOpacity
              style={styles.stepperBtn}
              onPress={() => onChangeCooldown(Math.max(1, cooldownSec - 1))}
            >
              <Text style={styles.stepperText}>-</Text>
            </TouchableOpacity>
            <Text style={styles.stepperVal}>{cooldownSec}s</Text>
            <TouchableOpacity
              style={styles.stepperBtn}
              onPress={() => onChangeCooldown(Math.min(15, cooldownSec + 1))}
            >
              <Text style={styles.stepperText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Teach-Your-Own 3-Second Custom Sound */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Teach-Your-Own 3s Custom Sound</Text>
        <Text style={styles.helper}>
          Record 3 seconds of your intercom, kettle, or gate bell to match it live.
        </Text>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="e.g., Front Gate Bell"
            placeholderTextColor={COLORS.textMuted}
            value={customSoundName}
            onChangeText={setCustomSoundName}
          />
          <TouchableOpacity
            style={[styles.secondaryBtn, isRecordingCustom && styles.recordingBtn]}
            disabled={isRecordingCustom}
            onPress={handleRecordCustom}
          >
            <Text style={styles.secondaryBtnText}>
              {isRecordingCustom ? 'Recording 3s...' : '🎙 Record 3s'}
            </Text>
          </TouchableOpacity>
        </View>

        {customSounds.length > 0 && (
          <View style={styles.chipWrap}>
            {customSounds.map((cs) => (
              <TouchableOpacity
                key={cs.id}
                style={styles.chip}
                onPress={() => onDeleteCustomSound(cs.id)}
              >
                <Text style={styles.chipText}>{cs.name} ✕</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* Watch-Words & Live Captions */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Watch-Words & Context Captions</Text>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Add watch-word (e.g., Alex, Fire)"
            placeholderTextColor={COLORS.textMuted}
            value={newWatchWord}
            onChangeText={setNewWatchWord}
          />
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleAddWord}>
            <Text style={styles.secondaryBtnText}>+ Add</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.chipWrap}>
          {watchWords.map((w) => (
            <TouchableOpacity
              key={w}
              style={[styles.chip, styles.blueChip]}
              onPress={() => onRemoveWatchWord(w)}
            >
              <Text style={styles.chipText}>{w} ✕</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={[styles.inputRow, { marginTop: 10 }]}>
          <TextInput
            style={styles.input}
            placeholder="Simulate spoken caption to test watch-word..."
            placeholderTextColor={COLORS.textMuted}
            value={captionInput}
            onChangeText={setCaptionInput}
          />
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleCaptionSubmit}>
            <Text style={styles.secondaryBtnText}>Test</Text>
          </TouchableOpacity>
        </View>

        {!!lastCaption && (
          <View style={styles.captionBox}>
            <Text style={styles.captionText}>“{lastCaption}”</Text>
            {!!lastGeminiSummary && (
              <Text style={styles.geminiText}>AI Summary: {lastGeminiSummary}</Text>
            )}
          </View>
        )}
      </View>

      {/* Stage Calibration & Alert Simulator */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Stage Calibration & Alert Simulator</Text>
        <View style={styles.simRow}>
          <TouchableOpacity
            style={[styles.simBtn, { borderColor: COLORS.critical, backgroundColor: COLORS.criticalBg }]}
            onPress={() => onSimulateAlert('Smoke / Fire Alarm', 'critical', 'sos')}
          >
            <Text style={styles.simText}>🚨 Smoke Alarm</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.simBtn, { borderColor: COLORS.attention, backgroundColor: COLORS.attentionBg }]}
            onPress={() => onSimulateAlert('Door Knock', 'attention', 'rapid')}
          >
            <Text style={styles.simText}>🚪 Door Knock</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.simBtn, { borderColor: COLORS.voice, backgroundColor: COLORS.voiceBg }]}
            onPress={() => onSimulateAlert('Watch-Word: Name Called', 'voice', 'rapid')}
          >
            <Text style={styles.simText}>🗣 Name Called</Text>
          </TouchableOpacity>
        </View>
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
  helper: { color: COLORS.textMuted, fontSize: 13, lineHeight: 18 },
  label: { color: COLORS.textMuted, fontSize: 13, fontWeight: '600' },
  smallLabel: { color: COLORS.text, fontSize: 14, fontWeight: '600' },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  pillLive: { backgroundColor: COLORS.successBg, borderWidth: 1, borderColor: COLORS.success },
  pillIdle: { backgroundColor: COLORS.surfaceAlt, borderWidth: 1, borderColor: COLORS.border },
  pillText: { color: COLORS.text, fontSize: 11, fontWeight: '800' },
  meterTrack: {
    height: 14,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 999,
    overflow: 'hidden',
    position: 'relative',
  },
  meterFill: { height: '100%', borderRadius: 999 },
  thresholdMarker: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: '#FFFFFF',
  },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepperBtn: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    width: 34,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperText: { color: COLORS.text, fontSize: 18, fontWeight: '800' },
  stepperVal: { color: COLORS.text, fontSize: 14, fontWeight: '700', minWidth: 40, textAlign: 'center' },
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
  secondaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  recordingBtn: { backgroundColor: COLORS.critical },
  secondaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: COLORS.attentionBg,
    borderColor: COLORS.attention,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  blueChip: {
    backgroundColor: COLORS.voiceBg,
    borderColor: COLORS.voice,
  },
  chipText: { color: COLORS.text, fontSize: 12, fontWeight: '700' },
  captionBox: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.voice,
    gap: 6,
  },
  captionText: { color: COLORS.text, fontSize: 14, fontWeight: '600' },
  geminiText: { color: '#93C5FD', fontSize: 13 },
  simRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  simBtn: {
    flexGrow: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  simText: { color: COLORS.text, fontWeight: '700', fontSize: 13 },
});
