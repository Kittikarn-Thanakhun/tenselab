"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpenCheck,
  Check,
  ChevronDown,
  Keyboard,
  Layers,
  ListChecks,
  Plus,
  Search,
  Shuffle,
  Trash2,
  X,
} from "lucide-react";
import {
  BUILTIN_VOCAB_CATEGORIES,
  PART_OF_SPEECH_LABEL,
  VOCAB_CATEGORY_META,
} from "@/data/vocabularyWords";
import {
  AddCustomWordInput,
  BulkAddResult,
} from "@/hooks/useVocabularyStore";
import { Difficulty, DifficultyFilter } from "@/types/grammar";
import {
  VocabCategory,
  VocabConfig,
  VocabDirection,
  VocabPartOfSpeech,
  VocabPracticeStyle,
  VocabWord,
} from "@/types/vocabulary";
import { cn } from "@/lib/utils";

interface VocabularySetupProps {
  allWords: VocabWord[];
  customWords: VocabWord[];
  wrongWordIds: string[];
  masteredWordIds: string[];
  initialMistakesOnly?: boolean;
  onAddCustomWord: (input: AddCustomWordInput) => VocabWord | null;
  onAddCustomWordsBulk: (rawText: string) => BulkAddResult;
  onRemoveCustomWord: (id: string) => void;
  onStart: (config: VocabConfig) => void;
}

const COUNT_PRESETS = [5, 10, 15, 20, 0] as const; // 0 = all

const DIFFICULTY_OPTIONS: { id: DifficultyFilter; label: string }[] = [
  { id: "easy", label: "ง่าย" },
  { id: "medium", label: "กลาง" },
  { id: "hard", label: "ยาก" },
  { id: "mixed", label: "ผสม" },
];

const STYLE_OPTIONS: {
  id: VocabPracticeStyle;
  label: string;
  desc: string;
  icon: typeof ListChecks;
}[] = [
  {
    id: "multiple-choice",
    label: "ปรนัย",
    desc: "เลือกความหมาย 4 ตัวเลือก (สลับ EN ↔ TH ได้)",
    icon: ListChecks,
  },
  {
    id: "flashcard",
    label: "แฟลชการ์ด",
    desc: "พลิกการ์ดดูคำแปล + ประโยคตัวอย่าง แล้วประเมินตัวเอง",
    icon: Layers,
  },
  {
    id: "typing",
    label: "พิมพ์สะกดคำ",
    desc: "ดูคำแปลไทยและฟังเสียง แล้วพิมพ์คำภาษาอังกฤษให้ถูก",
    icon: Keyboard,
  },
];

export function VocabularySetup({
  allWords,
  customWords,
  wrongWordIds,
  masteredWordIds,
  initialMistakesOnly = false,
  onAddCustomWord,
  onAddCustomWordsBulk,
  onRemoveCustomWord,
  onStart,
}: VocabularySetupProps) {
  const allCategories: VocabCategory[] = useMemo(
    () =>
      customWords.length > 0
        ? ["custom", ...BUILTIN_VOCAB_CATEGORIES]
        : [...BUILTIN_VOCAB_CATEGORIES],
    [customWords.length],
  );

  const [selectedCategories, setSelectedCategories] = useState<VocabCategory[]>(
    () => ["custom", ...BUILTIN_VOCAB_CATEGORIES],
  );
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("mixed");
  const [mistakesOnly, setMistakesOnly] = useState<boolean>(
    initialMistakesOnly && wrongWordIds.length > 0,
  );

  // null = auto-select all words matching filter; string[] = explicit user picks
  const [customPickedIds, setCustomPickedIds] = useState<string[] | null>(null);
  const [showWordPicker, setShowWordPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Custom word creation panel
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [addTab, setAddTab] = useState<"single" | "bulk">("single");
  const [newWord, setNewWord] = useState("");
  const [newMeaning, setNewMeaning] = useState("");
  const [newPos, setNewPos] = useState<VocabPartOfSpeech>("noun");
  const [newDiff, setNewDiff] = useState<Difficulty>("medium");
  const [newExample, setNewExample] = useState("");
  const [newExampleTh, setNewExampleTh] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [addFeedback, setAddFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Word count & style
  const [countPreset, setCountPreset] = useState<number>(10); // 0 = all, -1 = custom input
  const [customCountInput, setCustomCountInput] = useState<string>("10");
  const [style, setStyle] = useState<VocabPracticeStyle>("multiple-choice");
  const [direction, setDirection] = useState<VocabDirection>("en-to-th");
  const [shuffleOrder, setShuffleOrder] = useState<boolean>(true);

  const wrongSet = useMemo(() => new Set(wrongWordIds), [wrongWordIds]);
  const masteredSet = useMemo(
    () => new Set(masteredWordIds),
    [masteredWordIds],
  );
  const categorySet = useMemo(
    () => new Set(selectedCategories),
    [selectedCategories],
  );

  const filteredWords = useMemo(() => {
    return allWords.filter((item) => {
      if (mistakesOnly) {
        return wrongSet.has(item.id);
      }
      if (!categorySet.has(item.category)) return false;
      if (difficulty !== "mixed" && item.difficulty !== difficulty) return false;
      return true;
    });
  }, [allWords, mistakesOnly, wrongSet, categorySet, difficulty]);

  const activeWordIds = useMemo(() => {
    const validIds = new Set(allWords.map((w) => w.id));
    if (customPickedIds !== null) {
      return customPickedIds.filter((id) => validIds.has(id));
    }
    return filteredWords.map((w) => w.id);
  }, [allWords, customPickedIds, filteredWords]);

  const activeIdSet = useMemo(() => new Set(activeWordIds), [activeWordIds]);

  const searchableWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = filteredWords;
    if (!q) return base;
    return base.filter(
      (item) =>
        item.word.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q),
    );
  }, [filteredWords, searchQuery]);

  const requestedCount = useMemo(() => {
    if (countPreset === 0) return activeWordIds.length;
    if (countPreset === -1) {
      const parsed = Number.parseInt(customCountInput, 10);
      if (Number.isNaN(parsed) || parsed < 1) return 1;
      return parsed;
    }
    return countPreset;
  }, [countPreset, customCountInput, activeWordIds.length]);

  const effectiveCount =
    activeWordIds.length === 0
      ? 0
      : Math.min(Math.max(1, requestedCount), activeWordIds.length);

  const toggleCategory = (cat: VocabCategory) => {
    setMistakesOnly(false);
    setCustomPickedIds(null);
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const selectAllCategories = () => {
    setMistakesOnly(false);
    setCustomPickedIds(null);
    setSelectedCategories(["custom", ...BUILTIN_VOCAB_CATEGORIES]);
  };

  const selectMistakesScope = () => {
    setMistakesOnly(true);
    setCustomPickedIds(null);
  };

  const togglePickWord = (id: string) => {
    setCustomPickedIds((prev) => {
      const base = prev ?? filteredWords.map((w) => w.id);
      return base.includes(id)
        ? base.filter((item) => item !== id)
        : [...base, id];
    });
  };

  const handleSelectAllVisible = () => {
    const visibleIds = searchableWords.map((w) => w.id);
    setCustomPickedIds((prev) => {
      const base = prev ?? filteredWords.map((w) => w.id);
      return Array.from(new Set([...base, ...visibleIds]));
    });
  };

  const handleClearVisible = () => {
    const visibleSet = new Set(searchableWords.map((w) => w.id));
    setCustomPickedIds((prev) => {
      const base = prev ?? filteredWords.map((w) => w.id);
      return base.filter((id) => !visibleSet.has(id));
    });
  };

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    setAddFeedback(null);
    const created = onAddCustomWord({
      word: newWord,
      meaning: newMeaning,
      partOfSpeech: newPos,
      difficulty: newDiff,
      example: newExample,
      exampleTranslation: newExampleTh,
    });
    if (!created) {
      setAddFeedback({
        type: "error",
        text: "กรุณากรอกคำศัพท์และความหมายให้ครบ (หรือคำนี้มีอยู่ในรายการของคุณแล้ว)",
      });
      return;
    }
    setMistakesOnly(false);
    setSelectedCategories((prev) =>
      prev.includes("custom") ? prev : ["custom", ...prev],
    );
    if (customPickedIds !== null) {
      setCustomPickedIds((prev) => (prev ? [created.id, ...prev] : null));
    }
    setNewWord("");
    setNewMeaning("");
    setNewExample("");
    setNewExampleTh("");
    setAddFeedback({
      type: "success",
      text: `เพิ่มคำว่า "${created.word}" เข้าคลังของคุณแล้ว`,
    });
  };

  const handleAddBulk = (e: React.FormEvent) => {
    e.preventDefault();
    setAddFeedback(null);
    const res = onAddCustomWordsBulk(bulkText);
    if (res.addedCount === 0) {
      setAddFeedback({
        type: "error",
        text: "ไม่พบคำศัพท์ใหม่ รูปแบบที่รองรับคือ คำอังกฤษ - ความหมาย (บรรทัดละ 1 คำ)",
      });
      return;
    }
    setMistakesOnly(false);
    setSelectedCategories((prev) =>
      prev.includes("custom") ? prev : ["custom", ...prev],
    );
    if (customPickedIds !== null) {
      setCustomPickedIds((prev) =>
        prev ? [...res.addedIds, ...prev] : null,
      );
    }
    setBulkText("");
    setAddFeedback({
      type: "success",
      text:
        res.skippedCount > 0
          ? `เพิ่มสำเร็จ ${res.addedCount} คำ (ข้าม ${res.skippedCount} บรรทัดที่ซ้ำหรือไม่ตรงรูปแบบ)`
          : `เพิ่มสำเร็จ ${res.addedCount} คำ`,
    });
  };

  const handleStart = () => {
    if (effectiveCount === 0) return;
    onStart({
      style,
      direction: style === "typing" ? "th-to-en" : direction,
      selectedWordIds: activeWordIds,
      wordCount: effectiveCount,
      shuffleOrder,
      mistakesOnly,
    });
  };

  const activeStyleMeta =
    STYLE_OPTIONS.find((s) => s.id === style) ?? STYLE_OPTIONS[0];

  return (
    <div className="mx-auto max-w-2xl">
      {/* Mode Heading */}
      <div className="mb-6 text-center">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          ฝึกคำศัพท์ภาษาอังกฤษ
        </h1>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          เลือกคำศัพท์และจำนวนคำได้ตามใจ หรือเพิ่มคำศัพท์ของตัวเองแล้วฝึกได้ 3 รูปแบบ
        </p>
      </div>

      {/* Main Setup Card */}
      <div className="surface-card space-y-6 p-6 sm:p-7">
        {/* 1. Category / Scope Picker */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400">
              1. เลือกหมวดคำศัพท์
            </label>
            <button
              type="button"
              onClick={selectAllCategories}
              className="cursor-pointer text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              เลือกทุกหมวด
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {allCategories.map((cat) => {
              const active = !mistakesOnly && categorySet.has(cat);
              const count = allWords.filter((w) => w.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleCategory(cat)}
                  className={cn(
                    "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition",
                    active
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600",
                  )}
                >
                  <span>{VOCAB_CATEGORY_META[cat].shortLabel}</span>
                  <span className="text-[10px] opacity-70">({count})</span>
                </button>
              );
            })}

            {wrongWordIds.length > 0 && (
              <button
                type="button"
                aria-pressed={mistakesOnly}
                onClick={selectMistakesScope}
                className={cn(
                  "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition",
                  mistakesOnly
                    ? "border-amber-500 bg-amber-500 text-white shadow-xs"
                    : "border-amber-200 bg-amber-50/70 text-amber-700 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
                )}
              >
                <span>คำที่ยังไม่แม่น ({wrongWordIds.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* 2. Difficulty + Custom Word Actions */}
        {!mistakesOnly && (
          <div>
            <label className="mb-2 block text-xs font-bold text-slate-500 dark:text-slate-400">
              ระดับความยากของคำศัพท์
            </label>
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
              {DIFFICULTY_OPTIONS.map((opt) => {
                const active = difficulty === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setDifficulty(opt.id);
                      setCustomPickedIds(null);
                    }}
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
          </div>
        )}

        {/* Word Picker & Add Custom Word Controls */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <BookOpenCheck
                size={15}
                className="text-indigo-600 dark:text-indigo-400"
              />
              <span className="font-bold text-slate-800 dark:text-slate-100">
                คำศัพท์ที่เลือกไว้: {activeWordIds.length} คำ
              </span>
              {customPickedIds !== null && (
                <button
                  type="button"
                  onClick={() => setCustomPickedIds(null)}
                  className="inline-flex cursor-pointer items-center gap-0.5 rounded-md bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 hover:bg-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-200"
                >
                  เลือกเอง
                  <X size={10} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setShowAddCustom((v) => !v);
                  setAddFeedback(null);
                }}
                aria-expanded={showAddCustom}
                className={cn(
                  "inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-bold transition",
                  showAddCustom
                    ? "bg-indigo-600 text-white"
                    : "bg-white text-indigo-700 shadow-2xs ring-1 ring-indigo-200 hover:bg-indigo-50 dark:bg-slate-800 dark:text-indigo-300 dark:ring-indigo-500/30 dark:hover:bg-slate-700",
                )}
              >
                <Plus size={13} />
                เพิ่มคำศัพท์เอง
              </button>

              <button
                type="button"
                onClick={() => setShowWordPicker((v) => !v)}
                aria-expanded={showWordPicker}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-white px-2.5 text-xs font-semibold text-slate-600 shadow-2xs ring-1 ring-slate-200 transition hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:text-white"
              >
                <span>เลือกทีละคำ</span>
                <ChevronDown
                  size={13}
                  className={cn(
                    "transition-transform",
                    showWordPicker && "rotate-180",
                  )}
                />
              </button>
            </div>
          </div>

          {/* Add Custom Word Panel */}
          {showAddCustom && (
            <div className="animate-fade-in-up mt-3.5 rounded-xl border border-indigo-200/70 bg-white p-4 dark:border-indigo-500/30 dark:bg-slate-900">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setAddTab("single");
                      setAddFeedback(null);
                    }}
                    className={cn(
                      "cursor-pointer rounded-md px-2.5 py-1 text-xs font-bold transition",
                      addTab === "single"
                        ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white"
                        : "text-slate-500 dark:text-slate-400",
                    )}
                  >
                    เพิ่มทีละคำ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddTab("bulk");
                      setAddFeedback(null);
                    }}
                    className={cn(
                      "cursor-pointer rounded-md px-2.5 py-1 text-xs font-bold transition",
                      addTab === "bulk"
                        ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white"
                        : "text-slate-500 dark:text-slate-400",
                    )}
                  >
                    เพิ่มหลายคำพร้อมกัน
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddCustom(false)}
                  aria-label="ปิดหน้าต่างเพิ่มคำศัพท์"
                  className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                >
                  <X size={14} />
                </button>
              </div>

              {addTab === "single" ? (
                <form onSubmit={handleAddSingle} className="space-y-3">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        คำภาษาอังกฤษ *
                      </label>
                      <input
                        type="text"
                        value={newWord}
                        onChange={(e) => setNewWord(e.target.value)}
                        placeholder="เช่น resilient"
                        required
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        คำแปลภาษาไทย *
                      </label>
                      <input
                        type="text"
                        value={newMeaning}
                        onChange={(e) => setNewMeaning(e.target.value)}
                        placeholder="เช่น ยืดหยุ่น ปรับตัวเก่ง"
                        required
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        ชนิดคำ
                      </label>
                      <select
                        value={newPos}
                        onChange={(e) =>
                          setNewPos(e.target.value as VocabPartOfSpeech)
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      >
                        {(
                          Object.keys(PART_OF_SPEECH_LABEL) as VocabPartOfSpeech[]
                        ).map((pos) => (
                          <option key={pos} value={pos}>
                            {PART_OF_SPEECH_LABEL[pos].short} (
                            {PART_OF_SPEECH_LABEL[pos].thai})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        ระดับความยาก
                      </label>
                      <select
                        value={newDiff}
                        onChange={(e) =>
                          setNewDiff(e.target.value as Difficulty)
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      >
                        <option value="easy">ง่าย</option>
                        <option value="medium">กลาง</option>
                        <option value="hard">ยาก</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        ประโยคตัวอย่าง (ไม่บังคับ)
                      </label>
                      <input
                        type="text"
                        value={newExample}
                        onChange={(e) => setNewExample(e.target.value)}
                        placeholder="She is very resilient."
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        คำแปลประโยค (ไม่บังคับ)
                      </label>
                      <input
                        type="text"
                        value={newExampleTh}
                        onChange={(e) => setNewExampleTh(e.target.value)}
                        placeholder="เธอเป็นคนปรับตัวเก่งมาก"
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-bold text-white transition hover:bg-indigo-700"
                  >
                    <Plus size={14} />
                    บันทึกคำศัพท์
                  </button>
                </form>
              ) : (
                <form onSubmit={handleAddBulk} className="space-y-2.5">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    วางคำศัพท์บรรทัดละ 1 คำ คั่นด้วยเครื่องหมาย{" "}
                    <code className="rounded bg-slate-100 px-1 py-0.5 font-mono dark:bg-slate-800">
                      -
                    </code>{" "}
                    หรือ{" "}
                    <code className="rounded bg-slate-100 px-1 py-0.5 font-mono dark:bg-slate-800">
                      :
                    </code>
                  </p>
                  <textarea
                    rows={4}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={
                      "serendipity - ความบังเอิญที่โชคดี\nbreakthrough - การค้นพบครั้งสำคัญ\nsustainable - ยั่งยืน"
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-bold text-white transition hover:bg-indigo-700"
                  >
                    <Plus size={14} />
                    เพิ่มคำศัพท์ทั้งหมด
                  </button>
                </form>
              )}

              {addFeedback && (
                <p
                  className={cn(
                    "mt-2.5 text-xs font-semibold",
                    addFeedback.type === "success"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400",
                  )}
                >
                  {addFeedback.text}
                </p>
              )}
            </div>
          )}

          {/* Individual Word Picker */}
          {showWordPicker && (
            <div className="animate-fade-in-up mt-3.5 space-y-2.5 border-t border-slate-200/80 pt-3.5 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="relative min-w-[180px] flex-1">
                  <Search
                    size={13}
                    className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ค้นหาคำอังกฤษหรือคำแปลไทย..."
                    className="h-8 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-8 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={handleSelectAllVisible}
                    className="cursor-pointer font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    เลือกทั้งหมด
                  </button>
                  <span className="text-slate-300 dark:text-slate-700">·</span>
                  <button
                    type="button"
                    onClick={handleClearVisible}
                    className="cursor-pointer font-semibold text-slate-500 hover:text-slate-800 hover:underline dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    ล้าง
                  </button>
                </div>
              </div>

              {searchableWords.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-400">
                  ไม่พบคำศัพท์ที่ตรงกับตัวกรอง
                </p>
              ) : (
                <div className="grid max-h-64 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                  {searchableWords.map((item) => {
                    const checked = activeIdSet.has(item.id);
                    const isMastered = masteredSet.has(item.id);
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 transition",
                          checked
                            ? "border-indigo-300 bg-white dark:border-indigo-500/40 dark:bg-slate-900"
                            : "border-transparent bg-white/50 opacity-75 hover:opacity-100 dark:bg-slate-900/40",
                        )}
                      >
                        <button
                          type="button"
                          aria-pressed={checked}
                          onClick={() => togglePickWord(item.id)}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                        >
                          <span
                            className={cn(
                              "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
                              checked
                                ? "border-indigo-600 bg-indigo-600 text-white"
                                : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800",
                            )}
                          >
                            {checked && <Check size={10} strokeWidth={3} />}
                          </span>
                          <span className="min-w-0">
                            <span className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                                {item.word}
                              </span>
                              <span className="text-[10px] font-medium text-slate-400">
                                {PART_OF_SPEECH_LABEL[item.partOfSpeech].short}
                              </span>
                              {isMastered && (
                                <span
                                  title="จำได้แล้ว"
                                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
                                />
                              )}
                            </span>
                            <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {item.meaning}
                            </span>
                          </span>
                        </button>

                        {item.isCustom && (
                          <button
                            type="button"
                            onClick={() => onRemoveCustomWord(item.id)}
                            title={`ลบคำว่า ${item.word}`}
                            aria-label={`ลบคำว่า ${item.word}`}
                            className="shrink-0 cursor-pointer rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 3. Word Count Selection (User-chosen exact count) */}
        <div>
          <label className="mb-2 block text-xs font-bold text-slate-500 dark:text-slate-400">
            2. จำนวนคำที่ต้องการฝึกในรอบนี้
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
              {COUNT_PRESETS.map((preset) => {
                const active = countPreset === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setCountPreset(preset);
                      if (preset > 0) setCustomCountInput(String(preset));
                    }}
                    className={cn(
                      "h-8 cursor-pointer rounded-lg px-3 text-xs font-bold transition",
                      active
                        ? "bg-white text-indigo-700 shadow-xs dark:bg-slate-700 dark:text-indigo-300"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-300",
                    )}
                  >
                    {preset === 0 ? "ทั้งหมด" : `${preset} คำ`}
                  </button>
                );
              })}
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1 dark:border-slate-700 dark:bg-slate-900">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                กำหนดเอง:
              </span>
              <input
                type="number"
                min={1}
                max={Math.max(1, activeWordIds.length)}
                value={customCountInput}
                onFocus={() => setCountPreset(-1)}
                onChange={(e) => {
                  setCountPreset(-1);
                  setCustomCountInput(e.target.value);
                }}
                aria-label="กำหนดจำนวนคำที่ต้องการฝึกเอง"
                className="h-6 w-14 rounded bg-slate-50 px-1.5 text-center text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-slate-800 dark:text-white"
              />
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                คำ
              </span>
            </div>
          </div>

          {activeWordIds.length > 0 && requestedCount > activeWordIds.length && (
            <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-300">
              คำศัพท์ที่เลือกไว้มี {activeWordIds.length} คำ ระบบจะฝึกให้ครบทั้ง{" "}
              {activeWordIds.length} คำในรอบนี้
            </p>
          )}
        </div>

        {/* 4. Practice Style & Direction */}
        <div>
          <label className="mb-2 block text-xs font-bold text-slate-500 dark:text-slate-400">
            3. รูปแบบการฝึก
          </label>
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
            {STYLE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = style === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStyle(opt.id)}
                  className={cn(
                    "flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition",
                    active
                      ? "bg-white text-indigo-700 shadow-xs dark:bg-slate-700 dark:text-indigo-300"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white",
                  )}
                >
                  <Icon size={14} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {activeStyleMeta.desc}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
            {style !== "typing" ? (
              <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
                <button
                  type="button"
                  aria-pressed={direction === "en-to-th"}
                  onClick={() => setDirection("en-to-th")}
                  className={cn(
                    "h-7 cursor-pointer rounded-lg px-2.5 text-[11px] font-bold transition",
                    direction === "en-to-th"
                      ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white"
                      : "text-slate-500 dark:text-slate-400",
                  )}
                >
                  อังกฤษ → ไทย
                </button>
                <button
                  type="button"
                  aria-pressed={direction === "th-to-en"}
                  onClick={() => setDirection("th-to-en")}
                  className={cn(
                    "h-7 cursor-pointer rounded-lg px-2.5 text-[11px] font-bold transition",
                    direction === "th-to-en"
                      ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white"
                      : "text-slate-500 dark:text-slate-400",
                  )}
                >
                  ไทย → อังกฤษ
                </button>
              </div>
            ) : (
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                ทิศทาง: เห็นคำแปลไทย → พิมพ์คำอังกฤษ
              </span>
            )}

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
        </div>

        {/* Empty State Helper */}
        {effectiveCount === 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 px-3.5 py-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
            <span>กรุณาเลือกคำศัพท์อย่างน้อย 1 คำก่อนเริ่มฝึก</span>
            <button
              type="button"
              onClick={selectAllCategories}
              className="cursor-pointer font-bold text-amber-800 underline dark:text-amber-200"
            >
              เลือกทุกหมวดทันที
            </button>
          </div>
        )}

        {/* Primary Start Button */}
        <button
          type="button"
          disabled={effectiveCount === 0}
          onClick={handleStart}
          className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45"
        >
          เริ่มฝึกคำศัพท์ ({effectiveCount} คำ)
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
