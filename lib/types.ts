export interface Profile {
  id: string;
  username: string;
  country: string;
  xp: number;
}

export interface MatchQuestion {
  q: string;
  answers: string[];
  correct_index: number;
}

export interface Match {
  id: string;
  topic_key: string;
  topic_name: string;
  player1: string;
  player2: string;
  questions: MatchQuestion[];
  status: 'active' | 'finished';
  p1_score: number | null;
  p2_score: number | null;
  winner: string | null;
}

export interface Topic {
  key: string; // 'otdb:<id>' or 'quiz:<uuid>'
  name: string;
  emoji: string;
}

export interface Quiz {
  id: string;
  owner: string;
  title: string;
  emoji: string;
  description: string;
  is_public: boolean;
  plays: number;
}

export interface QuizQuestionRow {
  id?: string;
  quiz_id?: string;
  position: number;
  question: string;
  correct: string;
  wrong1: string;
  wrong2: string;
  wrong3: string;
}

export interface RatingRow {
  topic_key: string;
  topic_name: string;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  username?: string;
  user_id?: string;
}
