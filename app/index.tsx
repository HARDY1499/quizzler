import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, Animated } from 'react-native';
import { router } from 'expo-router';
import Mascot from '../components/Mascot';
import Scanlines from '../components/Scanlines';
import PixelButton from '../components/PixelButton';
import PixelPanel from '../components/PixelPanel';
import { useAuth } from '../lib/auth';
import { isConfigured } from '../lib/supabase';
import { playMusic } from '../lib/audio';
import { COLORS, FONT } from '../lib/theme';

export default function TitleScreen() {
  const { loading, profile, signInWithUsername } = useAuth();
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const blink = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(blink, { toValue: 0, duration: 0, delay: 600, useNativeDriver: true }),
        Animated.timing(blink, { toValue: 1, duration: 0, delay: 600, useNativeDriver: true }),
      ])
    ).start();
  }, [blink]);

  useEffect(() => {
    if (!loading && profile) router.replace('/(tabs)');
  }, [loading, profile]);

  useEffect(() => {
    playMusic('theme');
  }, []);

  async function handleStart() {
    setBusy(true);
    setError('');
    const err = await signInWithUsername(username);
    setBusy(false);
    if (err) setError(err);
    else router.replace('/(tabs)');
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Text style={styles.title}>QUIZZLER</Text>
      <Mascot expression="happy" size={160} />
      <Text style={styles.tagline}>THE QUIZMASTER AWAITS</Text>

      {!isConfigured ? (
        <PixelPanel style={{ marginTop: 24 }}>
          <Text style={styles.warn}>
            Supabase is not configured.{'\n\n'}Copy .env.example to .env and add your project keys, then restart. See README.md.
          </Text>
        </PixelPanel>
      ) : (
        <View style={{ width: '100%', maxWidth: 360, marginTop: 24, gap: 16 }}>
          <TextInput
            style={styles.input}
            placeholder="PICK A USERNAME"
            placeholderTextColor={COLORS.textDim}
            value={username}
            onChangeText={setUsername}
            maxLength={20}
            autoCapitalize="none"
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <PixelButton title={busy ? 'LOADING...' : 'PRESS START'} onPress={handleStart} disabled={busy} color={COLORS.maroon} />
          <Animated.Text style={[styles.insertCoin, { opacity: blink }]}>INSERT COIN</Animated.Text>
        </View>
      )}
      <Text style={styles.footer}>© 2026 SUPASINGH ARCADE SYSTEMS</Text>
      <Scanlines />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontFamily: FONT, fontSize: 36, color: COLORS.saffron, marginBottom: 24, textShadowColor: COLORS.border, textShadowOffset: { width: 4, height: 4 }, textShadowRadius: 0 },
  tagline: { fontFamily: FONT, fontSize: 10, color: COLORS.textDim, marginTop: 16 },
  input: { fontFamily: FONT, fontSize: 12, color: COLORS.text, backgroundColor: COLORS.panel, borderWidth: 3, borderColor: COLORS.saffron, padding: 16, textAlign: 'center' },
  error: { fontFamily: FONT, fontSize: 9, color: COLORS.wrong, textAlign: 'center' },
  warn: { fontFamily: FONT, fontSize: 9, color: COLORS.gold, lineHeight: 16, textAlign: 'center' },
  insertCoin: { fontFamily: FONT, fontSize: 10, color: COLORS.gold, textAlign: 'center', marginTop: 8 },
  footer: { fontFamily: FONT, fontSize: 7, color: COLORS.textDim, position: 'absolute', bottom: 24, alignSelf: 'center' },
});
