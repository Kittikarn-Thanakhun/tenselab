"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookA,
  CheckCircle2,
  Cloud,
  CloudAlert,
  Flame,
  HardDrive,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useProgress } from "@/hooks/useProgress";
import { useVocabularyStore } from "@/hooks/useVocabularyStore";
import { DAILY_GOAL_OPTIONS } from "@/lib/schemas";
import {
  getTense,
  tenseTimeGroups,
  tenses,
  timeGroupMeta,
} from "@/data/tenses";
import { TenseTimeGroup } from "@/types/grammar";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { cn } from "@/lib/utils";

type ProgressFilter = "All" | TenseTimeGroup;

export default function ProgressPage() {
  const {
    attempts,
    loading,
    syncStatus,
    syncError,
    dailyGoal,
    setDailyGoal,
    dailyGoalProgress,
    streak,
    wrongQuestionIds,
    weakestTense,
    clearProgress,
  } = useProgress();
  const {
    customWords,
    allWords,
    stats: vocabStats,
    clearVocabStats,
  } = useVocabularyStore();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmVocabResetOpen, setConfirmVocabResetOpen] = useState(false);
  const [groupFilter, setGroupFilter] = useState<ProgressFilter>("All");

  const vocabAccuracy = vocabStats.totalAttempts
    ? Math.round((vocabStats.totalCorrect / vocabStats.totalAttempts) * 100)
    : 0;

  const correct = attempts.filter((item) => item.isCorrect).length;
  const accuracy = attempts.length
    ? Math.round((correct / attempts.length) * 100)
    : 0;
  const totalMistakes =
    wrongQuestionIds.detective.length + wrongQuestionIds.builder.length;
  const weakMeta = weakestTense ? getTense(weakestTense.tenseId) : null;

  const visibleTenses =
    groupFilter === "All"
      ? tenses
      : tenses.filter((t) => t.timeGroup === groupFilter);

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 pb-16 sm:px-6 sm:pt-10">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            สถิติของฉัน
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            ติดตามความแม่นยำ เป้าหมายรายวัน และจุดที่ควรทบทวน
          </p>
        </div>

        {/* Subtle Sync Indicator */}
        {syncStatus === "guest" ? (
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
          >
            <HardDrive size={14} />
            <span>Guest Mode · เข้าสู่ระบบเพื่อซิงค์คลาวด์ →</span>
          </Link>
        ) : syncStatus === "syncing" ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            <Loader2 size={14} className="animate-spin" />
            กำลังซิงค์คลาวด์...
          </span>
        ) : syncStatus === "synced" ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <Cloud size={14} />
            ซิงค์คลาวด์แล้ว
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
            <CloudAlert size={14} />
            บันทึกในเครื่อง (ซิงค์ขัดข้อง)
          </span>
        )}
      </div>

      {syncError && (
        <div className="mb-5 rounded-xl bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
          {syncError}
        </div>
      )}

      {/* Compact Daily Goal Card */}
      <section className="surface-card mb-5 p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-sm">
            {dailyGoalProgress.completed && (
              <CheckCircle2
                size={17}
                className="shrink-0 text-emerald-500 dark:text-emerald-400"
              />
            )}
            <span className="font-bold text-slate-900 dark:text-white">
              เป้าหมายวันนี้
            </span>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {dailyGoalProgress.todayCount} / {dailyGoalProgress.goal} ข้อ (
              {dailyGoalProgress.pct}%)
            </span>
          </div>

          <div
            className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80"
            role="group"
            aria-label="เลือกจำนวนข้อเป้าหมายต่อวัน"
          >
            {DAILY_GOAL_OPTIONS.map((goal) => {
              const active = dailyGoal === goal;
              return (
                <button
                  key={goal}
                  type="button"
                  onClick={() => setDailyGoal(goal)}
                  aria-pressed={active}
                  className={cn(
                    "h-7 cursor-pointer rounded-lg px-2.5 text-xs font-bold transition",
                    active
                      ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200",
                  )}
                >
                  {goal} ข้อ
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-300",
              dailyGoalProgress.completed ? "bg-emerald-500" : "bg-indigo-600",
            )}
            style={{ width: `${dailyGoalProgress.pct}%` }}
          />
        </div>
      </section>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="surface-card h-28 animate-pulse" />
          ))}
        </div>
      ) : attempts.length === 0 ? (
        <div className="surface-card flex flex-col items-center p-10 text-center sm:p-14">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Sparkles size={24} />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            ยังไม่มีประวัติการฝึก
          </h2>
          <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            เริ่มทำแบบฝึกหัดเพียง 1 ข้อ ระบบจะบันทึกความแม่นยำและ Daily Streak
            ให้โดยอัตโนมัติ
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/detective"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white transition hover:bg-indigo-700"
            >
              เริ่มฝึกนักสืบ V2/V3
              <ArrowRight size={15} />
            </Link>
            <Link
              href="/builder"
              className="inline-flex h-10 items-center px-3 text-sm font-bold text-slate-600 transition hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
            >
              หรือลองเรียงประโยค
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Clean 4-Stat Grid */}
          <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <div className="surface-card p-5">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                ความแม่นยำรวม
              </span>
              <strong className="mt-1.5 block font-display text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {accuracy}%
              </strong>
            </div>

            <div className="surface-card p-5">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                ข้อที่ทำแล้ว
              </span>
              <strong className="mt-1.5 block font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                {attempts.length}
              </strong>
              <span className="mt-1 block text-[11px] text-slate-400 dark:text-slate-500">
                ตอบถูก {correct} ข้อ
              </span>
            </div>

            <div className="surface-card p-5">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Flame size={13} className="fill-amber-500 text-amber-500" />
                Daily Streak
              </span>
              <strong className="mt-1.5 block font-display text-3xl font-extrabold text-amber-500">
                {streak.current}{" "}
                <span className="text-sm font-bold text-slate-400">วัน</span>
              </strong>
              <span className="mt-1 block text-[11px] text-slate-400 dark:text-slate-500">
                สูงสุด {streak.longest} วัน
              </span>
            </div>

            <div className="surface-card p-5">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                ข้อที่รอทบทวน
              </span>
              <strong className="mt-1.5 block font-display text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {totalMistakes}
              </strong>
              <span className="mt-1 block text-[11px] text-slate-400 dark:text-slate-500">
                วันนี้ทำแล้ว {streak.todayCount} ข้อ
              </span>
            </div>
          </section>

          {/* Single Focused Next-Step Strip */}
          {(totalMistakes > 0 || (weakMeta && weakestTense)) && (
            <section className="surface-card mt-5 flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              {totalMistakes > 0 ? (
                <>
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      มีข้อที่ควรทบทวน {totalMistakes} ข้อ
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      นักสืบ {wrongQuestionIds.detective.length} ข้อ · เรียงประโยค{" "}
                      {wrongQuestionIds.builder.length} ข้อ
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {wrongQuestionIds.detective.length > 0 && (
                      <Link
                        href="/detective?mode=mistakes"
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white transition hover:bg-indigo-700"
                      >
                        ทบทวนนักสืบ ({wrongQuestionIds.detective.length})
                      </Link>
                    )}
                    {wrongQuestionIds.builder.length > 0 && (
                      <Link
                        href="/builder?mode=mistakes"
                        className={cn(
                          "inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition",
                          wrongQuestionIds.detective.length === 0
                            ? "bg-indigo-600 text-white hover:bg-indigo-700"
                            : "text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/15",
                        )}
                      >
                        ทบทวนเรียงประโยค ({wrongQuestionIds.builder.length})
                      </Link>
                    )}
                  </div>
                </>
              ) : (
                weakMeta &&
                weakestTense && (
                  <>
                    <div>
                      <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {weakestTense.count === 0
                          ? `ลองฝึก Tense ถัดไป: ${weakMeta.name}`
                          : `แนะนำให้เน้นต่อ: ${weakMeta.name}`}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {weakestTense.count === 0
                          ? `ยังไม่เคยฝึก ${weakMeta.thaiName}`
                          : `ความแม่นยำปัจจุบัน ${weakestTense.accuracy}% (${weakestTense.count} ข้อ)`}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/detective?tense=${weakMeta.id}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white transition hover:bg-indigo-700"
                      >
                        ฝึกนักสืบ
                      </Link>
                      <Link
                        href={`/builder?tense=${weakMeta.id}`}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                      >
                        เรียงประโยค →
                      </Link>
                    </div>
                  </>
                )
              )}
            </section>
          )}

          {/* Per-Tense Accuracy Table with Time Group Filter */}
          <section className="surface-card mt-5 p-5 sm:p-6">
            <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                ความแม่นยำแยกตาม Tense
              </h2>

              <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
                {(["All", ...tenseTimeGroups] as ProgressFilter[]).map((tab) => {
                  const active = groupFilter === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setGroupFilter(tab)}
                      className={cn(
                        "h-7 cursor-pointer rounded-lg px-2.5 text-xs font-bold transition",
                        active
                          ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                          : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200",
                      )}
                    >
                      {tab === "All" ? "ทั้งหมด" : timeGroupMeta[tab].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleTenses.map((tense) => {
                const items = attempts.filter(
                  (item) => item.tenseId === tense.id,
                );
                const rate = items.length
                  ? Math.round(
                      (items.filter((item) => item.isCorrect).length /
                        items.length) *
                        100,
                    )
                  : 0;
                const barColor =
                  rate >= 80
                    ? "bg-emerald-500"
                    : rate >= 50
                      ? "bg-amber-500"
                      : "bg-rose-500";

                return (
                  <div
                    key={tense.id}
                    className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-3 sm:grid-cols-[210px_1fr_48px_auto]"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {tense.name}
                      </div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500">
                        {items.length > 0 ? `${items.length} ข้อ` : "ยังไม่เคยฝึก"}
                      </div>
                    </div>

                    <div className="col-span-2 order-3 h-1.5 overflow-hidden rounded-full bg-slate-100 sm:col-span-1 sm:order-none dark:bg-slate-800">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          items.length > 0 ? barColor : "bg-transparent",
                        )}
                        style={{ width: `${items.length ? rate : 0}%` }}
                      />
                    </div>

                    <div className="text-right text-xs font-extrabold text-slate-700 dark:text-slate-200">
                      {items.length ? `${rate}%` : "–"}
                    </div>

                    <div className="col-span-2 order-4 flex items-center gap-2.5 text-xs font-semibold sm:col-span-1 sm:order-none">
                      <Link
                        href={`/detective?tense=${tense.id}`}
                        className="text-indigo-600 transition hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                      >
                        นักสืบ
                      </Link>
                      <span className="text-slate-300 dark:text-slate-700">
                        ·
                      </span>
                      <Link
                        href={`/builder?tense=${tense.id}`}
                        className="text-indigo-600 transition hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                      >
                        เรียงประโยค
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Subtle Clear History Action at Bottom */}
          <div className="mt-8 flex justify-end">
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-rose-600 dark:text-slate-500 dark:hover:text-rose-400"
            >
              <Trash2 size={13} />
              ล้างประวัติการฝึกทั้งหมด
            </button>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmOpen}
        danger
        title="ล้างประวัติการฝึกทั้งหมด?"
        description="ข้อมูลคะแนน สถิติราย Tense และ Daily Streak จะถูกลบออกถาวร (รวมถึงข้อมูลและ Streak บนคลาวด์หากคุณเข้าสู่ระบบไว้)"
        confirmLabel="ยืนยันการล้างประวัติ"
        cancelLabel="ยกเลิก"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={async () => {
          setConfirmOpen(false);
          await clearProgress();
        }}
      />

      {/* Vocabulary Mode Stats Card (Local Storage) */}
      <section className="surface-card mt-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
              <BookA size={18} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                สถิติฝึกคำศัพท์
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                บันทึกในเครื่อง · คลังทั้งหมด {allWords.length} คำ
                {customWords.length > 0
                  ? ` (คำที่คุณเพิ่มเอง ${customWords.length} คำ)`
                  : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {vocabStats.wrongWordIds.length > 0 && (
              <Link
                href="/vocabulary?mode=mistakes"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 text-xs font-bold text-white transition hover:bg-amber-600"
              >
                ทวนคำที่ยังไม่แม่น ({vocabStats.wrongWordIds.length})
              </Link>
            )}
            <Link
              href="/vocabulary"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-bold text-white transition hover:bg-indigo-700"
            >
              ฝึกคำศัพท์
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="surface-subtle rounded-xl p-3.5">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              ความแม่นยำคำศัพท์
            </span>
            <strong className="mt-1 block font-display text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {vocabStats.totalAttempts > 0 ? `${vocabAccuracy}%` : "–"}
            </strong>
          </div>

          <div className="surface-subtle rounded-xl p-3.5">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              ฝึกไปแล้ว
            </span>
            <strong className="mt-1 block font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              {vocabStats.totalAttempts}
            </strong>
            <span className="text-[11px] text-slate-400">
              ตอบถูก {vocabStats.totalCorrect} ครั้ง
            </span>
          </div>

          <div className="surface-subtle rounded-xl p-3.5">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              จำได้แล้ว
            </span>
            <strong className="mt-1 block font-display text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
              {vocabStats.masteredWordIds.length}
            </strong>
            <span className="text-[11px] text-slate-400">คำ</span>
          </div>

          <div className="surface-subtle rounded-xl p-3.5">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              รอทบทวน
            </span>
            <strong className="mt-1 block font-display text-2xl font-extrabold text-amber-600 dark:text-amber-400">
              {vocabStats.wrongWordIds.length}
            </strong>
            <span className="text-[11px] text-slate-400">คำ</span>
          </div>
        </div>

        {vocabStats.totalAttempts > 0 && (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() => setConfirmVocabResetOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-rose-600 dark:text-slate-500 dark:hover:text-rose-400"
            >
              <Trash2 size={13} />
              ล้างสถิติคำศัพท์
            </button>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmVocabResetOpen}
        danger
        title="ล้างสถิติฝึกคำศัพท์?"
        description="สถิติความแม่นยำ คำที่จำได้แล้ว และคำที่รอทบทวนจะถูกรีเซ็ต (คำศัพท์ที่คุณเพิ่มไว้เองจะยังคงอยู่)"
        confirmLabel="ยืนยันการล้างสถิติ"
        cancelLabel="ยกเลิก"
        onCancel={() => setConfirmVocabResetOpen(false)}
        onConfirm={() => {
          setConfirmVocabResetOpen(false);
          clearVocabStats();
        }}
      />
    </div>
  );
}
