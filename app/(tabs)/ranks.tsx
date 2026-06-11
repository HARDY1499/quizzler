import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Scanlines from '../../components/Scanlines';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { OTDB_TOPICS } from '../../lib/opentdb';
import { COLORS, FONT } from '../../lib/theme';

interface GlobalRow {
  user_id: string;
  username: string;
  xp: number;
  total_wins: number;
}
interface TopicRow {
  user_id: string;
  username: string;
  rating: number;
  wins: number;
  losses: number;
}

export default function RanksScreen() {
  const { userId } = useAuth();
  const [mode, setMode] = useState<string>('global'); // 'global' or topic_key
  const [globalRows, setGlobalRows] = useState<GlobalRow[]>([]);
  const [topicRows, setTopicRows] = useState<TopicRow[]>([]);

  async function load(m: string) {
    if (m === 'global') {
      const { data } = await supabase.from('global_leaderboard').select('*').limit(50);
      setGlobalRows((data as GlobalRow[]) ?? []);
    } else {
      const { data } = await supabase
        .from('leaderboard')
        .select('*')
        .eq('topic_key', m)
        .order('rating', { ascending: false })
        .limit(50);
      setTopicRows((data as TopicRow[]) ?? []);
    }
  }

  useFocusEffect(
    useCallback(() => {
      load(mode);
    }, [mode])
  );

  const filters = [{ key: 'global', name: 'GLOBAL', emoji: '🌐' }, ...OTDB_TOPICS];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>★ HI-SCORES ★</Text>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={filters}
        keyExtractor={(f) => f.key}
        style={{ maxHeight: 44, marginBottom: 12 }}
        contentContainerStyle={{ gap: 8 }}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => setMode(item.key)}
            style={[styles.filter, mode === item.key && { backgroundColor: COLORS.saffron }]}
          >
            <Text style={[styles.filterText, mode === item.key && { color: '#000' }]}>
              {item.emoji} {item.name.toUpperCase()}
            </Text>
          </Pressable>
        )}
      />
      {mode === 'global' ? (
        <FlatList
          data={globalRows}
          keyExtractor={(r) => r.user_id}
          contentContainerStyle={{ gap: 8, paddingBottom: 24 }}
          ListEmptyComponent={<Text style={styles.empty}>NO PLAYERS YET. BE THE FIRST!</Text>}
          renderItem={({ item, index }) => (
            <Row
              rank={index + 1}
              name={item.username}
              value={`${item.xp} XP`}
              sub={`${item.total_wins} WINS`}
              me={item.user_id === userId}
            />
          )}
        />
      ) : (
        <FlatList
          data={topicRows}
          keyExtractor={(r) => r.user_id}
          contentContainerStyle={{ gap: 8, paddingBottom: 24 }}
          ListEmptyComponent={<Text style={styles.empty}>NO RANKINGS YET ON THIS TOPIC.</Text>}
          renderItem={({ item, index }) => (
            <Row
              rank={index + 1}
              name={item.username}
              value={`${item.rating}`}
              sub={`${item.wins}W ${item.losses}L`}
              me={item.user_id === userId}
            />
          )}
        />
      )}
      <Scanlines />
    </View>
  );
}

function Row({ rank, name, value, sub, me }: { rank: number; name: string; value: string; sub: string; me: boolean }) {
  const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `${rank}.`;
  return (
    <View style={[styles.row, me && { borderColor: COLORS.gold }]}>
      <Text style={styles.rank}>{medal}</Text>
      <Text style={[styles.name, me && { color: COLORS.gold }]} numberOfLines={1}>
        {name.toUpperCase()}
        {me ? ' (YOU)' : ''}
      </Text>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={styles.value}>{value}</Text>
        <Text style={styles.sub}>{sub}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, padding: 16, paddingTop: 56 },
  title: { fontFamily: FONT, fontSize: 16, color: COLORS.saffron, marginBottom: 16, textAlign: 'center' },
  filter: { backgroundColor: COLORS.panel, borderWidth: 2, borderColor: COLORS.panelLight, paddingHorizontal: 12, justifyContent: 'center', height: 40 },
  filterText: { fontFamily: FONT, fontSize: 8, color: COLORS.text },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.panel, borderWidth: 2, borderColor: COLORS.panelLight, padding: 12, gap: 12 },
  rank: { fontFamily: FONT, fontSize: 12, color: COLORS.text, width: 40 },
  name: { fontFamily: FONT, fontSize: 10, color: COLORS.text, flex: 1 },
  value: { fontFamily: FONT, fontSize: 11, color: COLORS.gold },
  sub: { fontFamily: FONT, fontSize: 7, color: COLORS.textDim, marginTop: 4 },
  empty: { fontFamily: FONT, fontSize: 9, color: COLORS.textDim, textAlign: 'center', marginTop: 40, lineHeight: 16 },
});
