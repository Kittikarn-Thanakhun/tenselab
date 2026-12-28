"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Languages,
  Lightbulb,
  XCircle,
} from "lucide-react";
import { detectiveQuestions } from "@/data/detectiveQuestions";
import {
  ALL_TENSE_IDS,
  STANDARD_12_TENSE_IDS,
  getTense,
  getTensesByTimeGroup,
  safeGetTense,
  tenseTimeGroups,
  timeGroupMeta,
} from "@/data/tenses";
import { DetectiveQuestion, TenseId, VerbForm } from "@/types/grammar";
import { useProgress } from "@/hooks/useProgress";
import { useAudio } from "@/components/AudioProvider";
import { cn, seededShuffle, shuffle, tokenizeSentence } from "@/lib/utils";
import { FormulaBadge } from "./FormulaBadge";
import { PracticeConfig, PracticeSetup } from "./PracticeSetup";
import { SpeakButton } from "./SpeakButton";
import { SessionResultItem, SessionSummary } from "./SessionSummary";

const VERB_FORMS: VerbForm[] = ["V1", "V2", "V3", "V-ing"];
const TRANSLATION_STORAGE_KEY = "tenselab-detective-show-translation";

function readStoredTranslationPref(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(TRANSLATION_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function saveTranslationPref(show: boolean): void {
  try {
    localStorage.setItem(TRANSLATION_STORAGE_KEY, show ? "1" : "0");
  } catch {
    // Ignore storage errors
  }
}

const DIFFICULTY_LABEL: Record<PracticeConfig["difficulty"], string> = {
  easy: "ง่าย",
  medium: "กลาง",
  hard: "ยาก",
  mixed: "ผสม",
};

interface DetectiveSessionProps {
  tenseFilter?: string;
  initialMode?: "all" | "mistakes";
}

function buildInitialConfig(
  tenseFilter?: string,
  initialMode: "all" | "mistakes" = "all",
): PracticeConfig {
  const validTense = tenseFilter ? safeGetTense(tenseFilter) : undefined;
  if (initialMode === "mistakes") {
    return {
      difficulty: "mixed",
      selectedTenses: ALL_TENSE_IDS,
      mistakesOnly: true,
      roundSize: 0,
      shuffleOrder: true,
    };
  }
  if (validTense) {
    return {
      difficulty: "mixed",
      selectedTenses: [validTense.id],
      mistakesOnly: false,
      roundSize: 0,
      shuffleOrder: false,
    };
  }
  return {
    difficulty: "medium",
    selectedTenses: STANDARD_12_TENSE_IDS,
    mistakesOnly: false,
    roundSize: 12,
    shuffleOrder: true,
  };
}

function selectQuestionsForConfig(
  config: PracticeConfig,
  wrongIds: string[],
  forceShuffle = false,
): DetectiveQuestion[] {
  const selectedSet = new Set(config.selectedTenses);
  const wrongSet = new Set(wrongIds);
  const filtered = detectiveQuestions.filter((q) => {
    if (config.mistakesOnly && !wrongSet.has(q.id)) return false;
    if (!selectedSet.has(q.tenseId)) return false;
    if (config.difficulty !== "mixed" && q.difficulty !== config.difficulty) {
      return false;
    }
    return true;
  });
  const ordered =
    config.shuffleOrder || forceShuffle ? shuffle(filtered) : filtered;
  return config.roundSize > 0 ? ordered.slice(0, config.roundSize) : ordered;
}

export function DetectiveSession({
  tenseFilter,
  initialMode = "all",
}: DetectiveSessionProps) {
  const { recordAttempt, wrongQuestionIds } = useProgress();
  const { playSound, stop: stopSpeech } = useAudio();

  const [phase, setPhase] = useState<"setup" | "playing">("setup");
  const [showTranslation, setShowTranslation] = useState<boolean>(false);
  const [prefLoaded, setPrefLoaded] = useState<boolean>(false);
  const [activeConfig, setActiveConfig] = useState<PracticeConfig>(() =>
    buildInitialConfig(tenseFilter, initialMode),
  );
  const [pool, setPool] = useState<DetectiveQuestion[]>([]);
  const [roundNonce, setRoundNonce] = useState(0);

  useEffect(() => {
    const stored = readStoredTranslationPref();
    queueMicrotask(() => {
      setShowTranslation(stored);
      setActiveConfig((prev) => ({ ...prev, showTranslation: stored }));
      setPrefLoaded(true);
    });
  }, []);

  const toggleTranslation = useCallback(() => {
    setShowTranslation((prev) => {
      const next = !prev;
      saveTranslationPref(next);
      setActiveConfig((cfg) => ({ ...cfg, showTranslation: next }));
      return next;
    });
  }, []);

  const [index, setIndex] = useState(0);
  const [tenseAnswer, setTenseAnswer] = useState("");
  const [formAnswer, setFormAnswer] = useState("");
  const [hint, setHint] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [results, setResults] = useState<SessionResultItem[]>([]);
  const [finished, setFinished] = useState(false);

  const resetQuestionState = useCallback(() => {
    stopSpeech();
    setIndex(0);
    setTenseAnswer("");
    setFormAnswer("");
    setHint(false);
    setAnswered(false);
    setResults([]);
    setFinished(false);
  }, [stopSpeech]);

  const startSession = useCallback(
    (config: PracticeConfig, customPool?: DetectiveQuestion[]) => {
      const nextPool =
        customPool ??
        selectQuestionsForConfig(config, wrongQuestionIds.detective);
      if (typeof config.showTranslation === "boolean") {
        setShowTranslation(config.showTranslation);
        saveTranslationPref(config.showTranslation);
      }
      setActiveConfig(config);
      setPool(nextPool);
      setRoundNonce((n) => n + 1);
      resetQuestionState();
      setPhase("playing");
    },
    [resetQuestionState, wrongQuestionIds.detective],
  );

  const handleReturnToSetup = useCallback(() => {
    stopSpeech();
    setPhase("setup");
  }, [stopSpeech]);

  const question = pool[index];
  const tense = question ? getTense(question.tenseId) : null;

  const isEasyMode = activeConfig.difficulty === "easy";
  const isHardMode = activeConfig.difficulty === "hard";

  const hardGroups = useMemo(() => {
    const includesPassive =
      activeConfig.selectedTenses.some(
        (id) => getTense(id).timeGroup === "Passive",
      ) || pool.some((q) => getTense(q.tenseId).timeGroup === "Passive");
    return includesPassive
      ? tenseTimeGroups
      : tenseTimeGroups.filter((g) => g !== "Passive");
  }, [activeConfig.selectedTenses, pool]);

  const displayedOptions = useMemo<TenseId[]>(() => {
    if (!question || isHardMode) return [];
    const targetCount = isEasyMode ? 4 : 6;
    const sliced = question.tenseOptions.slice(0, targetCount);
    const ensured = sliced.includes(question.tenseId)
      ? sliced
      : [question.tenseId, ...sliced.slice(0, targetCount - 1)];
    return seededShuffle(ensured, `${question.id}-${roundNonce}-${targetCount}`);
  }, [question, isEasyMode, isHardMode, roundNonce]);

  const isCorrect =
    Boolean(question) &&
    tenseAnswer === question.tenseId &&
    formAnswer === question.correctVerbForm;

  const tokens = useMemo(() => {
    if (!question) return [];
    return tokenizeSentence(
      question.sentence,
      question.targetVerb,
      question.clueWords,
    );
  }, [question]);

  const check = useCallback(() => {
    if (!question || !tenseAnswer || !formAnswer || answered) return;
    const ok =
      tenseAnswer === question.tenseId &&
      formAnswer === question.correctVerbForm;
    setAnswered(true);
    playSound(ok ? "correct" : "wrong");
    setResults((prev) => [
      ...prev,
      {
        id: question.id,
        label: question.sentence,
        correctText: `${getTense(question.tenseId).name} · ${question.targetVerb} (${question.correctVerbForm})`,
        isCorrect: ok,
        usedHint: hint,
      },
    ]);
    recordAttempt({
      mode: "detective",
      questionId: question.id,
      tenseId: question.tenseId,
      isCorrect: ok,
      usedHint: hint,
    });
  }, [
    question,
    tenseAnswer,
    formAnswer,
    answered,
    hint,
    playSound,
    recordAttempt,
  ]);

  const next = useCallback(() => {
    stopSpeech();
    if (index + 1 >= pool.length) {
      setFinished(true);
      return;
    }
    setIndex((v) => v + 1);
    setTenseAnswer("");
    setFormAnswer("");
    setHint(false);
    setAnswered(false);
  }, [index, pool.length, stopSpeech]);

  // Keyboard shortcuts remain fully active (1-6, Q/W/E/R, H, Enter)
  useEffect(() => {
    if (phase !== "playing" || !question || finished) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const lowerKey = event.key.toLowerCase();
      if (lowerKey === "t") {
        event.preventDefault();
        toggleTranslation();
      } else if (lowerKey === "h") {
        event.preventDefault();
        setHint(true);
      } else if (event.key === "Enter") {
        if (answered) {
          event.preventDefault();
          next();
        } else if (tenseAnswer && formAnswer) {
          event.preventDefault();
          check();
        }
      } else if (
        !answered &&
        !isHardMode &&
        ["1", "2", "3", "4", "5", "6"].includes(event.key)
      ) {
        const option = displayedOptions[Number(event.key) - 1];
        if (option) setTenseAnswer(option);
      } else if (!answered && ["q", "w", "e", "r"].includes(lowerKey)) {
        const idx = ["q", "w", "e", "r"].indexOf(lowerKey);
        const form = VERB_FORMS[idx];
        if (form) setFormAnswer(form);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    phase,
    question,
    finished,
    answered,
    isHardMode,
    displayedOptions,
    tenseAnswer,
    formAnswer,
    check,
    next,
    toggleTranslation,
  ]);

  if (phase === "setup") {
    return (
      <PracticeSetup
        key={prefLoaded ? "loaded" : "init"}
        mode="detective"
        questions={detectiveQuestions}
        wrongIds={wrongQuestionIds.detective}
        initialConfig={{ ...activeConfig, showTranslation }}
        onStart={(config) => startSession(config)}
      />
    );
  }

  const progressPct =
    pool.length > 0
      ? Math.round(((index + (answered ? 1 : 0)) / pool.length) * 100)
      : 0;

  return (
    <div className="mx-auto max-w-3xl">
      {finished ? (
        <SessionSummary
          title={`นักสืบ V2/V3 · ${DIFFICULTY_LABEL[activeConfig.difficulty]}`}
          results={results}
          onRetryAll={() => {
            const reshuffled = selectQuestionsForConfig(
              activeConfig,
              wrongQuestionIds.detective,
              true,
            );
            startSession(activeConfig, reshuffled);
          }}
          onRetryMistakes={() => {
            const wrongIdSet = new Set(
              results.filter((r) => !r.isCorrect).map((r) => r.id),
            );
            const wrongPool = pool.filter((q) => wrongIdSet.has(q.id));
            startSession(activeConfig, wrongPool);
          }}
          onChangeSettings={handleReturnToSetup}
        />
      ) : (
        question &&
        tense && (
          <div className="space-y-4">
            {/* Frameless Focus Top Bar */}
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
                  ข้อ {index + 1} / {pool.length}
                </span>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span className="text-slate-500 dark:text-slate-400">
                  ระดับ{DIFFICULTY_LABEL[activeConfig.difficulty]}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleTranslation}
                  aria-pressed={showTranslation}
                  title="สลับเปิด/ปิดคำแปลภาษาไทย (คีย์ลัด T)"
                  className={cn(
                    "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition",
                    showTranslation
                      ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200"
                      : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white",
                  )}
                >
                  <Languages size={14} />
                  <span>{showTranslation ? "ซ่อนคำแปล" : "แสดงคำแปล"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setHint(true)}
                  disabled={hint}
                  className={cn(
                    "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition",
                    hint
                      ? "cursor-default bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                      : "text-slate-500 hover:bg-amber-50 hover:text-amber-700 dark:text-slate-400 dark:hover:bg-amber-500/15 dark:hover:text-amber-300",
                  )}
                >
                  <Lightbulb size={14} />
                  <span>{hint ? "เปิดคำใบ้แล้ว" : "คำใบ้"}</span>
                </button>
              </div>
            </div>

            {/* Single Clean Question Card */}
            <div className="surface-card animate-fade-in-up overflow-hidden">
              <div className="h-1 w-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-400"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <div className="p-5 sm:p-7">
                {/* Sentence Prompt */}
                <div className="surface-subtle flex min-h-[124px] flex-col items-center justify-center gap-3.5 rounded-xl px-5 py-6">
                  <div className="flex flex-wrap items-center justify-center text-center font-display text-2xl leading-relaxed font-extrabold tracking-tight text-slate-900 sm:text-[28px] dark:text-white">
                    {tokens.map((token, i) => {
                      if (token.kind === "target") {
                        return (
                          <span
                            key={i}
                            className="mx-0.5 rounded-lg bg-amber-200/85 px-2 py-0.5 text-amber-950 dark:bg-amber-500/30 dark:text-amber-100"
                          >
                            {token.text}
                          </span>
                        );
                      }
                      if (token.kind === "clue" && (hint || isEasyMode)) {
                        return (
                          <span
                            key={i}
                            className="mx-0.5 rounded-lg bg-violet-200/85 px-2 py-0.5 text-violet-950 dark:bg-violet-500/30 dark:text-violet-100"
                          >
                            {token.text}
                          </span>
                        );
                      }
                      return (
                        <span key={i} className="whitespace-pre-wrap">
                          {token.text}
                        </span>
                      );
                    })}
                  </div>
                  {showTranslation && (
                    <p className="animate-fade-in-up text-center text-sm font-medium text-indigo-700 dark:text-indigo-300">
                      {question.translation}
                    </p>
                  )}
                  <SpeakButton
                    id={`detective-${question.id}`}
                    text={question.sentence}
                    size="sm"
                    label="ฟัง"
                  />
                </div>

                {hint && (
                  <div className="animate-pop-in mt-3 flex items-start gap-2 rounded-xl bg-amber-50/80 px-3.5 py-3 text-xs leading-relaxed text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                    <Lightbulb size={15} className="mt-0.5 shrink-0" />
                    <div>
                      สังเกตคำช่วย{" "}
                      <strong className="font-extrabold">
                        {question.clueWords.join(", ")}
                      </strong>{" "}
                      และดูว่า <strong>{question.targetVerb}</strong>{" "}
                      อยู่หลังกริยาช่วยหรืออยู่หลังประธานโดยตรง
                    </div>
                  </div>
                )}

                {/* Question 1: Tense */}
                <div className="mt-6 space-y-5">
                  <div>
                    <p className="mb-2.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                      1. เลือก Tense ของประโยคนี้
                    </p>

                    {isHardMode ? (
                      <div className="space-y-3">
                        {hardGroups.map((group) => {
                          const groupTenses = getTensesByTimeGroup(group);
                          return (
                            <div key={group}>
                              <div className="mb-1.5 text-[11px] font-bold text-slate-400 dark:text-slate-500">
                                {timeGroupMeta[group].label}
                              </div>
                              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                                {groupTenses.map((opt) => {
                                  const selected = tenseAnswer === opt.id;
                                  const isRightOption =
                                    answered && opt.id === question.tenseId;
                                  const isWrongChoice =
                                    answered &&
                                    selected &&
                                    opt.id !== question.tenseId;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      disabled={answered}
                                      onClick={() => setTenseAnswer(opt.id)}
                                      className={cn(
                                        "flex min-h-[42px] cursor-pointer flex-col justify-center rounded-xl border px-3 py-2 text-left transition",
                                        !answered &&
                                          !selected &&
                                          "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500/50",
                                        !answered &&
                                          selected &&
                                          "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200",
                                        isRightOption &&
                                          "border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-200",
                                        isWrongChoice &&
                                          "border-rose-500 bg-rose-50 text-rose-800 dark:border-rose-400 dark:bg-rose-500/20 dark:text-rose-200",
                                        answered &&
                                          !isRightOption &&
                                          !isWrongChoice &&
                                          "border-slate-200/60 text-slate-400 opacity-50 dark:border-slate-800",
                                      )}
                                    >
                                      <span className="text-xs leading-tight font-bold">
                                        {opt.name}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div
                        className={cn(
                          "grid gap-2",
                          displayedOptions.length === 6
                            ? "sm:grid-cols-2 lg:grid-cols-3"
                            : "sm:grid-cols-2",
                        )}
                      >
                        {displayedOptions.map((id) => {
                          const selected = tenseAnswer === id;
                          const isRightOption =
                            answered && id === question.tenseId;
                          const isWrongChoice =
                            answered && selected && id !== question.tenseId;
                          return (
                            <button
                              key={id}
                              type="button"
                              disabled={answered}
                              onClick={() => setTenseAnswer(id)}
                              className={cn(
                                "flex min-h-[44px] cursor-pointer items-center rounded-xl border px-3.5 py-2 text-left text-sm font-semibold transition",
                                !answered &&
                                  !selected &&
                                  "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500/50",
                                !answered &&
                                  selected &&
                                  "border-indigo-500 bg-indigo-50 font-bold text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200",
                                isRightOption &&
                                  "border-emerald-500 bg-emerald-50 font-bold text-emerald-800 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-200",
                                isWrongChoice &&
                                  "border-rose-500 bg-rose-50 font-bold text-rose-800 dark:border-rose-400 dark:bg-rose-500/20 dark:text-rose-200",
                                answered &&
                                  !isRightOption &&
                                  !isWrongChoice &&
                                  "border-slate-200/60 text-slate-400 opacity-50 dark:border-slate-800",
                              )}
                            >
                              <span className="truncate">
                                {getTense(id).name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Question 2: Verb Form */}
                  <div>
                    <p className="mb-2.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                      2. กริยา{" "}
                      <span className="font-extrabold text-amber-700 dark:text-amber-300">
                        {question.targetVerb}
                      </span>{" "}
                      คือรูปใด?
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {VERB_FORMS.map((form) => {
                        const selected = formAnswer === form;
                        const isRightOption =
                          answered && form === question.correctVerbForm;
                        const isWrongChoice =
                          answered &&
                          selected &&
                          form !== question.correctVerbForm;
                        return (
                          <button
                            key={form}
                            type="button"
                            disabled={answered}
                            onClick={() => setFormAnswer(form)}
                            className={cn(
                              "flex h-11 cursor-pointer items-center justify-center rounded-xl border text-sm font-bold transition",
                              !answered &&
                                !selected &&
                                "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500/50",
                              !answered &&
                                selected &&
                                "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200",
                              isRightOption &&
                                "border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-200",
                              isWrongChoice &&
                                "border-rose-500 bg-rose-50 text-rose-800 dark:border-rose-400 dark:bg-rose-500/20 dark:text-rose-200",
                              answered &&
                                !isRightOption &&
                                !isWrongChoice &&
                                "border-slate-200/60 text-slate-400 opacity-50 dark:border-slate-800",
                            )}
                          >
                            {form}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Feedback or Primary Submit */}
                {answered ? (
                  <div
                    className={cn(
                      "animate-pop-in mt-6 rounded-xl p-5",
                      isCorrect
                        ? "bg-emerald-50/80 dark:bg-emerald-500/10"
                        : "bg-amber-50/80 dark:bg-amber-500/10",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      {isCorrect ? (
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
                        {isCorrect
                          ? "ถูกต้อง! ยอดเยี่ยม"
                          : `เฉลย: ${tense.name} (${question.correctVerbForm})`}
                      </strong>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                      {question.explanation}
                    </p>
                    <div className="mt-3">
                      <FormulaBadge tense={tense} compact />
                    </div>
                    <button
                      type="button"
                      onClick={next}
                      className="mt-4 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white transition hover:bg-indigo-700"
                    >
                      {index + 1 >= pool.length ? "ดูสรุปผล" : "ข้อถัดไป"}
                      <ArrowRight size={15} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!tenseAnswer || !formAnswer}
                    onClick={check}
                    className="mt-6 flex h-12 w-full cursor-pointer items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ตรวจคำตอบ
                  </button>
                )}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}
