import React, { useEffect, useRef } from 'react';
import { Animated, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../constants/theme';

export default function StrobeOverlay({
  activeAlert,
  isPersistentAlarm,
  onDismiss,
  onSnooze,
}) {
  const pulseAnim = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    if (!activeAlert) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.28,
          duration: 240,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [activeAlert, pulseAnim]);

  if (!activeAlert) return null;

  const bgColor =
    activeAlert.category === 'critical'
      ? COLORS.critical
      : activeAlert.category === 'voice'
      ? COLORS.voice
      : COLORS.attention;

  return (
    <Modal visible animationType="fade" transparent={false} statusBarTranslucent>
      <View style={styles.container}>
        <Animated.View style={[styles.strobeFill, { backgroundColor: bgColor, opacity: pulseAnim }]} />
        <View style={styles.content}>
          <Text style={styles.badge}>
            {activeAlert.category === 'critical'
              ? 'CRITICAL ALERT'
              : activeAlert.category === 'voice'
              ? 'WATCH-WORD DETECTED'
              : 'ATTENTION ALERT'}
          </Text>
          <Text style={styles.title}>{activeAlert.label}</Text>
          {!!activeAlert.summary && <Text style={styles.summary}>{activeAlert.summary}</Text>}
          {!!activeAlert.latencyMs && (
            <Text style={styles.meta}>Flash painted in +{activeAlert.latencyMs} ms</Text>
          )}

          <View style={styles.actions}>
            {isPersistentAlarm && (
              <TouchableOpacity style={styles.snoozeBtn} onPress={onSnooze}>
                <Text style={styles.snoozeText}>Snooze 5 min</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.dismissBtn} onPress={onDismiss}>
              <Text style={styles.dismissText}>Dismiss Alert</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  strobeFill: {
    ...StyleSheet.absoluteFillObject,
  },
  content: {
    padding: 28,
    alignItems: 'center',
    backgroundColor: 'rgba(8, 11, 18, 0.84)',
    borderRadius: 20,
    marginHorizontal: 20,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  badge: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 10,
  },
  summary: {
    color: '#E2E8F0',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 22,
  },
  meta: {
    color: '#CBD5E1',
    fontSize: 13,
    marginBottom: 22,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  dismissBtn: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: 12,
  },
  dismissText: {
    color: '#080B12',
    fontWeight: '800',
    fontSize: 16,
  },
  snoozeBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  snoozeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
});
