"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { VocabularySession } from "@/components/VocabularySession";

function VocabularyContent() {
  const params = useSearchParams();
  const mode = params.get("mode") === "mistakes" ? "mistakes" : "all";

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 pb-16 sm:px-6 sm:pt-10">
      <VocabularySession key={mode} initialMode={mode} />
    </div>
  );
}

export default function VocabularyPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-12">
          <div className="surface-card h-96 animate-pulse" />
        </div>
      }
    >
      <VocabularyContent />
    </Suspense>
  );
}
