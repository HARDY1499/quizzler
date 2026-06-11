import { MatchQuestion, Topic } from './types';

/** Curated Open Trivia DB categories with retro flair. */
export const OTDB_TOPICS: Topic[] = [
  { key: 'otdb:9', name: 'General Knowledge', emoji: '🧠' },
  { key: 'otdb:18', name: 'Computers', emoji: '💾' },
  { key: 'otdb:19', name: 'Mathematics', emoji: '➗' },
  { key: 'otdb:17', name: 'Science & Nature', emoji: '🔬' },
  { key: 'otdb:23', name: 'History', emoji: '🏛️' },
  { key: 'otdb:22', name: 'Geography', emoji: '🌍' },
  { key: 'otdb:15', name: 'Video Games', emoji: '🕹️' },
  { key: 'otdb:11', name: 'Film', emoji: '🎬' },
  { key: 'otdb:12', name: 'Music', emoji: '🎵' },
  { key: 'otdb:14', name: 'Television', emoji: '📺' },
  { key: 'otdb:21', name: 'Sports', emoji: '⚽' },
  { key: 'otdb:25', name: 'Art', emoji: '🎨' },
  { key: 'otdb:27', name: 'Animals', emoji: '🐯' },
  { key: 'otdb:20', name: 'Mythology', emoji: '⚡' },
  { key: 'otdb:10', name: 'Books', emoji: '📚' },
];

export const QUESTIONS_PER_MATCH = 7;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Fetch questions for an OpenTDB category key like 'otdb:18'. */
export async function fetchOtdbQuestions(topicKey: string): Promise<MatchQuestion[]> {
  const categoryId = topicKey.split(':')[1];
  const res = await fetch(
    `https://opentdb.com/api.php?amount=${QUESTIONS_PER_MATCH}&category=${categoryId}&type=multiple&encode=url3986`
  );
  const json = await res.json();
  if (json.response_code !== 0 || !json.results?.length) {
    throw new Error('Could not load questions. Try again in a few seconds.');
  }
  return json.results.map((r: any) => {
    const correct = decodeURIComponent(r.correct_answer);
    const answers = shuffle([correct, ...r.incorrect_answers.map((w: string) => decodeURIComponent(w))]);
    return {
      q: decodeURIComponent(r.question),
      answers,
      correct_index: answers.indexOf(correct),
    };
  });
}

/** Build MatchQuestions from custom quiz rows. */
export function questionsFromQuizRows(
  rows: { question: string; correct: string; wrong1: string; wrong2: string; wrong3: string }[]
): MatchQuestion[] {
  return shuffle(rows)
    .slice(0, QUESTIONS_PER_MATCH)
    .map((r) => {
      const answers = shuffle([r.correct, r.wrong1, r.wrong2, r.wrong3]);
      return { q: r.question, answers, correct_index: answers.indexOf(r.correct) };
    });
}
