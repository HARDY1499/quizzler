import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, StyleSheet, Alert } from 'react-native';
import Mascot from '../../components/Mascot';
import PixelButton from '../../components/PixelButton';
import PixelPanel from '../../components/PixelPanel';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { COLORS, FONT } from '../../lib/theme';
import { QuizQuestionRow } from '../../lib/types';

const EMPTY_Q: QuizQuestionRow = { position: 0, question: '', correct: '', wrong1: '', wrong2: '', wrong3: '' };

export default function CreateScreen() {
  const { userId } = useAuth();
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState('❓');
  const [qs, setQs] = useState<QuizQuestionRow[]>([{ ...EMPTY_Q }]);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  function updateQ(i: number, field: keyof QuizQuestionRow, value: string) {
    setQs((prev) => prev.map((q, j) => (j === i ? { ...q, [field]: value } : q)));
  }

  function validate(): string | null {
    if (title.trim().length < 3) return 'Title needs at least 3 characters.';
    if (qs.length < 3) return 'Add at least 3 questions for a good match.';
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i];
      if (!q.question.trim() || !q.correct.trim() || !q.wrong1.trim() || !q.wrong2.trim() || !q.wrong3.trim()) {
        return `Question ${i + 1} is incomplete.`;
      }
    }
    return null;
  }

  async function save() {
    const err = validate();
    if (err) {
      Alert.alert('Hold on', err);
      return;
    }
    setBusy(true);
    const { data: quiz, error: qErr } = await supabase
      .from('quizzes')
      .insert({ owner: userId, title: title.trim(), emoji: emoji.trim() || '❓' })
      .select()
      .single();
    if (qErr || !quiz) {
      setBusy(false);
      Alert.alert('Error', qErr?.message ?? 'Could not save quiz.');
      return;
    }
    const rows = qs.map((q, i) => ({ ...q, position: i, quiz_id: quiz.id }));
    const { error: rErr } = await supabase.from('quiz_questions').insert(rows);
    setBusy(false);
    if (rErr) {
      Alert.alert('Error', rErr.message);
      return;
    }
    setSaved(true);
    setTitle('');
    setEmoji('❓');
    setQs([{ ...EMPTY_Q }]);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 48, gap: 16 }}>
      <Text style={styles.title}>QUIZ FORGE</Text>
      {saved && (
        <PixelPanel style={{ borderColor: COLORS.correct, alignItems: 'center' }}>
          <Mascot expression="celebrate" size={80} bounce={false} />
          <Text style={[styles.label, { color: COLORS.correct, marginTop: 8 }]}>QUIZ PUBLISHED!</Text>
        </PixelPanel>
      )}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          placeholder="QUIZ TITLE"
          placeholderTextColor={COLORS.textDim}
          value={title}
          onChangeText={setTitle}
          maxLength={60}
        />
        <TextInput
          style={[styles.input, { width: 64, textAlign: 'center' }]}
          placeholder="❓"
          placeholderTextColor={COLORS.textDim}
          value={emoji}
          onChangeText={setEmoji}
          maxLength={2}
        />
      </View>

      {qs.map((q, i) => (
        <PixelPanel key={i} style={{ gap: 8 }}>
          <Text style={styles.label}>QUESTION {i + 1}</Text>
          <TextInput
            style={styles.input}
            placeholder="THE QUESTION"
            placeholderTextColor={COLORS.textDim}
            value={q.question}
            onChangeText={(v) => updateQ(i, 'question', v)}
            multiline
          />
          <TextInput
            style={[styles.input, { borderColor: COLORS.correct }]}
            placeholder="CORRECT ANSWER"
            placeholderTextColor={COLORS.textDim}
            value={q.correct}
            onChangeText={(v) => updateQ(i, 'correct', v)}
          />
          {(['wrong1', 'wrong2', 'wrong3'] as const).map((f, wi) => (
            <TextInput
              key={f}
              style={[styles.input, { borderColor: COLORS.wrong }]}
              placeholder={`WRONG ANSWER ${wi + 1}`}
              placeholderTextColor={COLORS.textDim}
              value={q[f]}
              onChangeText={(v) => updateQ(i, f, v)}
            />
          ))}
          {qs.length > 1 && (
            <PixelButton
              small
              title="REMOVE"
              color={COLORS.wrong}
              onPress={() => setQs((prev) => prev.filter((_, j) => j !== i))}
            />
          )}
        </PixelPanel>
      ))}

      <PixelButton title="+ ADD QUESTION" color={COLORS.panelLight} onPress={() => setQs((prev) => [...prev, { ...EMPTY_Q }])} />
      <PixelButton title={busy ? 'PUBLISHING...' : 'PUBLISH QUIZ'} color={COLORS.correct} disabled={busy} onPress={save} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, padding: 16, paddingTop: 56 },
  title: { fontFamily: FONT, fontSize: 16, color: COLORS.saffron, textAlign: 'center', marginBottom: 8 },
  label: { fontFamily: FONT, fontSize: 9, color: COLORS.saffron },
  input: { fontFamily: FONT, fontSize: 10, color: COLORS.text, backgroundColor: COLORS.bg, borderWidth: 2, borderColor: COLORS.panelLight, padding: 12, lineHeight: 16 },
});
