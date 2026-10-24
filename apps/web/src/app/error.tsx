"use client";

import { ErrorState } from "@/components/app/error-state";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="px-4 py-10">
      <ErrorState onRetry={reset} />
    </main>
  );
}
