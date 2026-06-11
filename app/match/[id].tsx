import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Mascot, { Expression } from '../../components/Mascot';
import SpriteAnim, { AnimName, randomAnim } from '../../components/SpriteAnim';
import PixelHourglass from '../../components/PixelHourglass';
import Scanlines from '../../components/Scanlines';
import PixelButton from '../../components/PixelButton';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { fetchOtdbQuestions, questionsFromQuizRows } from '../../lib/opentdb';
import { playMusic, playSfx, stopMusic } from '../../lib/audio';
import { COLORS, FONT } from '../../lib/theme';
import { Match, MatchQuestion } from '../../lib/types';

const QUESTION_TIME = 20; // seconds per question (sand timers)
const OPTIONS_DELAY = 5; // seconds to read the question before options appear
const FEEDBACK_MS = 1800;

type Phase = 'loading' | 'countdown' | 'question' | 'feedback' | 'waiting' | 'results';

export default function MatchScreen() {
  const { id, topicKey, topicName } = useLocalSearchParams<{ id: string; topicKey?: string; topicName?: string }>();
  const { userId, refreshProfile } = useAuth();
  const isBot = id === 'bot';

  const [phase, setPhase] = useState<Phase>('loading');
  const [questions, setQuestions] = useState<MatchQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [myScore, setMyScore] = useState(0);
  const [oppScore, setOppScore] = useState(0);
  const [oppName, setOppName] = useState(isBot ? 'SINGH-BOT' : '???');
  const [oppDone, setOppDone] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME);
  const [showOptions, setShowOptions] = useState(false);
  const [waitAnim, setWaitAnim] = useState<AnimName>('idle');
  const [countdown, setCountdown] = useState(3);
  const [finalOppScore, setFinalOppScore] = useState<number | null>(null);
  const [error, setError] = useState('');

  const matchRef = useRef<Match | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const myScoreRef = useRef(0);
  const tickPlayed = useRef(false);

  // ---------- setup ----------
  useEffect(() => {
    playMusic('battle');
    (async () => {
      try {
        if (isBot) {
          const qs = topicKey!.startsWith('quiz:')
            ? questionsFromQuizRows(
                (await supabase.from('quiz_questions').select('*').eq('quiz_id', topicKey!.split(':')[1])).data ?? []
              )
            : await fetchOtdbQuestions(topicKey!);
          setQuestions(qs);
        } else {
          const { data, error: mErr } = await supabase.from('matches').select('*').eq('id', id).single();
          if (mErr || !data) throw new Error('Match not found.');
          const match = data as Match;
          matchRef.current = match;
          setQuestions(match.questions);
          const oppId = match.player1 === userId ? match.player2 : match.player1;
          const { data: opp } = await supabase.from('profiles').select('username').eq('id', oppId).single();
          if (opp) setOppName(opp.username.toUpperCase());

          // live opponent progress
          const ch = supabase.channel(`match:${id}`);
          ch.on('broadcast', { event: 'progress' }, ({ payload }) => {
            if (payload.user !== userId) {
              setOppScore(payload.score);
              if (payload.done) {
                setOppDone(true);
                setFinalOppScore(payload.score);
              }
            }
          }).subscribe();
          channelRef.current = ch;
        }
        setPhase('countdown');
      } catch (e: any) {
        setError(e.message ?? 'Failed to load match.');
      }
    })();
    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
      stopMusic();
    };
  }, []);

  // ---------- countdown ----------
  useEffect(() => {
    if (phase !== 'countdown') return;
    if (countdown <= 0) {
      playSfx('go');
      setPhase('question');
      return;
    }
    playSfx('tick');
    const t = setTimeout(() => setCountdown((c) => c - 1), 800);
    return () => clearTimeout(t);
  }, [phase, countdown]);

  // ---------- question timer (20s sand timer, options revealed after 5s) ----------
  useEffect(() => {
    if (phase !== 'question') return;
    setTimeLeft(QUESTION_TIME);
    setPicked(null);
    setShowOptions(false);
    setWaitAnim(randomAnim());
    tickPlayed.current = false;
    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = (Date.now() - start) / 1000;
      const left = QUESTION_TIME - elapsed;
      if (elapsed >= OPTIONS_DELAY) {
        setShowOptions((s) => {
          if (!s) playSfx('go');
          return true;
        });
      }
      if (left <= 4 && !tickPlayed.current) {
        tickPlayed.current = true;
        playSfx('tick');
      }
      if (left <= 0) {
        clearInterval(interval);
        answer(-1, 0); // time out
      } else {
        setTimeLeft(left);
      }
    }, 100);
    return () => clearInterval(interval);
  }, [phase, qIndex]);

  // ---------- bot opponent ----------
  useEffect(() => {
    if (!isBot || phase !== 'question') return;
    const delay = (OPTIONS_DELAY + 1 + Math.random() * 11) * 1000;
    const t = setTimeout(() => {
      if (Math.random() < 0.62) {
        setOppScore((s) => s + 100 + Math.round(Math.random() * 60));
      }
    }, delay);
    return () => clearTimeout(t);
  }, [phase, qIndex, isBot]);

  function broadcast(score: number, done: boolean) {
    channelRef.current?.send({
      type: 'broadcast',
      event: 'progress',
      payload: { user: userId, score, done },
    });
  }

  // ---------- answer handling ----------
  function answer(index: number, secondsLeft: number) {
    if (picked !== null && index !== -1) return;
    const q = questions[qIndex];
    const correct = index === q.correct_index;
    const points = correct ? 100 + Math.round(secondsLeft * 5) : 0;
    const newScore = myScoreRef.current + points;
    myScoreRef.current = newScore;
    setMyScore(newScore);
    setPicked(index);
    setWasCorrect(correct);
    playSfx(correct ? 'correct' : 'wrong');
    const isLast = qIndex + 1 >= questions.length;
    if (!isBot) broadcast(newScore, isLast);
    setPhase('feedback');
    setTimeout(() => {
      if (isLast) finishMatch(newScore);
      else {
        setQIndex((i) => i + 1);
        setPhase('question');
      }
    }, FEEDBACK_MS);
  }

  async function finishMatch(finalScore: number) {
    if (isBot) {
      setFinalOppScore(oppScore);
      showResults(finalScore, oppScore);
      return;
    }
    setPhase('waiting');
    const { data } = await supabase.rpc('submit_score', { p_match_id: id, p_score: finalScore });
    if (data?.status === 'finished') {
      const { data: m } = await supabase.from('matches').select('*').eq('id', id).single();
      if (m) {
        const opp = m.player1 === userId ? m.p2_score : m.p1_score;
        setFinalOppScore(opp);
        showResults(finalScore, opp ?? 0);
        return;
      }
    }
    // not finished yet -> listen for the match row to settle
    const ch = supabase
      .channel(`match-row:${id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'matches', filter: `id=eq.${id}` },
        (payload: any) => {
          if (payload.new?.status === 'finished') {
            const opp = payload.new.player1 === userId ? payload.new.p2_score : payload.new.p1_score;
            setFinalOppScore(opp);
            supabase.removeChannel(ch);
            showResults(finalScore, opp ?? 0);
          }
        }
      )
      .subscribe();
    // fallback poll
    const poll = setInterval(async () => {
      const { data: m } = await supabase.from('matches').select('*').eq('id', id).single();
      if (m?.status === 'finished') {
        clearInterval(poll);
        const opp = m.player1 === userId ? m.p2_score : m.p1_score;
        setFinalOppScore(opp);
        showResults(finalScore, opp ?? 0);
      }
    }, 4000);
  }

  function showResults(mine: number, theirs: number) {
    stopMusic();
    playSfx(mine >= theirs ? 'victory' : 'defeat');
    refreshProfile();
    setPhase('results');
  }

  // ---------- render ----------
  if (error) {
    return (
      <View style={styles.center}>
        <Mascot expression="sad" size={120} />
        <Text style={styles.errorText}>{error}</Text>
        <PixelButton title="GO HOME" onPress={() => router.replace('/(tabs)')} style={{ marginTop: 24 }} />
      </View>
    );
  }

  if (phase === 'loading') {
    return (
      <View style={styles.center}>
        <Mascot expression="thinking" size={120} />
        <Text style={styles.statusText}>LOADING MATCH...</Text>
      </View>
    );
  }

  if (phase === 'countdown') {
    return (
      <View style={styles.center}>
        <Text style={styles.vs}>YOU  VS  {oppName}</Text>
        <SpriteAnim name="bhangra" size={130} />
        <Text style={styles.countdown}>{countdown > 0 ? countdown : 'GO!'}</Text>
        <Scanlines />
      </View>
    );
  }

  if (phase === 'waiting') {
    return (
      <View style={styles.center}>
        <Mascot expression="thinking" size={120} />
        <Text style={styles.statusText}>WAITING FOR {oppName}...</Text>
        <Text style={[styles.statusText, { color: COLORS.gold }]}>
          YOUR SCORE: {myScore} {'\n'}THEIR SCORE: {oppScore}
        </Text>
      </View>
    );
  }

  if (phase === 'results') {
    const theirs = finalOppScore ?? oppScore;
    const won = myScore > theirs;
    const draw = myScore === theirs;
    return (
      <View style={styles.center}>
        <Text style={[styles.resultTitle, { color: won ? COLORS.correct : draw ? COLORS.gold : COLORS.wrong }]}>
          {won ? 'VICTORY!' : draw ? 'DRAW!' : 'DEFEAT!'}
        </Text>
        {won ? <SpriteAnim name={waitAnim === 'idle' ? 'flex' : waitAnim} size={130} /> : <Mascot expression={draw ? 'neutral' : 'sad'} size={140} />}
        <View style={styles.scoreRow}>
          <View style={styles.scoreBox}>
            <Text style={styles.scoreLabel}>YOU</Text>
            <Text style={styles.scoreValue}>{myScore}</Text>
          </View>
          <Text style={styles.vsSmall}>VS</Text>
          <View style={styles.scoreBox}>
            <Text style={styles.scoreLabel}>{oppName}</Text>
            <Text style={styles.scoreValue}>{theirs}</Text>
          </View>
        </View>
        {isBot && <Text style={styles.botNote}>PRACTICE MATCH - NO RATING CHANGE</Text>}
        <PixelButton title="PLAY AGAIN" color={COLORS.correct} style={{ marginTop: 24 }} onPress={() => {
          stopMusic();
          router.replace({ pathname: '/searching', params: { topicKey: topicKey ?? matchRef.current?.topic_key, topicName: topicName ?? matchRef.current?.topic_name } });
        }} />
        <PixelButton title="HOME" style={{ marginTop: 12 }} onPress={() => router.replace('/(tabs)')} />
      </View>
    );
  }

  // question / feedback
  const q = questions[qIndex];
  const fracDone = Math.min(1, Math.max(0, 1 - timeLeft / QUESTION_TIME));

  return (
    <View style={styles.container}>
      <View style={styles.hud}>
        <View>
          <Text style={styles.hudName}>YOU</Text>
          <Text style={styles.hudScore}>{myScore}</Text>
        </View>
        <Text style={styles.hudQ}>
          {qIndex + 1}/{questions.length}
        </Text>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.hudName}>{oppName}</Text>
          <Text style={styles.hudScore}>{oppScore}{oppDone ? ' ✓' : ''}</Text>
        </View>
      </View>

      <View style={styles.hgRow}>
        <PixelHourglass fracDone={fracDone} />
        <Text style={styles.question}>{q.q}</Text>
        <PixelHourglass fracDone={fracDone} />
      </View>

      {phase === 'question' && !showOptions ? (
        <View style={styles.waitWrap}>
          <SpriteAnim name={waitAnim} size={140} />
          <Text style={styles.getReady}>GET READY...</Text>
        </View>
      ) : (
        <>
          {phase === 'feedback' && (
            <View style={styles.feedbackRow}>
              <Mascot expression={wasCorrect ? 'celebrate' : 'sad'} size={56} bounce={wasCorrect} />
              <Text style={[styles.getReady, { color: wasCorrect ? COLORS.correct : COLORS.wrong }]}>
                {wasCorrect ? 'SHABASH!' : picked === -1 ? "TIME'S UP!" : 'WRONG!'}
              </Text>
            </View>
          )}
          <View style={{ gap: 12, marginTop: 8 }}>
            {q.answers.map((a, i) => {
              let bg = COLORS.panel;
              if (phase === 'feedback') {
                if (i === q.correct_index) bg = COLORS.correct;
                else if (i === picked) bg = COLORS.wrong;
              }
              return (
                <Pressable
                  key={i}
                  disabled={phase === 'feedback'}
                  onPress={() => answer(i, timeLeft)}
                  style={[styles.answer, { backgroundColor: bg }]}
                >
                  <Text style={styles.answerText}>{a}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
      <Scanlines />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, padding: 16, paddingTop: 56 },
  center: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  hud: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  hudName: { fontFamily: FONT, fontSize: 8, color: COLORS.textDim },
  hudScore: { fontFamily: FONT, fontSize: 14, color: COLORS.gold, marginTop: 4 },
  hudQ: { fontFamily: FONT, fontSize: 10, color: COLORS.text },
  hgRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  waitWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  feedbackRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginVertical: 8 },
  getReady: { fontFamily: FONT, fontSize: 11, color: COLORS.gold },
  question: { fontFamily: FONT, fontSize: 12, color: COLORS.text, lineHeight: 20, textAlign: 'center', flex: 1, minHeight: 80, textAlignVertical: 'center' },
  answer: { borderWidth: 3, borderColor: '#000', padding: 14 },
  answerText: { fontFamily: FONT, fontSize: 10, color: '#fff', textAlign: 'center', lineHeight: 16 },
  vs: { fontFamily: FONT, fontSize: 14, color: COLORS.text, marginBottom: 24, textAlign: 'center' },
  countdown: { fontFamily: FONT, fontSize: 40, color: COLORS.saffron, marginTop: 24 },
  statusText: { fontFamily: FONT, fontSize: 10, color: COLORS.text, marginTop: 24, textAlign: 'center', lineHeight: 18 },
  errorText: { fontFamily: FONT, fontSize: 10, color: COLORS.wrong, marginTop: 24, textAlign: 'center', lineHeight: 18 },
  resultTitle: { fontFamily: FONT, fontSize: 24, marginBottom: 24 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 24 },
  scoreBox: { backgroundColor: COLORS.panel, borderWidth: 3, borderColor: COLORS.saffron, padding: 16, alignItems: 'center', minWidth: 110 },
  scoreLabel: { fontFamily: FONT, fontSize: 8, color: COLORS.textDim },
  scoreValue: { fontFamily: FONT, fontSize: 18, color: COLORS.gold, marginTop: 8 },
  vsSmall: { fontFamily: FONT, fontSize: 10, color: COLORS.text },
  botNote: { fontFamily: FONT, fontSize: 7, color: COLORS.textDim, marginTop: 16 },
});
