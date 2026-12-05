import React from 'react';
import { Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../constants/theme';
import { exportFlashLogsToCsv } from '../services/flashLogger';

export default function FlashLogTab({ logs, onClearLogs }) {
  const handleShareCsv = async () => {
    if (logs.length === 0) return;
    const csv = exportFlashLogsToCsv(logs);
    try {
      await Share.share({
        title: 'SoundSight Flash Log CSV',
        message: csv,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <View style={styles.stack}>
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>⚡ Event & Flash Timing Log</Text>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.exportBtn} onPress={handleShareCsv}>
              <Text style={styles.exportText}>Export CSV</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.clearBtn} onPress={onClearLogs}>
              <Text style={styles.clearText}>Clear</Text>
            </TouchableOpacity>
          </View>
        </View>
        <Text style={styles.helper}>
          Tracks Detected Time, exact Flash Went On paint timestamp (+ms latency), duration, and vibration pattern.
        </Text>

        {logs.length === 0 ? (
          <Text style={styles.empty}>
            No flash events logged yet. Trigger a sound alert or preview a sleep wake flash.
          </Text>
        ) : (
          <View style={styles.list}>
            {logs.map((item) => {
              const badgeColor =
                item.category === 'critical'
                  ? COLORS.critical
                  : item.category === 'voice'
                  ? COLORS.voice
                  : COLORS.attention;
              return (
                <View key={item.id} style={styles.logRow}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.eventTitle}>{item.label}</Text>
                    <View style={[styles.badge, { borderColor: badgeColor }]}>
                      <Text style={[styles.badgeText, { color: badgeColor }]}>
                        +{item.latencyMs} ms
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.meta}>
                    Detected: {item.detectedTimeStr}  |  Flash On: {item.flashOnTimeStr}
                  </Text>
                  <Text style={styles.meta}>
                    Vibration: {item.vibrationLabel}  |  Source: {item.source}
                  </Text>
                </View>
              );
            })}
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
  cardTitle: { color: COLORS.text, fontSize: 17, fontWeight: '800', flex: 1 },
  actions: { flexDirection: 'row', gap: 8 },
  exportBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  exportText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  clearBtn: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  clearText: { color: COLORS.textMuted, fontWeight: '700', fontSize: 12 },
  helper: { color: COLORS.textMuted, fontSize: 13, lineHeight: 18 },
  empty: { color: COLORS.textMuted, fontSize: 13, paddingVertical: 14, textAlign: 'center' },
  list: { gap: 10 },
  logRow: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  eventTitle: { color: COLORS.text, fontWeight: '800', fontSize: 14, flex: 1 },
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: { fontSize: 11, fontWeight: '800' },
  meta: { color: COLORS.textMuted, fontSize: 12 },
});
