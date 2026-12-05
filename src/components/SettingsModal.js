import React from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS } from '../constants/theme';

export default function SettingsModal({
  visible,
  onClose,
  geminiApiKey,
  onChangeApiKey,
  targetLanguage,
  onChangeLanguage,
}) {
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>⚙ Settings (Gemini Context & Translation)</Text>
          <Text style={styles.helper}>
            Optional: Add a Gemini API key to generate calm 1-sentence summaries and translate alerts using gemini-2.5-flash.
          </Text>

          <Text style={styles.label}>Gemini API Key</Text>
          <TextInput
            style={styles.input}
            placeholder="AIza..."
            placeholderTextColor={COLORS.textMuted}
            secureTextEntry
            value={geminiApiKey}
            onChangeText={onChangeApiKey}
          />

          <Text style={styles.label}>Target Language</Text>
          <TextInput
            style={styles.input}
            placeholder="English, Urdu, Spanish..."
            placeholderTextColor={COLORS.textMuted}
            value={targetLanguage}
            onChangeText={onChangeLanguage}
          />

          <TouchableOpacity style={styles.doneBtn} onPress={onClose}>
            <Text style={styles.doneText}>Save & Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  title: { color: COLORS.text, fontSize: 18, fontWeight: '800' },
  helper: { color: COLORS.textMuted, fontSize: 13, lineHeight: 18 },
  label: { color: COLORS.text, fontSize: 13, fontWeight: '700', marginTop: 4 },
  input: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.text,
    fontSize: 14,
  },
  doneBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  doneText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
});
