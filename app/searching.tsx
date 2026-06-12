import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import SpriteAnim, { AnimName, randomAnim } from '../components/SpriteAnim';
import Scanlines from '../components/Scanlines';
import PixelButton from '../components/PixelButton';
import { supabase } from '../lib/supabase';
import { fetchOtdbQuestions, questionsFromQuizRows } from '../lib/opentdb';
import { playSfx } from '../lib/audio';
import { COLORS, FONT } from '../lib/theme';
import { MatchQuestion } from '../lib/types';

export default function SearchingScreen() {
  const { topicKey, topicName } = useLocalSearchParams<{ topicKey: string; topicName: string }>();
  const [status, setStatus] = useState('LOADING QUESTIONS...');
  const [error, setError] = useState('');
  const [waitedLong, setWaitedLong] = useState(false);
  const [anim] = useState<AnimName>(() => randomAnim());
  const queueIdRef = useRef<string | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const doneRef = useRef(false);

  async function loadQuestions(): Promise<MatchQuestion[]> {
    if (topicKey!.startsWith('quiz:')) {
      const quizId = topicKey!.split(':')[1];
      const { data, error: qErr } = await supabase
        .from('quiz_questions')
        .select('*')
        .eq('quiz_id', quizId);
      if (qErr || !data || data.length < 1) throw new Error('This quiz has no questions yet.');
      return questionsFromQuizRows(data);
    }
    return fetchOtdbQuestions(topicKey!);
  }

  function goToMatch(matchId: string) {
    if (doneRef.current) return;
    doneRef.current = true;
    playSfx('match_found');
    cleanup();
    router.replace({ pathname: '/match/[id]', params: { id: matchId, topicKey, topicName } });
  }

  function cleanup() {
    if (channelRef.current) supabase.removeChannel(channelRef.current);
    channelRef.current = null;
  }

  async function cancelQueue() {
    if (queueIdRef.current) {
      await supabase.from('matchmaking_queue').delete().eq('id', queueIdRef.current);
    }
  }

  useEffect(() => {
    let longWaitTimer: ReturnType<typeof setTimeout>;
    (async () => {
      try {
        const questions = await loadQuestions();
        setStatus('SEARCHING FOR A CHALLENGER...');
        const { data, error: rpcErr } = await supabase.rpc('join_queue', {
          p_topic_key: topicKey,
          p_topic_name: topicName,
          p_questions: questions,
        });
        if (rpcErr) throw rpcErr;
        if (data.match_id) {
          goToMatch(data.match_id);
          return;
        }
        queueIdRef.current = data.queue_id;
        // wait for someone to match with us
        channelRef.current = supabase
          .channel(`queue:${data.queue_id}`)
          .on(
            'postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'matchmaking_queue', filter: `id=eq.${data.queue_id}` },
            (payload: any) => {
              if (payload.new?.match_id) goToMatch(payload.new.match_id);
            }
          )
          .subscribe();
        // safety net: poll every 3s in case realtime drops
        const poll: ReturnType<typeof setInterval> = setInterval(async () => {
          if (doneRef.current || !queueIdRef.current) return clearInterval(poll);
          const { data: row } = await supabase
            .from('matchmaking_queue')
            .select('match_id')
            .eq('id', queueIdRef.current)
            .maybeSingle();
          if (row?.match_id) {
            clearInterval(poll);
            goToMatch(row.match_id);
          }
        }, 3000);
        longWaitTimer = setTimeout(() => setWaitedLong(true), 12000);
      } catch (e: any) {
        setError(e.message ?? 'Something went wrong.');
      }
    })();
    return () => {
      clearTimeout(longWaitTimer);
      cleanup();
      if (!doneRef.current) cancelQueue();
    };
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.topic}>{topicName?.toUpperCase()}</Text>
      <SpriteAnim name={anim} size={100} />
      {error ? (
        <>
          <Text style={styles.error}>{error}</Text>
          <PixelButton title="GO BACK" onPress={() => router.back()} style={{ marginTop: 24 }} />
        </>
      ) : (
        <>
          <Text style={styles.status}>{status}</Text>
          <View style={{ height: 32 }} />
          {waitedLong && (
            <PixelButton
              title="PRACTICE VS SINGH-BOT"
              color={COLORS.panelLight}
              onPress={async () => {
                doneRef.current = true;
                await cancelQueue();
                cleanup();
                router.replace({ pathname: '/match/[id]', params: { id: 'bot', topicKey, topicName } });
              }}
            />
          )}
          <PixelButton
            title="CANCEL"
            color={COLORS.border}
            style={{ marginTop: 16 }}
            onPress={async () => {
              doneRef.current = true;
              await cancelQueue();
              cleanup();
              router.back();
            }}
          />
        </>
      )}
      <Scanlines />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  topic: { fontFamily: FONT, fontSize: 14, color: COLORS.saffron, marginBottom: 32, textAlign: 'center' },
  status: { fontFamily: FONT, fontSize: 10, color: COLORS.text, marginTop: 24, textAlign: 'center', lineHeight: 18 },
  error: { fontFamily: FONT, fontSize: 10, color: COLORS.wrong, marginTop: 24, textAlign: 'center', lineHeight: 18 },
});
