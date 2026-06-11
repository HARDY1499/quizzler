import { Audio, AVPlaybackSource } from 'expo-av';

const MUSIC: Record<string, AVPlaybackSource> = {
  theme: require('../assets/audio/theme.wav'),
  battle: require('../assets/audio/battle.wav'),
};

const SFX: Record<string, AVPlaybackSource> = {
  correct: require('../assets/audio/sfx_correct.wav'),
  wrong: require('../assets/audio/sfx_wrong.wav'),
  tick: require('../assets/audio/sfx_tick.wav'),
  match_found: require('../assets/audio/sfx_match_found.wav'),
  victory: require('../assets/audio/sfx_victory.wav'),
  defeat: require('../assets/audio/sfx_defeat.wav'),
  go: require('../assets/audio/sfx_countdown_go.wav'),
};

let music: Audio.Sound | null = null;
let currentTrack: string | null = null;
let musicEnabled = true;
let sfxEnabled = true;

export async function initAudio() {
  await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: false });
}

export async function playMusic(track: 'theme' | 'battle') {
  if (!musicEnabled || currentTrack === track) return;
  await stopMusic();
  try {
    const { sound } = await Audio.Sound.createAsync(MUSIC[track], { isLooping: true, volume: 0.5 });
    music = sound;
    currentTrack = track;
    await sound.playAsync();
  } catch {}
}

export async function stopMusic() {
  if (music) {
    try {
      await music.stopAsync();
      await music.unloadAsync();
    } catch {}
    music = null;
    currentTrack = null;
  }
}

export async function playSfx(name: keyof typeof SFX) {
  if (!sfxEnabled) return;
  try {
    const { sound } = await Audio.Sound.createAsync(SFX[name], { volume: 0.8 });
    sound.setOnPlaybackStatusUpdate((s) => {
      if (s.isLoaded && s.didJustFinish) sound.unloadAsync();
    });
    await sound.playAsync();
  } catch {}
}

export function setMusicEnabled(on: boolean) {
  musicEnabled = on;
  if (!on) stopMusic();
}
export function setSfxEnabled(on: boolean) {
  sfxEnabled = on;
}
export function getAudioPrefs() {
  return { musicEnabled, sfxEnabled };
}
