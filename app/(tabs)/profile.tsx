import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, Switch, StyleSheet } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Mascot from '../../components/Mascot';
import PixelButton from '../../components/PixelButton';
import PixelPanel from '../../components/PixelPanel';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { getAudioPrefs, setMusicEnabled, setSfxEnabled } from '../../lib/audio';
import { COLORS, FONT } from '../../lib/theme';
import { RatingRow } from '../../lib/types';

export default function ProfileScreen() {
  const { profile, userId, refreshProfile, signOut } = useAuth();
  const [ratings, setRatings] = useState<RatingRow[]>([]);
  const [prefs, setPrefs] = useState(getAudioPrefs());

  useFocusEffect(
    useCallback(() => {
      refreshProfile();
      (async () => {
        const { data } = await supabase
          .from('ratings')
          .select('*')
          .eq('user_id', userId)
          .order('rating', { ascending: false });
        setRatings((data as RatingRow[]) ?? []);
      })();
    }, [userId])
  );

  const totalWins = ratings.reduce((s, r) => s + r.wins, 0);
  const totalLosses = ratings.reduce((s, r) => s + r.losses, 0);

  return (
    <View style={styles.container}>
      <View style={{ alignItems: 'center' }}>
        <Mascot expression="happy" size={110} />
        <Text style={styles.username}>{profile?.username?.toUpperCase()}</Text>
        <Text style={styles.xp}>
          {profile?.xp ?? 0} XP · {totalWins}W {totalLosses}L
        </Text>
      </View>

      <PixelPanel style={{ marginTop: 16, gap: 12 }}>
        <View style={styles.prefRow}>
          <Text style={styles.prefLabel}>MUSIC</Text>
          <Switch
            value={prefs.musicEnabled}
            onValueChange={(v) => {
              setMusicEnabled(v);
              setPrefs(getAudioPrefs());
            }}
            trackColor={{ true: COLORS.saffron, false: COLORS.panelLight }}
          />
        </View>
        <View style={styles.prefRow}>
          <Text style={styles.prefLabel}>SOUND FX</Text>
          <Switch
            value={prefs.sfxEnabled}
            onValueChange={(v) => {
              setSfxEnabled(v);
              setPrefs(getAudioPrefs());
            }}
            trackColor={{ true: COLORS.saffron, false: COLORS.panelLight }}
          />
        </View>
      </PixelPanel>

      <Text style={styles.sectionTitle}>YOUR TOPIC RATINGS</Text>
      <FlatList
        data={ratings}
        keyExtractor={(r) => r.topic_key}
        contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
        ListEmptyComponent={<Text style={styles.empty}>PLAY A MATCH TO GET RATED!</Text>}
        renderItem={({ item }) => (
          <View style={styles.ratingRow}>
            <Text style={styles.ratingTopic} numberOfLines={1}>
              {(item.topic_name || item.topic_key).toUpperCase()}
            </Text>
            <Text style={styles.ratingValue}>{item.rating}</Text>
            <Text style={styles.ratingSub}>
              {item.wins}W {item.losses}L
            </Text>
          </View>
        )}
      />

      <PixelButton
        title="SIGN OUT"
        color={COLORS.wrong}
        onPress={async () => {
          await signOut();
          router.replace('/');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, padding: 16, paddingTop: 56 },
  username: { fontFamily: FONT, fontSize: 16, color: COLORS.saffron, marginTop: 12 },
  xp: { fontFamily: FONT, fontSize: 9, color: COLORS.gold, marginTop: 8 },
  sectionTitle: { fontFamily: FONT, fontSize: 10, color: COLORS.text, marginVertical: 12 },
  prefRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  prefLabel: { fontFamily: FONT, fontSize: 10, color: COLORS.text },
  ratingRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.panel, borderWidth: 2, borderColor: COLORS.panelLight, padding: 12, gap: 12 },
  ratingTopic: { fontFamily: FONT, fontSize: 9, color: COLORS.text, flex: 1 },
  ratingValue: { fontFamily: FONT, fontSize: 12, color: COLORS.gold },
  ratingSub: { fontFamily: FONT, fontSize: 7, color: COLORS.textDim },
  empty: { fontFamily: FONT, fontSize: 9, color: COLORS.textDim, textAlign: 'center', marginTop: 24, lineHeight: 16 },
});
