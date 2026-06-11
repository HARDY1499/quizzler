import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, RefreshControl } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Mascot from '../../components/Mascot';
import Scanlines from '../../components/Scanlines';
import { OTDB_TOPICS } from '../../lib/opentdb';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { playMusic } from '../../lib/audio';
import { COLORS, FONT } from '../../lib/theme';
import { Quiz, Topic } from '../../lib/types';

export default function PlayScreen() {
  const { profile } = useAuth();
  const [communityQuizzes, setCommunityQuizzes] = useState<Topic[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  async function loadQuizzes() {
    const { data } = await supabase
      .from('quizzes')
      .select('*')
      .eq('is_public', true)
      .order('plays', { ascending: false })
      .limit(20);
    if (data) {
      setCommunityQuizzes(
        (data as Quiz[]).map((q) => ({ key: `quiz:${q.id}`, name: q.title, emoji: q.emoji }))
      );
    }
  }

  useFocusEffect(
    useCallback(() => {
      playMusic('theme');
      loadQuizzes();
    }, [])
  );

  const topics: (Topic & { section?: string })[] = [...OTDB_TOPICS, ...communityQuizzes];

  function startMatch(topic: Topic) {
    router.push({
      pathname: '/searching',
      params: { topicKey: topic.key, topicName: topic.name },
    });
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.hello}>SAT SRI AKAL,</Text>
          <Text style={styles.name}>{profile?.username?.toUpperCase() ?? 'PLAYER'}</Text>
          <Text style={styles.xp}>XP {profile?.xp ?? 0}</Text>
        </View>
        <Mascot expression="neutral" size={72} />
      </View>
      <Text style={styles.sectionTitle}>CHOOSE YOUR BATTLEFIELD</Text>
      <FlatList
        data={topics}
        keyExtractor={(t) => t.key}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await loadQuizzes();
              setRefreshing(false);
            }}
            tintColor={COLORS.saffron}
          />
        }
        renderItem={({ item }) => (
          <Pressable style={styles.topicCard} onPress={() => startMatch(item)}>
            <Text style={{ fontSize: 28 }}>{item.emoji}</Text>
            <Text style={styles.topicName} numberOfLines={2}>
              {item.name.toUpperCase()}
            </Text>
            {item.key.startsWith('quiz:') && <Text style={styles.communityTag}>COMMUNITY</Text>}
          </Pressable>
        )}
      />
      <Scanlines />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, padding: 16, paddingTop: 56 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  hello: { fontFamily: FONT, fontSize: 9, color: COLORS.textDim },
  name: { fontFamily: FONT, fontSize: 16, color: COLORS.saffron, marginTop: 6 },
  xp: { fontFamily: FONT, fontSize: 9, color: COLORS.gold, marginTop: 6 },
  sectionTitle: { fontFamily: FONT, fontSize: 10, color: COLORS.text, marginBottom: 12 },
  topicCard: {
    flex: 1,
    backgroundColor: COLORS.panel,
    borderWidth: 3,
    borderColor: COLORS.panelLight,
    padding: 14,
    alignItems: 'center',
    gap: 8,
    minHeight: 100,
    justifyContent: 'center',
  },
  topicName: { fontFamily: FONT, fontSize: 8, color: COLORS.text, textAlign: 'center', lineHeight: 13 },
  communityTag: { fontFamily: FONT, fontSize: 6, color: COLORS.border },
});
