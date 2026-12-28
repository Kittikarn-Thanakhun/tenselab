"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Languages,
  Shuffle,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  ALL_TENSE_IDS,
  STANDARD_12_TENSE_IDS,
  getTense,
  getTensesByTimeGroup,
  tenseTimeGroups,
  timeGroupMeta,
} from "@/data/tenses";
import {
  Difficulty,
  DifficultyFilter,
  PracticeMode,
  TenseId,
  TenseTimeGroup,
} from "@/types/grammar";
import { cn } from "@/lib/utils";

export interface PracticeConfig {
  difficulty: DifficultyFilter;
  selectedTenses: TenseId[];
  mistakesOnly: boolean;
  roundSize: number; // 6 | 12 | 0 (all)
  shuffleOrder: boolean;
  showTranslation?: boolean;
}

interface QuestionSummary {
  id: string;
  tenseId: TenseId;
  difficulty: Difficulty;
}

interface PracticeSetupProps {
  mode: PracticeMode;
  questions: QuestionSummary[];
  wrongIds: string[];
  initialConfig: PracticeConfig;
  onStart: (config: PracticeConfig) => void;
}

const ROUND_SIZES = [6, 12, 0] as const;

const DIFFICULTY_OPTIONS: {
  id: DifficultyFilter;
  label: string;
  detectiveDesc: string;
  builderDesc: string;
}[] = [
  {
    id: "easy",
    label: "ง่าย",
    detectiveDesc: "4 ตัวเลือก · ไฮไลต์คำใบ้ให้อัตโนมัติ",
    builderDesc: "แสดงชื่อ Tense · มีบล็อกสี · คำหลอกน้อย",
  },
  {
    id: "medium",
    label: "กลาง",
    detectiveDesc: "6 ตัวเลือก · ไม่มีคำใบ้อัตโนมัติ",
    builderDesc: "แสดงชื่อ Tense · มีบล็อกสี · คำหลอกครบ",
  },
  {
    id: "hard",
    label: "ยาก",
    detectiveDesc: "เลือกจากครบทุก Tense (12–14 รูป) เอง",
    builderDesc: "ซ่อนชื่อ Tense และสีบล็อกจนกว่าจะตรวจคำตอบ",
  },
  {
    id: "mixed",
    label: "ผสม",
    detectiveDesc: "รวมทุกระดับความยาก · 6 ตัวเลือกต่อข้อ",
    builderDesc: "รวมทุกระดับความยาก · มีบล็อกสีครบทุกข้อ",
  },
];

function setsEqual(a: TenseId[], b: TenseId[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((item) => setA.has(item));
}

export function PracticeSetup({
  mode,
  questions,
  wrongIds,
  initialConfig,
  onStart,
}: PracticeSetupProps) {
  const [difficulty, setDifficulty] = useState<DifficultyFilter>(
    initialConfig.difficulty,
  );
  const [selectedTenses, setSelectedTenses] = useState<TenseId[]>(
    initialConfig.selectedTenses,
  );
  const [mistakesOnly, setMistakesOnly] = useState<boolean>(
    initialConfig.mistakesOnly,
  );
  const [roundSize, setRoundSize] = useState<number>(initialConfig.roundSize);
  const [shuffleOrder, setShuffleOrder] = useState<boolean>(
    initialConfig.shuffleOrder,
  );
  const [showTranslation, setShowTranslation] = useState<boolean>(
    initialConfig.showTranslation ?? false,
  );
  const [showAdvanced, setShowAdvanced] = useState(false);

  const selectedSet = useMemo(() => new Set(selectedTenses), [selectedTenses]);
  const wrongSet = useMemo(() => new Set(wrongIds), [wrongIds]);

  const matchingQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (mistakesOnly && !wrongSet.has(q.id)) return false;
      if (!selectedSet.has(q.tenseId)) return false;
      if (difficulty !== "mixed" && q.difficulty !== difficulty) return false;
      return true;
    });
  }, [questions, mistakesOnly, wrongSet, selectedSet, difficulty]);

  const countByTense = useMemo(() => {
    const map = new Map<TenseId, number>();
    for (const q of questions) {
      if (mistakesOnly && !wrongSet.has(q.id)) continue;
      if (difficulty !== "mixed" && q.difficulty !== difficulty) continue;
      map.set(q.tenseId, (map.get(q.tenseId) ?? 0) + 1);
    }
    return map;
  }, [questions, mistakesOnly, wrongSet, difficulty]);

  const effectiveCount =
    roundSize > 0
      ? Math.min(roundSize, matchingQuestions.length)
      : matchingQuestions.length;

  const toggleTense = (id: TenseId) => {
    setMistakesOnly(false);
    setSelectedTenses((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleGroup = (group: TenseTimeGroup) => {
    setMistakesOnly(false);
    const groupIds = getTensesByTimeGroup(group).map((t) => t.id);
    const allSelected = groupIds.every((id) => selectedSet.has(id));
    if (allSelected) {
      setSelectedTenses((prev) => prev.filter((id) => !groupIds.includes(id)));
    } else {
      setSelectedTenses((prev) => Array.from(new Set([...prev, ...groupIds])));
    }
  };

  const selectScope = (scope: "standard12" | "all14" | "mistakes") => {
    if (scope === "standard12") {
      setMistakesOnly(false);
      setSelectedTenses(STANDARD_12_TENSE_IDS);
    } else if (scope === "all14") {
      setMistakesOnly(false);
      setSelectedTenses(ALL_TENSE_IDS);
    } else {
      setMistakesOnly(true);
      setSelectedTenses(ALL_TENSE_IDS);
      setDifficulty("mixed");
    }
  };

  const handleStart = () => {
    if (matchingQuestions.length === 0) return;
    onStart({
      difficulty,
      selectedTenses,
      mistakesOnly,
      roundSize,
      shuffleOrder,
      ...(mode === "detective" ? { showTranslation } : {}),
    });
  };

  const isPreset12 =
    !mistakesOnly && setsEqual(selectedTenses, STANDARD_12_TENSE_IDS);
  const isPreset14 = !mistakesOnly && setsEqual(selectedTenses, ALL_TENSE_IDS);
  const isCustomTenses = !mistakesOnly && !isPreset12 && !isPreset14;

  const activeDiff =
    DIFFICULTY_OPTIONS.find((d) => d.id === difficulty) ?? DIFFICULTY_OPTIONS[1];

  const roundLabel = roundSize === 0 ? "ครบทุกข้อ" : `${roundSize} ข้อ`;
  const scopeSummary = mistakesOnly
    ? "ข้อที่เคยผิด"
    : selectedTenses.length === 1
      ? getTense(selectedTenses[0]).name
      : isPreset12
        ? "12 Tenses"
        : isPreset14
          ? "14 รูป (+Passive)"
          : `${selectedTenses.length} Tenses`;

  return (
    <div className="mx-auto max-w-xl">
      {/* Compact Mode Heading */}
      <div className="mb-6 text-center">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          {mode === "detective" ? "นักสืบ V2 vs V3" : "เรียงบล็อกโครงสร้าง"}
        </h1>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          {mode === "detective"
            ? "สังเกตกริยาช่วยและคำบอกเวลาเพื่อระบุ Tense และรูปกริยา"
            : "แตะบล็อกคำเพื่อประกอบประโยคให้ตรงกับโจทย์ภาษาไทย"}
        </p>
      </div>

      {/* Main Single Setup Card */}
      <div className="surface-card p-6 sm:p-7">
        {/* Custom Single/Subset Tense Pill (e.g., linked from Guide or Progress) */}
        {isCustomTenses && (
          <div className="mb-5 flex items-center justify-between gap-2 rounded-xl bg-indigo-50/80 px-3.5 py-2.5 text-xs dark:bg-indigo-500/15">
            <span className="font-bold text-indigo-800 dark:text-indigo-200">
              ชุดโจทย์ที่เลือก:{" "}
              {selectedTenses.length === 1
                ? getTense(selectedTenses[0]).name
                : `${selectedTenses.length} Tense`}
            </span>
            <button
              type="button"
              onClick={() => selectScope("standard12")}
              className="inline-flex cursor-pointer items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
            >
              <X size={13} />
              รีเซ็ต
            </button>
          </div>
        )}

        {/* 1. Scope */}
        <div>
          <label className="mb-2 block text-xs font-bold text-slate-500 dark:text-slate-400">
            ชุดโจทย์
          </label>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 sm:flex dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => selectScope("standard12")}
              className={cn(
                "h-9 flex-1 cursor-pointer rounded-lg px-3 text-xs font-bold transition",
                isPreset12
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white",
              )}
            >
              12 Tenses หลัก
            </button>
            <button
              type="button"
              onClick={() => selectScope("all14")}
              className={cn(
                "h-9 flex-1 cursor-pointer rounded-lg px-3 text-xs font-bold transition",
                isPreset14
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white",
              )}
            >
              รวม Passive (14)
            </button>
            {wrongIds.length > 0 && (
              <button
                type="button"
                onClick={() => selectScope("mistakes")}
                className={cn(
                  "col-span-2 h-9 flex-1 cursor-pointer rounded-lg px-3 text-xs font-bold transition sm:col-span-1",
                  mistakesOnly
                    ? "bg-amber-500 text-white shadow-xs"
                    : "text-amber-700 hover:bg-amber-100/70 dark:text-amber-300 dark:hover:bg-amber-500/15",
                )}
              >
                ข้อที่ผิด ({wrongIds.length})
              </button>
            )}
          </div>
        </div>

        {/* 2. Difficulty */}
        <div className="mt-5">
          <label className="mb-2 block text-xs font-bold text-slate-500 dark:text-slate-400">
            ระดับความยาก
          </label>
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
            {DIFFICULTY_OPTIONS.map((opt) => {
              const active = difficulty === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDifficulty(opt.id)}
                  className={cn(
                    "h-9 cursor-pointer rounded-lg text-xs font-bold transition",
                    active
                      ? "bg-white text-indigo-700 shadow-xs dark:bg-slate-700 dark:text-indigo-300"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {mode === "detective"
              ? activeDiff.detectiveDesc
              : activeDiff.builderDesc}
          </p>
        </div>

        {/* Detective-only Translation Preference Toggle */}
        {mode === "detective" && (
          <div className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
            <div className="flex items-center gap-2.5">
              <Languages
                size={16}
                className="shrink-0 text-indigo-600 dark:text-indigo-400"
              />
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  แสดงคำแปลโจทย์ภาษาไทย
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  สลับเปิด-ปิดได้ตลอดเวลาระหว่างทำข้อสอบ (คีย์ลัด T)
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showTranslation}
              aria-label="แสดงคำแปลโจทย์ภาษาไทย"
              onClick={() => setShowTranslation((v) => !v)}
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors",
                showTranslation
                  ? "bg-indigo-600 dark:bg-indigo-500"
                  : "bg-slate-300 dark:bg-slate-600",
              )}
            >
              <span
                className={cn(
                  "inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform",
                  showTranslation ? "translate-x-6" : "translate-x-1",
                )}
              />
            </button>
          </div>
        )}

        {/* Empty State Helper */}
        {matchingQuestions.length === 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 px-3.5 py-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
            <span>
              {mistakesOnly
                ? "ยังไม่มีข้อที่ตอบผิดในเงื่อนไขนี้"
                : selectedTenses.length === 0
                  ? "กรุณาเลือกอย่างน้อย 1 Tense"
                  : "ไม่พบโจทย์ในเงื่อนไขนี้ ลองสลับเป็นระดับผสม"}
            </span>
            <button
              type="button"
              onClick={() => {
                if (mistakesOnly) {
                  selectScope("standard12");
                } else if (selectedTenses.length === 0) {
                  selectScope("standard12");
                } else {
                  setDifficulty("mixed");
                }
              }}
              className="cursor-pointer font-bold text-amber-800 underline dark:text-amber-200"
            >
              แก้ไขทันที
            </button>
          </div>
        )}

        {/* 3. Primary Start Button */}
        <button
          type="button"
          disabled={effectiveCount === 0}
          onClick={handleStart}
          className="mt-6 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45"
        >
          เริ่มฝึก ({effectiveCount} ข้อ)
          <ArrowRight size={16} />
        </button>

        {/* 4. Progressive Disclosure Toggle for Advanced Options */}
        <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
          <button
            type="button"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex w-full cursor-pointer items-center justify-between text-xs font-semibold text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          >
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal size={13} />
              ปรับแต่งเพิ่มเติม ({scopeSummary} · {roundLabel})
            </span>
            <ChevronDown
              size={15}
              className={cn(
                "transition-transform duration-200",
                showAdvanced && "rotate-180",
              )}
            />
          </button>

          {showAdvanced && (
            <div className="animate-fade-in-up mt-4 space-y-5">
              {/* Round Size & Shuffle */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
                  {ROUND_SIZES.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setRoundSize(size)}
                      className={cn(
                        "h-8 cursor-pointer rounded-lg px-3 text-xs font-bold transition",
                        roundSize === size
                          ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                          : "text-slate-600 hover:text-slate-900 dark:text-slate-300",
                      )}
                    >
                      {size === 0 ? "ครบทุกข้อ" : `${size} ข้อ`}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  aria-pressed={shuffleOrder}
                  onClick={() => setShuffleOrder((v) => !v)}
                  className={cn(
                    "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition",
                    shuffleOrder
                      ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                      : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800",
                  )}
                >
                  <Shuffle size={13} />
                  สุ่มลำดับ: {shuffleOrder ? "เปิด" : "ปิด"}
                </button>
              </div>

              {/* Grouped Tense Multi-Select */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    เลือก Tense รายตัว ({selectedTenses.length}/{ALL_TENSE_IDS.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedTenses(
                        selectedTenses.length === ALL_TENSE_IDS.length
                          ? []
                          : ALL_TENSE_IDS,
                      )
                    }
                    className="cursor-pointer font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {selectedTenses.length === ALL_TENSE_IDS.length
                      ? "ล้างทั้งหมด"
                      : "เลือกทั้งหมด"}
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {tenseTimeGroups.map((group) => {
                    const groupTenses = getTensesByTimeGroup(group);
                    const allInGroup = groupTenses.every((t) =>
                      selectedSet.has(t.id),
                    );
                    return (
                      <div
                        key={group}
                        className="surface-subtle rounded-xl p-3"
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-[11px] font-extrabold text-slate-600 dark:text-slate-300">
                            {timeGroupMeta[group].label}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleGroup(group)}
                            className="cursor-pointer text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                          >
                            {allInGroup ? "ยกเลิก" : "ทั้งกลุ่ม"}
                          </button>
                        </div>

                        <div className="space-y-1">
                          {groupTenses.map((tense) => {
                            const checked = selectedSet.has(tense.id);
                            const count = countByTense.get(tense.id) ?? 0;
                            return (
                              <button
                                key={tense.id}
                                type="button"
                                aria-pressed={checked}
                                onClick={() => toggleTense(tense.id)}
                                className={cn(
                                  "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition",
                                  checked
                                    ? "bg-white font-bold text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white"
                                    : "text-slate-500 hover:bg-white/60 dark:text-slate-400 dark:hover:bg-slate-900/50",
                                )}
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  <span
                                    className={cn(
                                      "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
                                      checked
                                        ? "border-indigo-600 bg-indigo-600 text-white"
                                        : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800",
                                    )}
                                  >
                                    {checked && (
                                      <Check size={10} strokeWidth={3} />
                                    )}
                                  </span>
                                  <span className="truncate">{tense.name}</span>
                                </span>
                                <span className="shrink-0 text-[10px] font-semibold text-slate-400">
                                  {count}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
