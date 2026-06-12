import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, Animated,
  useWindowDimensions, Easing,
} from 'react-native';
import { router } from 'expo-router';
import SpriteAnim from '../components/SpriteAnim';
import Scanlines from '../components/Scanlines';
import PixelButton from '../components/PixelButton';
import PixelPanel from '../components/PixelPanel';
import { useAuth } from '../lib/auth';
import { isConfigured, configProblem } from '../lib/supabase';
import { playMusic, playSfx } from '../lib/audio';
import { COLORS, FONT } from '../lib/theme';

type IntroPhase = 'levitate' | 'landing' | 'wave' | 'run';

export default function TitleScreen() {
  const { loading, profile, signInWithUsername } = useAuth();
  const { width: screenW } = useWindowDimensions();
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [intro, setIntro] = useState<IntroPhase>('levitate');

  const blink = useRef(new Animated.Value(1)).current;
  const hover = useRef(new Animated.Value(0)).current; // levitation bob
  const drop = useRef(new Animated.Value(0)).current;  // descend to ground
  const runX = useRef(new Animated.Value(0)).current;  // run across screen

  // returning player: skip the show
  useEffect(() => {
    if (!loading && profile && intro === 'levitate') router.replace('/(tabs)');
  }, [loading, profile]);

  useEffect(() => {
    playMusic('theme');
  }, []);

  // INSERT COIN blink
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(blink, { toValue: 0, duration: 0, delay: 600, useNativeDriver: true }),
        Animated.timing(blink, { toValue: 1, duration: 0, delay: 600, useNativeDriver: true }),
      ])
    ).start();
  }, [blink]);

  // levitation bob
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hover, { toValue: -8, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(hover, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    if (intro === 'levitate') loop.start();
    return () => loop.stop();
  }, [intro, hover]);

  /** land -> wave hello -> run off screen -> enter the arcade */
  function playIntroAndEnter() {
    setIntro('landing');
    playSfx('go');
    Animated.timing(drop, { toValue: 34, duration: 550, easing: Easing.bounce, useNativeDriver: true }).start(() => {
      setIntro('wave');
      playSfx('match_found');
      setTimeout(() => {
        setIntro('run');
        Animated.timing(runX, {
          toValue: screenW / 2 + 80, duration: 950, easing: Easing.in(Easing.quad), useNativeDriver: true,
        }).start(() => router.replace('/(tabs)'));
      }, 1500);
    });
  }

  async function handleStart() {
    if (busy || intro !== 'levitate') return;
    setBusy(true);
    setError('');
    const err = await signInWithUsername(username);
    setBusy(false);
    if (err) setError(err);
    else playIntroAndEnter();
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Text style={styles.title}>QUIZZLER</Text>

      <Animated.View
        style={{
          transform: [{ translateY: Animated.add(hover, drop) }, { translateX: runX }],
          height: 196,
          justifyContent: 'flex-end',
        }}
      >
        {intro === 'levitate' && <SpriteAnim name="yogi" size={150} fps={1.6} />}
        {intro === 'landing' && <SpriteAnim name="idle" size={76} fps={2} />}
        {intro === 'wave' && <SpriteAnim name="wave" size={76} fps={3} />}
        {intro === 'run' && <SpriteAnim name="run" size={76} fps={8} />}
      </Animated.View>
      <View style={styles.ground} />

      {intro === 'levitate' ? (
        !isConfigured ? (
          <PixelPanel style={{ marginTop: 24 }}>
            <Text style={styles.warn}>
              SUPABASE CONFIG PROBLEM:{'\n\n'}{configProblem}{'\n\n'}Fix .env, then restart with: npx expo start -c
            </Text>
          </PixelPanel>
        ) : (
          <View style={{ width: '100%', maxWidth: 360, marginTop: 20, gap: 16 }}>
            <TextInput
              style={styles.input}
              placeholder="PICK A USERNAME"
              placeholderTextColor={COLORS.textDim}
              value={username}
              onChangeText={setUsername}
              maxLength={20}
              autoCapitalize="none"
              onSubmitEditing={handleStart}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <PixelButton title={busy ? 'LOADING...' : 'PRESS START'} onPress={handleStart} disabled={busy} color={COLORS.maroon} />
            <Animated.Text style={[styles.insertCoin, { opacity: blink }]}>INSERT COIN</Animated.Text>
          </View>
        )
      ) : (
        <Text style={styles.welcome}>
          {intro === 'wave' ? 'SAT SRI AKAL!' : intro === 'run' ? 'LET THE GAMES BEGIN!' : ''}
        </Text>
      )}

      <Text style={styles.footer}>© 2026 SUPASINGH ARCADE SYSTEMS</Text>
      <Scanlines />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontFamily: FONT, fontSize: 36, color: COLORS.saffron, marginBottom: 20, textShadowColor: COLORS.border, textShadowOffset: { width: 4, height: 4 }, textShadowRadius: 0 },
  ground: { width: 240, height: 4, backgroundColor: COLORS.panelLight, marginTop: 2 },
  input: { fontFamily: FONT, fontSize: 12, color: COLORS.text, backgroundColor: COLORS.panel, borderWidth: 3, borderColor: COLORS.saffron, padding: 16, textAlign: 'center' },
  error: { fontFamily: FONT, fontSize: 9, color: COLORS.wrong, textAlign: 'center' },
  warn: { fontFamily: FONT, fontSize: 9, color: COLORS.gold, lineHeight: 16, textAlign: 'center' },
  insertCoin: { fontFamily: FONT, fontSize: 10, color: COLORS.gold, textAlign: 'center', marginTop: 8 },
  welcome: { fontFamily: FONT, fontSize: 13, color: COLORS.gold, marginTop: 28, textAlign: 'center' },
  footer: { fontFamily: FONT, fontSize: 7, color: COLORS.textDim, position: 'absolute', bottom: 24, alignSelf: 'center' },
});
