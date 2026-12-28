import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200/70 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/60">
      <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-4 px-4 py-6 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className="font-display text-sm font-extrabold tracking-tight text-slate-900 dark:text-white"
          >
            Tense<span className="text-indigo-600 dark:text-indigo-400">Lab</span>
          </Link>
          <span className="text-xs text-slate-400 dark:text-slate-500">·</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            ฝึกแยก V2 vs V3 และ 12 Tenses
          </span>
        </div>

        <nav
          aria-label="ลิงก์ส่วนท้าย"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-500 dark:text-slate-400"
        >
          <Link
            href="/detective"
            className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            นักสืบ V2/V3
          </Link>
          <Link
            href="/builder"
            className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            เรียงประโยค
          </Link>
          <Link
            href="/vocabulary"
            className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            ฝึกคำศัพท์
          </Link>
          <Link
            href="/guide"
            className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            สรุปสูตร
          </Link>
          <Link
            href="/progress"
            className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            สถิติ
          </Link>
        </nav>
      </div>
    </footer>
  );
}
