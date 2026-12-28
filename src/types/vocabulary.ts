import { Difficulty } from "./grammar";

export type VocabCategory =
  | "daily"
  | "verbs"
  | "work"
  | "travel"
  | "adjectives"
  | "custom";

export type BuiltinVocabCategory = Exclude<VocabCategory, "custom">;

export type VocabPartOfSpeech = "noun" | "verb" | "adj" | "adv" | "phrase";

export type VocabPracticeStyle = "multiple-choice" | "flashcard" | "typing";

export type VocabDirection = "en-to-th" | "th-to-en";

export interface VocabWord {
  id: string;
  word: string;
  phonetic?: string;
  partOfSpeech: VocabPartOfSpeech;
  meaning: string;
  category: VocabCategory;
  difficulty: Difficulty;
  example?: string;
  exampleTranslation?: string;
  isCustom?: boolean;
}

export interface VocabConfig {
  style: VocabPracticeStyle;
  direction: VocabDirection;
  selectedWordIds: string[];
  wordCount: number; // 1..N (user-chosen exact count)
  shuffleOrder: boolean;
  mistakesOnly: boolean;
}

export interface VocabStats {
  totalAttempts: number;
  totalCorrect: number;
  wrongWordIds: string[];
  masteredWordIds: string[];
  lastPracticedDate: string | null;
}
