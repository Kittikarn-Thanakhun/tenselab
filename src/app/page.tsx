import Link from "next/link";
import { ArrowRight, Blocks, BookA, BookOpen, Search } from "lucide-react";
import { detectiveQuestions } from "@/data/detectiveQuestions";
import { builderQuestions } from "@/data/builderQuestions";
import { vocabularyWords } from "@/data/vocabularyWords";
import { WordChip } from "@/components/WordChip";
import { DailyProgressBanner } from "@/components/landing/DailyProgressBanner";
import { HeroMiniLab } from "@/components/landing/HeroMiniLab";
import { V2V3CompareSection } from "@/components/landing/V2V3CompareSection";

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 pb-20 sm:px-6 sm:pt-12">
      {/* Returning User Daily Goal Strip */}
      <DailyProgressBanner />

      {/* Hero Section — Clean & Airy */}
      <section className="grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
        <div>
          <p className="text-xs font-extrabold tracking-widest text-indigo-600 uppercase dark:text-indigo-400">
            12 Tenses + Passive Voice
          </p>

          <h1 className="mt-3 font-display text-3xl leading-[1.15] font-extrabold tracking-tight text-balance text-slate-900 sm:text-4xl lg:text-[42px] dark:text-white">
            คล่องทุก Tense
            <br />
            <span className="text-indigo-600 dark:text-indigo-400">
              แยก V2 vs V3 ขาดในพริบตา
            </span>
          </h1>

          <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
            เปลี่ยนไวยากรณ์ที่ชวนงงให้เห็นโครงสร้างชัดด้วยระบบสี
            ฝึกแยกกริยาและเรียงประโยคพร้อมเสียงอ่าน เริ่มได้ทันทีโดยไม่ต้องสมัคร
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/detective"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-indigo-600 px-6 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
            >
              เริ่มฝึกนักสืบ V2/V3
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/builder"
              className="inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Blocks size={16} />
              เรียงประโยค
            </Link>
            <Link
              href="/vocabulary"
              className="inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <BookA size={16} />
              ฝึกคำศัพท์
            </Link>
          </div>
        </div>

        {/* Interactive Mini-Challenge */}
        <HeroMiniLab />
      </section>

      {/* 3 Practice Modes */}
      <section className="mt-16 sm:mt-20">
        <div className="mb-5">
          <h2 className="font-display text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
            เลือกโหมดฝึก
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            ฝึกครบทั้งการแยกโครงสร้าง การประกอบประโยค และการจำคำศัพท์ภาษาอังกฤษ
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Link
            href="/detective"
            className="interactive-card group flex flex-col justify-between p-6 hover:border-indigo-300 dark:hover:border-indigo-500/40"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
                  <Search size={20} />
                </div>
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  {detectiveQuestions.length} ข้อ
                </span>
              </div>

              <h3 className="mt-4 font-display text-lg font-extrabold text-slate-900 dark:text-white">
                นักสืบ V2 vs V3
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                สังเกตกริยาช่วยและคำบอกเวลา เพื่อระบุ Tense และรูปกริยาที่ถูกต้อง
              </p>

              <div className="surface-subtle mt-4 rounded-xl px-4 py-3 text-center text-sm font-bold text-slate-800 dark:text-slate-100">
                He{" "}
                <span className="rounded bg-violet-100 px-1.5 py-0.5 text-violet-800 dark:bg-violet-500/25 dark:text-violet-200">
                  has
                </span>{" "}
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200">
                  cooked
                </span>{" "}
                dinner already.
              </div>
            </div>

            <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 transition group-hover:translate-x-0.5 dark:text-indigo-400">
              เริ่มฝึกโหมดนี้
              <ArrowRight size={14} />
            </div>
          </Link>

          <Link
            href="/builder"
            className="interactive-card group flex flex-col justify-between p-6 hover:border-indigo-300 dark:hover:border-indigo-500/40"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <Blocks size={20} />
                </div>
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  {builderQuestions.length} ข้อ
                </span>
              </div>

              <h3 className="mt-4 font-display text-lg font-extrabold text-slate-900 dark:text-white">
                เรียงบล็อกโครงสร้าง
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                แตะเรียงบล็อกคำตามสีหน้าที่ให้ตรงกับโจทย์ภาษาไทย พร้อมคำหลอกฝึกความแม่น
              </p>

              <div className="surface-subtle mt-4 flex flex-wrap items-center justify-center gap-1.5 rounded-xl px-3 py-2.5">
                <WordChip text="She" role="subject" size="sm" />
                <WordChip text="has" role="aux" size="sm" />
                <WordChip text="eaten" role="v3" size="sm" />
                <WordChip text="already" role="time" size="sm" />
              </div>
            </div>

            <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 transition group-hover:translate-x-0.5 dark:text-indigo-400">
              เริ่มฝึกโหมดนี้
              <ArrowRight size={14} />
            </div>
          </Link>

          <Link
            href="/vocabulary"
            className="interactive-card group flex flex-col justify-between p-6 hover:border-indigo-300 dark:hover:border-indigo-500/40"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <BookA size={20} />
                </div>
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  {vocabularyWords.length}+ คำ
                </span>
              </div>

              <h3 className="mt-4 font-display text-lg font-extrabold text-slate-900 dark:text-white">
                ฝึกคำศัพท์ภาษาอังกฤษ
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                เลือกคำศัพท์และจำนวนคำเอง หรือเพิ่มคำของตัวเอง ฝึกได้ทั้งปรนัย แฟลชการ์ด และพิมพ์สะกดคำ
              </p>

              <div className="surface-subtle mt-4 flex flex-wrap items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold">
                <span className="rounded-lg bg-emerald-100/90 px-2 py-1 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  resilient
                </span>
                <span className="text-slate-400">→</span>
                <span className="text-slate-700 dark:text-slate-200">
                  ยืดหยุ่น ปรับตัวเก่ง
                </span>
              </div>
            </div>

            <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 transition group-hover:translate-x-0.5 dark:text-indigo-400">
              เริ่มฝึกโหมดนี้
              <ArrowRight size={14} />
            </div>
          </Link>
        </div>
      </section>

      {/* Interactive V2 vs V3 Comparison */}
      <V2V3CompareSection />

      {/* Compact Guide Link Strip */}
      <section className="mt-16 sm:mt-20">
        <div className="surface-card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <BookOpen size={19} />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                สรุปสูตรครบ 12 Tenses + Passive Voice
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                ดูโครงสร้างสี ตัวอย่างประโยคพร้อมเสียงอ่าน และคำบอกเวลาแยกตามหมวดเวลา
              </p>
            </div>
          </div>

          <Link
            href="/guide"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-4 text-sm font-bold text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/15"
          >
            เปิดสรุปสูตร
            <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    </div>
  );
}
