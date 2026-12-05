# ⚡ SoundSight

> **Empowering Deaf & Hard-of-Hearing Individuals with Real-Time Visual Sound Radar & Tactile Haptics.**

[![Expo](https://img.shields.io/badge/Expo-SDK%2057-000020?style=for-the-badge&logo=expo)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React_Native-0.86-61DAFB?style=for-the-badge&logo=react)](https://reactnative.dev)
[![Accessibility](https://img.shields.io/badge/Accessibility-Deaf%20%26%20HOH-10B981?style=for-the-badge)](https://github.com)

---

## 📖 Overview

**SoundSight** bridges the auditory gap for deaf and hard-of-hearing individuals by translating acoustic environmental events into **high-contrast full-screen visual strobes** and **custom tactile vibration sequences** on mobile devices.

Unlike typical sound detectors that overwhelm users with false positives, SoundSight uses:
- **Acoustic Standards Pre-Calibrated (Zero Manual Math)**: Pre-configured thresholds conforming to NFPA 72 standards for emergency fire alarms, transient impact models for door knocks, dual-tone harmonics for doorbells, and modulated frequency profiles for urgent calls.
- **🎯 1-Tap Room Noise Floor Auto-Calibration**: Listens to venue noise for 3 seconds and automatically sets the optimal sensitivity gate so you never get false alarms in crowds or coffee shops.
- **Overnight Tactile Sleep Guard**: Keeps your device active on the nightstand so high-priority fire alarms or emergency knockings wake you up through heavy bed vibrations.
- **🎙️ 3-Second Sound Learner**: Record your personal intercom buzzer, microwave timer, or phone ring; SoundSight memorizes its acoustic fingerprint via cosine similarity.
- **Stage Demo Simulator**: 1-tap live test triggers designed for instant mentor & judge evaluation.

---

## 📱 Core Features

| Feature | Description | Feedback Type |
|---|---|---|
| **🚨 Smoke / Fire Alarm Siren** | NFPA 72 T3 standard (3,100 Hz sustained >85 dB for >2.5s) | Red Fullscreen Strobe + Continuous Heavy SOS Vibration |
| **✊ Door Knock / Strike** | Transient impact detection (<300ms spike, >0.24 delta) | Amber Strobe (Auto-dismisses in 2.6s) + Double Pulse |
| **🔔 Doorbell & Intercom** | Dual-tone harmonic chime (650 Hz / 880 Hz ring) | Cyan Strobe + Melody Vibration Chime |
| **👶 Baby Cry / Urgent Call** | Frequency-modulated periodic acoustic envelope | Purple Strobe + Rapid Vibration Flutter |
| **🎙️ Custom Sound Learner** | 3-second vector fingerprinting with cosine similarity matching | Violet Strobe + Custom Pattern |
| **📋 Strobe & Latency Log** | Logs exact hardware paint timestamps (`+ms` latency) | Visual History with CSV export capability |

---

## 🚀 Quick Start

### Option 1: Run in Cloud with Zero Setup (Expo Snack)
1. Open [Expo Snack](https://snack.expo.dev).
2. Set the Expo SDK version to **57.0.0**.
3. Paste the contents of `App.js` into the Snack editor.
4. Add the following dependencies in the `package.json` tab:
   ```json
   {
     "dependencies": {
       "expo-audio": "*",
       "expo-brightness": "*",
       "expo-haptics": "*",
       "expo-keep-awake": "*",
       "expo-status-bar": "*"
     }
   }
   ```
5. Click **My Device** and scan the QR code using the **Expo Go** app on iOS or Android.

### Option 2: Run Locally
```bash
git clone https://github.com/Maryam-Saleem/soundsight-expo.git
cd soundsight-expo
npm install
npx expo start
```
Scan the terminal QR code with **Expo Go** on your phone.

---

## 🛠️ Tech Stack & Architecture

- **Framework**: React Native & Expo (SDK 57)
- **Audio Capture & Metering**: `expo-audio` (`useAudioRecorder`, `useAudioRecorderState`)
- **Tactile Feedback**: `expo-haptics` & React Native `Vibration`
- **Visual Strobe System**: React Native `Modal`, `Animated`, and `expo-brightness`
- **Device Wake Control**: `expo-keep-awake`

---

## 📄 License
MIT License. Built for accessibility and inclusive computing.
