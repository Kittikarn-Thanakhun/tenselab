"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Flame,
  LogOut,
  Menu,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "./AuthProvider";
import { useAudio } from "./AudioProvider";
import { useProgress } from "@/hooks/useProgress";
import { cn } from "@/lib/utils";

const navLinks = [
  { href: "/detective", label: "นักสืบ V2/V3" },
  { href: "/builder", label: "เรียงประโยค" },
  { href: "/vocabulary", label: "ฝึกคำศัพท์" },
  { href: "/guide", label: "สรุปสูตร" },
  { href: "/progress", label: "สถิติ" },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { soundEnabled, toggleSound } = useAudio();
  const { streak, dailyGoalProgress, syncStatus } = useProgress();
  const [mobileOpen, setMobileOpen] = useState(false);

  const userLabel = user?.email ? user.email.split("@")[0].slice(0, 12) : null;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
      <nav
        className="mx-auto flex h-15 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6 lg:gap-4"
        aria-label="เมนูนำทางหลัก"
      >
        {/* Brand */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 font-display text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl dark:text-white"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-black text-white">
            T
          </span>
          <span>
            Tense<span className="text-indigo-600 dark:text-indigo-400">Lab</span>
          </span>
        </Link>

        {/* Desktop Nav — 5 clean text links */}
        <div className="hidden items-center gap-0.5 md:flex lg:gap-1">
          {navLinks.map((link) => {
            const active = pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "inline-flex h-9 items-center rounded-xl px-2.5 text-xs font-semibold whitespace-nowrap transition lg:px-3.5 lg:text-sm",
                  active
                    ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Right Controls — lightweight, borderless ghost icons */}
        <div className="flex shrink-0 items-center gap-1">
          {streak.current > 0 && (
            <Link
              href="/progress"
              title={`ฝึกต่อเนื่อง ${streak.current} วัน · วันนี้ ${dailyGoalProgress.todayCount}/${dailyGoalProgress.goal} ข้อ`}
              className="hidden h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-extrabold text-amber-600 transition hover:bg-amber-50 sm:inline-flex dark:text-amber-400 dark:hover:bg-amber-500/10"
            >
              <Flame size={15} className="fill-amber-500 text-amber-500" />
              <span>{streak.current}</span>
            </Link>
          )}

          <button
            type="button"
            onClick={toggleSound}
            aria-label={
              soundEnabled ? "ปิดเสียงเอฟเฟกต์" : "เปิดเสียงเอฟเฟกต์"
            }
            aria-pressed={soundEnabled}
            title={soundEnabled ? "เสียงเอฟเฟกต์: เปิด" : "เสียงเอฟเฟกต์: ปิด"}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>

          <ThemeToggle />

          <div className="mx-1 hidden h-4 w-px bg-slate-200 sm:block dark:bg-slate-800" />

          {user ? (
            <button
              type="button"
              onClick={() => signOut()}
              title={`ออกจากระบบ (${user.email}) · ${
                syncStatus === "synced"
                  ? "ซิงค์คลาวด์แล้ว"
                  : syncStatus === "syncing"
                    ? "กำลังซิงค์..."
                    : "ซิงค์คลาวด์ขัดข้อง"
              }`}
              className="hidden h-9 cursor-pointer items-center gap-2 rounded-xl px-2.5 text-xs font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 sm:inline-flex dark:text-slate-300 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-black text-indigo-700 uppercase dark:bg-indigo-500/25 dark:text-indigo-200">
                {userLabel?.[0] ?? "U"}
              </span>
              <span className="max-w-[76px] truncate">{userLabel}</span>
              <LogOut size={13} className="opacity-60" />
            </button>
          ) : (
            <Link
              href="/login"
              className="hidden h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold whitespace-nowrap text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:inline-flex lg:px-3 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <UserRound size={15} />
              <span>เข้าสู่ระบบ</span>
            </Link>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? "ปิดเมนู" : "เปิดเมนู"}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 md:hidden dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {mobileOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200/80 bg-white px-4 py-3 shadow-lg md:hidden dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-col gap-1">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className={cn(
                "rounded-xl px-3.5 py-2.5 text-sm font-semibold transition",
                pathname === "/"
                  ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                  : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800",
              )}
            >
              หน้าหลัก
            </Link>
            {navLinks.map((link) => {
              const active = pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-xl px-3.5 py-2.5 text-sm font-semibold transition",
                    active
                      ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}

            <div className="my-1.5 border-t border-slate-100 dark:border-slate-800" />

            {user ? (
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  setMobileOpen(false);
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
              >
                <LogOut size={16} />
                <span>ออกจากระบบ ({userLabel})</span>
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700"
              >
                <UserRound size={16} />
                <span>เข้าสู่ระบบ</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
