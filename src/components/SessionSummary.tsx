"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { CheckCircle2, RotateCcw, Trophy, XCircle } from "lucide-react";
import { useAudio } from "./AudioProvider";
import { useProgress } from "@/hooks/useProgress";

export interface SessionResultItem {
  id: string;
  label: string;
  correctText: string;
  isCorrect: boolean;
  usedHint: boolean;
}

interface SessionSummaryProps {
  title: string;
  results: SessionResultItem[];
  showDailyGoal?: boolean;
  onRetryAll: () => void;
  onRetryMistakes: () => void;
  onChangeSettings?: () => void;
}

export function SessionSummary({
  title,
  results,
  showDailyGoal = true,
  onRetryAll,
  onRetryMistakes,
  onChangeSettings,
}: SessionSummaryProps) {
  const { playSound } = useAudio();
  const { dailyGoalProgress } = useProgress();
  const playedRef = useRef(false);

  useEffect(() => {
    if (!playedRef.current) {
      playedRef.current = true;
      playSound("complete");
    }
  }, [playSound]);

  const total = results.length;
  const correctCount = results.filter((item) => item.isCorrect).length;
  const wrongItems = results.filter((item) => !item.isCorrect);
  const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  const badgeMessage =
    accuracy === 100
      ? "สมบูรณ์แบบ! ตอบถูกครบทุกข้อ"
      : accuracy >= 80
        ? "ยอดเยี่ยมมาก! เข้าใจโครงสร้างแม่นแล้ว"
        : accuracy >= 50
          ? "ทำได้ดีเลย ทบทวนข้อที่พลาดอีกนิดนะ"
          : "เริ่มต้นได้ดี ลองทบทวนแล้วลุยใหม่กัน";

  return (
    <div className="surface-card animate-fade-in-up mx-auto max-w-xl p-6 sm:p-8">
      <div className="flex flex-col items-center text-center">
        <div className="mb-3 flex h-13 w-13 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
          <Trophy size={26} />
        </div>
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {title}
        </span>
        <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
          {badgeMessage}
        </h2>

        {/* Compact 2-stat bar + daily goal */}
        <div className="mt-6 grid w-full grid-cols-2 gap-3">
          <div className="surface-subtle rounded-xl p-4">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              ความแม่นยำ
            </div>
            <div className="mt-1 font-display text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {accuracy}%
            </div>
          </div>
          <div className="surface-subtle rounded-xl p-4">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              ตอบถูก
            </div>
            <div className="mt-1 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
              {correctCount}/{total}
            </div>
          </div>
        </div>

        {/* Slim Daily Goal Bar */}
        {showDailyGoal && (
          <div className="mt-4 w-full">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>เป้าหมายวันนี้</span>
              <span className="font-bold text-slate-700 dark:text-slate-200">
                {dailyGoalProgress.todayCount}/{dailyGoalProgress.goal} ข้อ
                {dailyGoalProgress.completed ? " · ครบแล้ว" : ""}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  dailyGoalProgress.completed ? "bg-emerald-500" : "bg-indigo-600"
                }`}
                style={{ width: `${dailyGoalProgress.pct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Wrong Items List */}
      {wrongItems.length > 0 ? (
        <div className="mt-6">
          <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
            <XCircle size={15} className="text-rose-500" />
            ข้อที่ควรทบทวน ({wrongItems.length} ข้อ)
          </h3>
          <div className="space-y-2">
            {wrongItems.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-rose-50/70 p-3.5 text-sm dark:bg-rose-500/10"
              >
                <div className="font-bold text-slate-900 dark:text-slate-100">
                  {item.label}
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  เฉลย:{" "}
                  <strong className="text-emerald-700 dark:text-emerald-300">
                    {item.correctText}
                  </strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-emerald-50/80 p-3.5 text-sm font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
          <CheckCircle2 size={17} />
          ไม่มีข้อที่ตอบผิดในรอบนี้
        </div>
      )}

      {/* Clear Button Hierarchy: 1 Primary, optional 1 Secondary, subtle links below */}
      <div className="mt-6 space-y-2.5">
        {wrongItems.length > 0 ? (
          <>
            <button
              type="button"
              onClick={onRetryMistakes}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <RotateCcw size={15} />
              ฝึกข้อที่ผิดซ้ำ ({wrongItems.length})
            </button>
            <button
              type="button"
              onClick={onRetryAll}
              className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              เริ่มรอบใหม่
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onRetryAll}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <RotateCcw size={15} />
            เริ่มรอบใหม่
          </button>
        )}

        <div className="flex items-center justify-center gap-4 pt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
          {onChangeSettings && (
            <button
              type="button"
              onClick={onChangeSettings}
              className="cursor-pointer transition hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              เปลี่ยนการตั้งค่า
            </button>
          )}
          {onChangeSettings && (
            <span className="text-slate-300 dark:text-slate-700">·</span>
          )}
          <Link
            href="/progress"
            className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            ดูสถิติทั้งหมด
          </Link>
        </div>
      </div>
    </div>
  );
}
