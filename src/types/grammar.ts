export type TenseId =
  | "present-simple"
  | "present-continuous"
  | "present-perfect"
  | "present-perfect-continuous"
  | "past-simple"
  | "past-continuous"
  | "past-perfect"
  | "past-perfect-continuous"
  | "future-simple"
  | "future-continuous"
  | "future-perfect"
  | "future-perfect-continuous"
  | "present-simple-passive"
  | "past-simple-passive";

export type TenseTimeGroup = "Present" | "Past" | "Future" | "Passive";

export type TenseCategory =
  | "Simple"
  | "Continuous"
  | "Perfect"
  | "Perfect Continuous"
  | "Passive";

export type Difficulty = "easy" | "medium" | "hard";
export type DifficultyFilter = Difficulty | "mixed";

export type WordRole =
  | "subject"
  | "aux"
  | "v1"
  | "ving"
  | "v2"
  | "v3"
  | "object"
  | "time"
  | "prep";

export type VerbForm = "V1" | "V2" | "V3" | "V-ing";

export type PracticeMode = "detective" | "builder";

export interface DetectiveQuestion {
  id: string;
  tenseId: TenseId;
  difficulty: Difficulty;
  sentence: string;
  translation: string;
  targetVerb: string;
  correctVerbForm: VerbForm;
  clueWords: string[];
  tenseOptions: TenseId[];
  explanation: string;
}

export interface BuilderBlock {
  id: string;
  text: string;
  role: WordRole;
}

export interface BuilderQuestion {
  id: string;
  tenseId: TenseId;
  difficulty: Difficulty;
  prompt: string;
  blocks: BuilderBlock[];
  answer: string[];
  hint: string;
  explanation: string;
}
