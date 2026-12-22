"use client";

import { Loader2 } from "lucide-react";
import { useLinkStatus } from "next/link";

// Ikon di dalam <Link> yang berubah menjadi putaran selama halaman tujuan
// dimuat, supaya klik langsung terlihat ditanggapi (DESIGN.md bagian 5.1).
export function PendingIcon({ children }: { children: React.ReactNode }) {
  const { pending } = useLinkStatus();
  return pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : children;
}
