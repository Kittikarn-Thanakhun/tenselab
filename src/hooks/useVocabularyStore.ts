"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { vocabularyWords } from "@/data/vocabularyWords";
import {
  customVocabArraySchema,
  vocabStatsSchema,
} from "@/lib/schemas";
import { getLocalDateKey } from "@/lib/utils";
import { Difficulty } from "@/types/grammar";
import { VocabPartOfSpeech, VocabStats, VocabWord } from "@/types/vocabulary";

const CUSTOM_WORDS_KEY = "tenselab-vocab-custom";
const VOCAB_STATS_KEY = "tenselab-vocab-stats";

const EMPTY_STATS: VocabStats = {
  totalAttempts: 0,
  totalCorrect: 0,
  wrongWordIds: [],
  masteredWordIds: [],
  lastPracticedDate: null,
};

function readCustomWords(): VocabWord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_WORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const result = customVocabArraySchema.safeParse(parsed);
    return result.success ? result.data : [];
  } catch {
    return [];
  }
}

function readVocabStats(): VocabStats {
  if (typeof window === "undefined") return EMPTY_STATS;
  try {
    const raw = localStorage.getItem(VOCAB_STATS_KEY);
    if (!raw) return EMPTY_STATS;
    const parsed = JSON.parse(raw);
    const result = vocabStatsSchema.safeParse(parsed);
    return result.success ? result.data : EMPTY_STATS;
  } catch {
    return EMPTY_STATS;
  }
}

function writeCustomWords(words: VocabWord[]): void {
  try {
    localStorage.setItem(CUSTOM_WORDS_KEY, JSON.stringify(words));
  } catch {
    // Ignore storage errors
  }
}

function writeVocabStats(stats: VocabStats): void {
  try {
    localStorage.setItem(VOCAB_STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}

export interface AddCustomWordInput {
  word: string;
  meaning: string;
  partOfSpeech?: VocabPartOfSpeech;
  difficulty?: Difficulty;
  example?: string;
  exampleTranslation?: string;
}

export interface BulkAddResult {
  addedCount: number;
  skippedCount: number;
  addedIds: string[];
}

export function useVocabularyStore() {
  const [customWords, setCustomWords] = useState<VocabWord[]>([]);
  const [stats, setStats] = useState<VocabStats>(EMPTY_STATS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      setCustomWords(readCustomWords());
      setStats(readVocabStats());
      setLoaded(true);
    });

    const onStorage = (event: StorageEvent) => {
      if (event.key === CUSTOM_WORDS_KEY) {
        setCustomWords(readCustomWords());
      } else if (event.key === VOCAB_STATS_KEY) {
        setStats(readVocabStats());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const allWords = useMemo<VocabWord[]>(
    () => [...customWords, ...vocabularyWords],
    [customWords],
  );

  const addCustomWord = useCallback(
    (input: AddCustomWordInput): VocabWord | null => {
      const cleanWord = input.word.trim();
      const cleanMeaning = input.meaning.trim();
      if (!cleanWord || !cleanMeaning) return null;

      const existing = readCustomWords();
      const duplicate = existing.some(
        (item) => item.word.toLowerCase() === cleanWord.toLowerCase(),
      );
      if (duplicate) return null;

      const newEntry: VocabWord = {
        id: `custom-${crypto.randomUUID().slice(0, 8)}`,
        word: cleanWord,
        meaning: cleanMeaning,
        partOfSpeech: input.partOfSpeech ?? "noun",
        difficulty: input.difficulty ?? "medium",
        category: "custom",
        example: input.example?.trim() || undefined,
        exampleTranslation: input.exampleTranslation?.trim() || undefined,
        isCustom: true,
      };

      const next = [newEntry, ...existing];
      writeCustomWords(next);
      setCustomWords(next);
      return newEntry;
    },
    [],
  );

  const addCustomWordsBulk = useCallback((rawText: string): BulkAddResult => {
    const lines = rawText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const existing = readCustomWords();
    const seen = new Set(existing.map((w) => w.word.toLowerCase()));
    const toAdd: VocabWord[] = [];
    let skippedCount = 0;

    for (const line of lines) {
      // Supports "word - meaning", "word : meaning", "word = meaning", "word | meaning", or tab-separated
      const match = line.match(/^([^:=|\-\t]+?)\s*(?:[-:=|]|\t)\s*(.+)$/);
      if (!match) {
        skippedCount += 1;
        continue;
      }
      const cleanWord = match[1].trim();
      const cleanMeaning = match[2].trim();
      if (!cleanWord || !cleanMeaning) {
        skippedCount += 1;
        continue;
      }
      const lower = cleanWord.toLowerCase();
      if (seen.has(lower)) {
        skippedCount += 1;
        continue;
      }
      seen.add(lower);
      toAdd.push({
        id: `custom-${crypto.randomUUID().slice(0, 8)}`,
        word: cleanWord,
        meaning: cleanMeaning,
        partOfSpeech: "noun",
        difficulty: "medium",
        category: "custom",
        isCustom: true,
      });
    }

    if (toAdd.length > 0) {
      const next = [...toAdd, ...existing];
      writeCustomWords(next);
      setCustomWords(next);
    }

    return {
      addedCount: toAdd.length,
      skippedCount,
      addedIds: toAdd.map((item) => item.id),
    };
  }, []);

  const removeCustomWord = useCallback((id: string) => {
    setCustomWords((prev) => {
      const next = prev.filter((item) => item.id !== id);
      writeCustomWords(next);
      return next;
    });
    setStats((prev) => {
      const nextWrong = prev.wrongWordIds.filter((wid) => wid !== id);
      const nextMastered = prev.masteredWordIds.filter((wid) => wid !== id);
      if (
        nextWrong.length === prev.wrongWordIds.length &&
        nextMastered.length === prev.masteredWordIds.length
      ) {
        return prev;
      }
      const next: VocabStats = {
        ...prev,
        wrongWordIds: nextWrong,
        masteredWordIds: nextMastered,
      };
      writeVocabStats(next);
      return next;
    });
  }, []);

  const recordVocabAttempt = useCallback((wordId: string, isCorrect: boolean) => {
    setStats((prev) => {
      const wrongSet = new Set(prev.wrongWordIds);
      const masteredSet = new Set(prev.masteredWordIds);

      if (isCorrect) {
        wrongSet.delete(wordId);
        masteredSet.add(wordId);
      } else {
        wrongSet.add(wordId);
        masteredSet.delete(wordId);
      }

      const next: VocabStats = {
        totalAttempts: prev.totalAttempts + 1,
        totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
        wrongWordIds: Array.from(wrongSet),
        masteredWordIds: Array.from(masteredSet),
        lastPracticedDate: getLocalDateKey(),
      };
      writeVocabStats(next);
      return next;
    });
  }, []);

  const clearVocabStats = useCallback(() => {
    writeVocabStats(EMPTY_STATS);
    setStats(EMPTY_STATS);
  }, []);

  return {
    loaded,
    customWords,
    allWords,
    stats,
    addCustomWord,
    addCustomWordsBulk,
    removeCustomWord,
    recordVocabAttempt,
    clearVocabStats,
  };
}
