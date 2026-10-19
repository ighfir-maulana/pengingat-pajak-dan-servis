import { House } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/app/empty-state";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Garasi · Garasi Keluarga" };

export default function GaragesPage() {
  return (
    <EmptyState
      icon={House}
      title="Belum ada garasi"
      description="Buat garasi pertama untuk mulai mengingatkan pajak kendaraan."
      action={<Button>Buat garasi</Button>}
    />
  );
}
