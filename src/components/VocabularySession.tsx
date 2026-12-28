"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  RotateCw,
  XCircle,
} from "lucide-react";
import { PART_OF_SPEECH_LABEL } from "@/data/vocabularyWords";
import { useVocabularyStore } from "@/hooks/useVocabularyStore";
import { useAudio } from "@/components/AudioProvider";
import { cn, seededShuffle, shuffle } from "@/lib/utils";
import {
  VocabConfig,
  VocabPracticeStyle,
  VocabWord,
} from "@/types/vocabulary";
import { SpeakButton } from "./SpeakButton";
import { SessionResultItem, SessionSummary } from "./SessionSummary";
import { VocabularySetup } from "./VocabularySetup";

const STYLE_LABEL: Record<VocabPracticeStyle, string> = {
  "multiple-choice": "ปรนัย",
  flashcard: "แฟลชการ์ด",
  typing: "พิมพ์สะกดคำ",
};

interface VocabularySessionProps {
  initialMode?: "all" | "mistakes";
}

function normalizeAnswer(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

function buildHintMask(word: string, revealLevel: number): string {
  const letters = Array.from(word);
  const nonSpaceCount = letters.filter((c) => c !== " ").length;
  return letters
    .map((ch, idx) => {
      if (ch === " " || ch === "-" || ch === "'") return ch;
      if (idx === 0) return ch;
      if (revealLevel >= 2 && idx === letters.length - 1) return ch;
      if (revealLevel >= 3 && idx % 2 === 0 && nonSpaceCount > 3) return ch;
      return "_";
    })
    .join(" ");
}

function selectWordsForConfig(
  config: VocabConfig,
  allWords: VocabWord[],
  forceShuffle = false,
): VocabWord[] {
  const byId = new Map(allWords.map((w) => [w.id, w]));
  const pool = config.selectedWordIds
    .map((id) => byId.get(id))
    .filter((item): item is VocabWord => Boolean(item));
  const ordered = config.shuffleOrder || forceShuffle ? shuffle(pool) : pool;
  return ordered.slice(0, Math.min(config.wordCount, ordered.length));
}

export function VocabularySession({
  initialMode = "all",
}: VocabularySessionProps) {
  const {
    loaded,
    allWords,
    customWords,
    stats,
    addCustomWord,
    addCustomWordsBulk,
    removeCustomWord,
    recordVocabAttempt,
  } = useVocabularyStore();
  const { playSound, stop: stopSpeech } = useAudio();

  const [phase, setPhase] = useState<"setup" | "playing">("setup");
  const [activeConfig, setActiveConfig] = useState<VocabConfig | null>(null);
  const [pool, setPool] = useState<VocabWord[]>([]);
  const [roundNonce, setRoundNonce] = useState(0);

  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [lastCorrect, setLastCorrect] = useState(false);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [hintLevel, setHintLevel] = useState(0);
  const [results, setResults] = useState<SessionResultItem[]>([]);
  const [finished, setFinished] = useState(false);

  const typingInputRef = useRef<HTMLInputElement>(null);

  const resetQuestionState = useCallback(() => {
    stopSpeech();
    setIndex(0);
    setAnswered(false);
    setLastCorrect(false);
    setSelectedChoiceId(null);
    setFlipped(false);
    setTypedAnswer("");
    setHintLevel(0);
    setResults([]);
    setFinished(false);
  }, [stopSpeech]);

  const startSession = useCallback(
    (config: VocabConfig, customPool?: VocabWord[]) => {
      const nextPool = customPool ?? selectWordsForConfig(config, allWords);
      setActiveConfig(config);
      setPool(nextPool);
      setRoundNonce((n) => n + 1);
      resetQuestionState();
      setPhase("playing");
    },
    [allWords, resetQuestionState],
  );

  const handleReturnToSetup = useCallback(() => {
    stopSpeech();
    setPhase("setup");
  }, [stopSpeech]);

  const currentWord = pool[index];
  const style = activeConfig?.style ?? "multiple-choice";
  const direction = activeConfig?.direction ?? "en-to-th";

  // Build 4 distinct choices for multiple-choice mode
  const choices = useMemo<VocabWord[]>(() => {
    if (!currentWord || style !== "multiple-choice") return [];
    const seenTexts = new Set<string>([
      direction === "en-to-th"
        ? currentWord.meaning.toLowerCase()
        : currentWord.word.toLowerCase(),
    ]);

    const samePos = allWords.filter(
      (w) =>
        w.id !== currentWord.id && w.partOfSpeech === currentWord.partOfSpeech,
    );
    const others = allWords.filter(
      (w) =>
        w.id !== currentWord.id && w.partOfSpeech !== currentWord.partOfSpeech,
    );

    const candidates = [
      ...seededShuffle(samePos, `${currentWord.id}-${roundNonce}-pos`),
      ...seededShuffle(others, `${currentWord.id}-${roundNonce}-other`),
    ];

    const distractors: VocabWord[] = [];
    for (const candidate of candidates) {
      if (distractors.length >= 3) break;
      const key =
        direction === "en-to-th"
          ? candidate.meaning.toLowerCase()
          : candidate.word.toLowerCase();
      if (seenTexts.has(key)) continue;
      seenTexts.add(key);
      distractors.push(candidate);
    }

    return seededShuffle(
      [currentWord, ...distractors],
      `${currentWord.id}-${roundNonce}-choices`,
    );
  }, [currentWord, style, direction, allWords, roundNonce]);

  const recordAndFinishQuestion = useCallback(
    (ok: boolean, usedHint: boolean) => {
      if (!currentWord) return;
      setAnswered(true);
      setLastCorrect(ok);
      playSound(ok ? "correct" : "wrong");
      recordVocabAttempt(currentWord.id, ok);
      setResults((prev) => [
        ...prev,
        {
          id: currentWord.id,
          label: `${currentWord.word} (${PART_OF_SPEECH_LABEL[currentWord.partOfSpeech].short})`,
          correctText: currentWord.meaning,
          isCorrect: ok,
          usedHint,
        },
      ]);
    },
    [currentWord, playSound, recordVocabAttempt],
  );

  const handleSelectChoice = useCallback(
    (choice: VocabWord) => {
      if (!currentWord || answered) return;
      setSelectedChoiceId(choice.id);
      recordAndFinishQuestion(choice.id === currentWord.id, false);
    },
    [currentWord, answered, recordAndFinishQuestion],
  );

  const handleNext = useCallback(() => {
    stopSpeech();
    if (index + 1 >= pool.length) {
      setFinished(true);
      return;
    }
    setIndex((v) => v + 1);
    setAnswered(false);
    setLastCorrect(false);
    setSelectedChoiceId(null);
    setFlipped(false);
    setTypedAnswer("");
    setHintLevel(0);
  }, [index, pool.length, stopSpeech]);

  const handleFlashcardRate = useCallback(
    (knewIt: boolean) => {
      if (!currentWord || !flipped || answered) return;
      recordAndFinishQuestion(knewIt, false);
      // Advance immediately after a brief visual feedback or move directly to next
      stopSpeech();
      if (index + 1 >= pool.length) {
        setFinished(true);
      } else {
        setIndex((v) => v + 1);
        setAnswered(false);
        setLastCorrect(false);
        setFlipped(false);
      }
    },
    [
      currentWord,
      flipped,
      answered,
      recordAndFinishQuestion,
      stopSpeech,
      index,
      pool.length,
    ],
  );

  const handleTypingSubmit = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (!currentWord) return;
      if (answered) {
        handleNext();
        return;
      }
      if (!typedAnswer.trim()) return;
      const ok =
        normalizeAnswer(typedAnswer) === normalizeAnswer(currentWord.word);
      recordAndFinishQuestion(ok, hintLevel > 0);
    },
    [
      currentWord,
      answered,
      typedAnswer,
      hintLevel,
      recordAndFinishQuestion,
      handleNext,
    ],
  );

  // Focus input automatically in typing mode
  useEffect(() => {
    if (
      phase === "playing" &&
      style === "typing" &&
      !answered &&
      !finished &&
      typingInputRef.current
    ) {
      typingInputRef.current.focus();
    }
  }, [phase, style, index, answered, finished]);

  // Keyboard shortcuts
  useEffect(() => {
    if (phase !== "playing" || !currentWord || finished) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const inInput =
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement;

      if (style === "multiple-choice") {
        if (inInput) return;
        if (!answered && ["1", "2", "3", "4"].includes(event.key)) {
          const picked = choices[Number(event.key) - 1];
          if (picked) {
            event.preventDefault();
            handleSelectChoice(picked);
          }
        } else if (answered && event.key === "Enter") {
          event.preventDefault();
          handleNext();
        }
      } else if (style === "flashcard") {
        if (inInput) return;
        if (event.code === "Space") {
          event.preventDefault();
          setFlipped((v) => !v);
        } else if (flipped && event.key === "1") {
          event.preventDefault();
          handleFlashcardRate(false);
        } else if (flipped && event.key === "2") {
          event.preventDefault();
          handleFlashcardRate(true);
        }
      } else if (style === "typing") {
        if (answered && event.key === "Enter") {
          event.preventDefault();
          handleNext();
        } else if (!inInput && !answered && event.key.toLowerCase() === "h") {
          event.preventDefault();
          setHintLevel((v) => Math.min(3, v + 1));
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    phase,
    currentWord,
    finished,
    style,
    answered,
    choices,
    flipped,
    handleSelectChoice,
    handleNext,
    handleFlashcardRate,
  ]);

  if (!loaded) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="surface-card h-96 animate-pulse" />
      </div>
    );
  }

  if (phase === "setup" || !activeConfig) {
    return (
      <VocabularySetup
        allWords={allWords}
        customWords={customWords}
        wrongWordIds={stats.wrongWordIds}
        masteredWordIds={stats.masteredWordIds}
        initialMistakesOnly={initialMode === "mistakes"}
        onAddCustomWord={addCustomWord}
        onAddCustomWordsBulk={addCustomWordsBulk}
        onRemoveCustomWord={removeCustomWord}
        onStart={(config) => startSession(config)}
      />
    );
  }

  const progressPct =
    pool.length > 0
      ? Math.round(((index + (answered ? 1 : 0)) / pool.length) * 100)
      : 0;

  return (
    <div className="mx-auto max-w-2xl">
      {finished ? (
        <SessionSummary
          title={`ฝึกคำศัพท์ · ${STYLE_LABEL[style]} (${pool.length} คำ)`}
          results={results}
          showDailyGoal={false}
          onRetryAll={() => {
            const reshuffled = selectWordsForConfig(
              activeConfig,
              allWords,
              true,
            );
            startSession(activeConfig, reshuffled);
          }}
          onRetryMistakes={() => {
            const wrongIdSet = new Set(
              results.filter((r) => !r.isCorrect).map((r) => r.id),
            );
            const wrongPool = pool.filter((w) => wrongIdSet.has(w.id));
            startSession(activeConfig, wrongPool);
          }}
          onChangeSettings={handleReturnToSetup}
        />
      ) : (
        currentWord && (
          <div className="space-y-4">
            {/* Focus Top Bar */}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleReturnToSetup}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <ArrowLeft size={14} />
                ตั้งค่า
              </button>

              <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                <span>
                  คำที่ {index + 1} / {pool.length}
                </span>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span className="text-slate-500 dark:text-slate-400">
                  {STYLE_LABEL[style]}
                </span>
              </div>

              {style === "typing" ? (
                <button
                  type="button"
                  onClick={() => setHintLevel((v) => Math.min(3, v + 1))}
                  disabled={answered || hintLevel >= 3}
                  className={cn(
                    "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition",
                    hintLevel > 0
                      ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                      : "text-slate-500 hover:bg-amber-50 hover:text-amber-700 dark:text-slate-400 dark:hover:bg-amber-500/15 dark:hover:text-amber-300",
                    (answered || hintLevel >= 3) && "cursor-default opacity-60",
                  )}
                >
                  <Lightbulb size={14} />
                  <span>
                    {hintLevel === 0
                      ? "คำใบ้"
                      : hintLevel < 3
                        ? `ใบ้เพิ่ม (${hintLevel}/3)`
                        : "ใบ้ครบแล้ว"}
                  </span>
                </button>
              ) : (
                <div className="w-16" />
              )}
            </div>

            {/* Main Card */}
            <div className="surface-card animate-fade-in-up overflow-hidden">
              <div className="h-1 w-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-400"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <div className="p-5 sm:p-7">
                {/* === MODE 1: MULTIPLE CHOICE === */}
                {style === "multiple-choice" && (
                  <>
                    <div className="surface-subtle flex min-h-[132px] flex-col items-center justify-center gap-2.5 rounded-xl px-5 py-6 text-center">
                      <span className="rounded-full bg-indigo-100/80 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200">
                        {PART_OF_SPEECH_LABEL[currentWord.partOfSpeech].short} ·{" "}
                        {PART_OF_SPEECH_LABEL[currentWord.partOfSpeech].thai}
                      </span>

                      {direction === "en-to-th" ? (
                        <>
                          <div className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                            {currentWord.word}
                          </div>
                          {currentWord.phonetic && (
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                              {currentWord.phonetic}
                            </span>
                          )}
                          <SpeakButton
                            id={`vocab-word-${currentWord.id}`}
                            text={currentWord.word}
                            size="sm"
                            label="ฟังเสียงคำศัพท์"
                          />
                        </>
                      ) : (
                        <div className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                          {currentWord.meaning}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                      {choices.map((option, idx) => {
                        const isSelected = selectedChoiceId === option.id;
                        const isRight = answered && option.id === currentWord.id;
                        const isWrong =
                          answered &&
                          isSelected &&
                          option.id !== currentWord.id;

                        return (
                          <button
                            key={option.id}
                            type="button"
                            disabled={answered}
                            onClick={() => handleSelectChoice(option)}
                            className={cn(
                              "flex min-h-[54px] cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left transition",
                              !answered &&
                                "border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-indigo-500/50",
                              isRight &&
                                "border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-100",
                              isWrong &&
                                "border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-400 dark:bg-rose-500/20 dark:text-rose-100",
                              answered &&
                                !isRight &&
                                !isWrong &&
                                "border-slate-200/60 text-slate-400 opacity-50 dark:border-slate-800",
                            )}
                          >
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                              {idx + 1}
                            </span>
                            <span className="text-sm font-bold">
                              {direction === "en-to-th"
                                ? option.meaning
                                : option.word}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {answered && (
                      <div
                        className={cn(
                          "animate-pop-in mt-5 rounded-xl p-5",
                          lastCorrect
                            ? "bg-emerald-50/80 dark:bg-emerald-500/10"
                            : "bg-amber-50/80 dark:bg-amber-500/10",
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {lastCorrect ? (
                              <CheckCircle2
                                size={18}
                                className="text-emerald-600 dark:text-emerald-400"
                              />
                            ) : (
                              <XCircle
                                size={18}
                                className="text-amber-600 dark:text-amber-400"
                              />
                            )}
                            <strong className="text-sm font-extrabold text-slate-900 dark:text-white">
                              {lastCorrect
                                ? "ถูกต้อง! เก่งมาก"
                                : `เฉลย: ${currentWord.word} = ${currentWord.meaning}`}
                            </strong>
                          </div>
                          {direction === "th-to-en" && (
                            <SpeakButton
                              id={`vocab-reveal-${currentWord.id}`}
                              text={currentWord.word}
                              size="sm"
                              label="ฟังคำศัพท์"
                            />
                          )}
                        </div>

                        {currentWord.example && (
                          <div className="mt-3 rounded-lg bg-white/75 p-3 dark:bg-slate-900/60">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                “{currentWord.example}”
                              </p>
                              <SpeakButton
                                id={`vocab-ex-${currentWord.id}`}
                                text={currentWord.example}
                                size="sm"
                                showSlow={false}
                                label="ฟังประโยค"
                              />
                            </div>
                            {currentWord.exampleTranslation && (
                              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                                {currentWord.exampleTranslation}
                              </p>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={handleNext}
                          className="mt-4 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white transition hover:bg-indigo-700"
                        >
                          {index + 1 >= pool.length ? "ดูสรุปผล" : "คำถัดไป"}
                          <ArrowRight size={15} />
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* === MODE 2: FLASHCARD === */}
                {style === "flashcard" && (
                  <div className="space-y-4">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setFlipped((v) => !v)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setFlipped((v) => !v);
                        }
                      }}
                      className="surface-subtle flex min-h-[220px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 px-6 py-8 text-center transition hover:border-indigo-300 dark:border-slate-700/80 dark:hover:border-indigo-500/40"
                    >
                      <span className="rounded-full bg-indigo-100/80 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200">
                        {flipped ? "เฉลยคำศัพท์" : "ด้านหน้า"} ·{" "}
                        {PART_OF_SPEECH_LABEL[currentWord.partOfSpeech].short}
                      </span>

                      {!flipped ? (
                        <>
                          <div className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                            {direction === "en-to-th"
                              ? currentWord.word
                              : currentWord.meaning}
                          </div>
                          {direction === "en-to-th" && currentWord.phonetic && (
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                              {currentWord.phonetic}
                            </span>
                          )}
                          {direction === "en-to-th" && (
                            <div onClick={(e) => e.stopPropagation()}>
                              <SpeakButton
                                id={`flash-front-${currentWord.id}`}
                                text={currentWord.word}
                                size="sm"
                                label="ฟังเสียง"
                              />
                            </div>
                          )}
                          <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-400">
                            <RotateCw size={12} />
                            แตะการ์ดหรือกด Space เพื่อพลิกดูคำตอบ
                          </span>
                        </>
                      ) : (
                        <div className="animate-pop-in flex w-full flex-col items-center gap-2.5">
                          <div className="font-display text-2xl font-extrabold text-indigo-700 sm:text-3xl dark:text-indigo-300">
                            {direction === "en-to-th"
                              ? currentWord.meaning
                              : currentWord.word}
                          </div>
                          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {currentWord.word}
                            {currentWord.phonetic
                              ? ` · ${currentWord.phonetic}`
                              : ""}
                          </div>
                          <div onClick={(e) => e.stopPropagation()}>
                            <SpeakButton
                              id={`flash-back-${currentWord.id}`}
                              text={currentWord.word}
                              size="sm"
                              label="ฟังคำศัพท์"
                            />
                          </div>

                          {currentWord.example && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="mt-2 w-full max-w-md rounded-xl bg-white/85 p-3.5 text-left dark:bg-slate-900/70"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                  “{currentWord.example}”
                                </p>
                                <SpeakButton
                                  id={`flash-ex-${currentWord.id}`}
                                  text={currentWord.example}
                                  size="sm"
                                  showSlow={false}
                                />
                              </div>
                              {currentWord.exampleTranslation && (
                                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                                  {currentWord.exampleTranslation}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {!flipped ? (
                      <button
                        type="button"
                        onClick={() => setFlipped(true)}
                        className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
                      >
                        <RotateCw size={15} />
                        พลิกดูคำตอบ
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => handleFlashcardRate(false)}
                          className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 text-sm font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200 dark:hover:bg-rose-500/25"
                        >
                          <XCircle size={16} />
                          ยังไม่แม่น (1)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFlashcardRate(true)}
                          className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
                        >
                          <CheckCircle2 size={16} />
                          จำได้แล้ว (2)
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* === MODE 3: TYPING === */}
                {style === "typing" && (
                  <>
                    <div className="surface-subtle flex min-h-[132px] flex-col items-center justify-center gap-2.5 rounded-xl px-5 py-6 text-center">
                      <span className="rounded-full bg-indigo-100/80 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200">
                        {PART_OF_SPEECH_LABEL[currentWord.partOfSpeech].short} ·{" "}
                        {PART_OF_SPEECH_LABEL[currentWord.partOfSpeech].thai}
                      </span>
                      <div className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                        {currentWord.meaning}
                      </div>
                      <SpeakButton
                        id={`typing-listen-${currentWord.id}`}
                        text={currentWord.word}
                        size="sm"
                        label="ฟังเสียงใบ้"
                      />
                    </div>

                    {hintLevel > 0 && !answered && (
                      <div className="animate-pop-in mt-3 flex items-center justify-center gap-2 rounded-xl bg-amber-50/80 px-4 py-2.5 text-sm font-bold tracking-widest text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                        <Lightbulb size={15} className="shrink-0" />
                        <span className="font-mono">
                          {buildHintMask(currentWord.word, hintLevel)}
                        </span>
                        <span className="text-xs font-medium tracking-normal opacity-75">
                          ({currentWord.word.replace(/\s/g, "").length} ตัวอักษร)
                        </span>
                      </div>
                    )}

                    <form onSubmit={handleTypingSubmit} className="mt-5 space-y-3">
                      <input
                        ref={typingInputRef}
                        type="text"
                        disabled={answered}
                        value={typedAnswer}
                        onChange={(e) => setTypedAnswer(e.target.value)}
                        placeholder="พิมพ์คำศัพท์ภาษาอังกฤษที่นี่..."
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-center font-display text-lg font-bold text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />

                      {!answered && (
                        <button
                          type="submit"
                          disabled={!typedAnswer.trim()}
                          className="flex h-12 w-full cursor-pointer items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          ตรวจคำสะกด
                        </button>
                      )}
                    </form>

                    {answered && (
                      <div
                        className={cn(
                          "animate-pop-in mt-5 rounded-xl p-5",
                          lastCorrect
                            ? "bg-emerald-50/80 dark:bg-emerald-500/10"
                            : "bg-amber-50/80 dark:bg-amber-500/10",
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {lastCorrect ? (
                              <CheckCircle2
                                size={18}
                                className="text-emerald-600 dark:text-emerald-400"
                              />
                            ) : (
                              <XCircle
                                size={18}
                                className="text-amber-600 dark:text-amber-400"
                              />
                            )}
                            <strong className="text-sm font-extrabold text-slate-900 dark:text-white">
                              {lastCorrect
                                ? `สะกดถูกต้อง! ${currentWord.word}`
                                : `คำตอบที่ถูกคือ: ${currentWord.word}`}
                            </strong>
                          </div>
                          <SpeakButton
                            id={`typing-reveal-${currentWord.id}`}
                            text={currentWord.word}
                            size="sm"
                            label="ฟังคำศัพท์"
                          />
                        </div>

                        {currentWord.phonetic && (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {currentWord.phonetic}
                          </p>
                        )}

                        {currentWord.example && (
                          <div className="mt-3 rounded-lg bg-white/75 p-3 dark:bg-slate-900/60">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                “{currentWord.example}”
                              </p>
                              <SpeakButton
                                id={`typing-ex-${currentWord.id}`}
                                text={currentWord.example}
                                size="sm"
                                showSlow={false}
                                label="ฟังประโยค"
                              />
                            </div>
                            {currentWord.exampleTranslation && (
                              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                                {currentWord.exampleTranslation}
                              </p>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={handleNext}
                          className="mt-4 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white transition hover:bg-indigo-700"
                        >
                          {index + 1 >= pool.length ? "ดูสรุปผล" : "คำถัดไป"}
                          <ArrowRight size={15} />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}
